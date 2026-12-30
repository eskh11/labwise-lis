export const SESSION_COOKIE_NAME = 'labwise_session';
export const SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours (shift-friendly expiry)
const INTERNAL_PDF_TOKEN_TTL_MS = 2 * 60 * 1000; // 2 minutes

export type UserRole = 'admin' | 'doctor' | 'technician' | 'receptionist';

export interface AuthSession {
  id: string;
  username: string;
  fullName: string;
  fullNameAr?: string | null;
  role: UserRole;
  iat?: number;
  exp?: number;
  ver?: number;
}

const VALID_ROLES = new Set<UserRole>(['admin', 'doctor', 'technician', 'receptionist']);

function getAuthSecret(): string | null {
  const secret = process.env.LABWISE_AUTH_SECRET?.trim() || '';
  return secret.length >= 16 ? secret : null;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(input: string): Uint8Array | null {
  if (!input || !/^[A-Za-z0-9_-]+$/.test(input)) {
    return null;
  }
  try {
    const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function importHmacKey(secret: string, usage: 'sign' | 'verify'): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    [usage]
  );
}

async function signValue(payloadB64Url: string, secret: string): Promise<string> {
  const key = await importHmacKey(secret, 'sign');
  const encoder = new TextEncoder();
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(payloadB64Url));
  return bytesToBase64Url(new Uint8Array(signature));
}

async function verifySignature(payloadB64Url: string, signatureB64Url: string, secret: string): Promise<boolean> {
  const sigBytes = base64UrlToBytes(signatureB64Url);
  if (!sigBytes) return false;
  const key = await importHmacKey(secret, 'verify');
  const encoder = new TextEncoder();
  return crypto.subtle.verify('HMAC', key, sigBytes as BufferSource, encoder.encode(payloadB64Url));
}

/**
 * Signs a session payload into a compact HMAC-SHA256 token compatible with Edge & Node runtimes.
 */
export async function signSessionTokenEdge(session: AuthSession): Promise<string> {
  const secret = getAuthSecret();
  if (!secret) {
    throw new Error('LABWISE_AUTH_SECRET is not configured');
  }
  const now = Date.now();
  const fullPayload: AuthSession = {
    id: session.id,
    username: session.username,
    fullName: session.fullName,
    fullNameAr: session.fullNameAr ?? null,
    role: session.role,
    iat: session.iat ?? now,
    exp: session.exp ?? now + SESSION_DURATION_MS,
    ver: session.ver ?? 0,
  };
  const payloadBytes = new TextEncoder().encode(JSON.stringify(fullPayload));
  const payloadB64 = bytesToBase64Url(payloadBytes);
  const sigB64 = await signValue(payloadB64, secret);
  return `${payloadB64}.${sigB64}`;
}

/**
 * Verifies an HMAC-SHA256 signed session cookie token and checks expiration.
 */
export async function verifySessionTokenEdge(token: string | undefined | null): Promise<AuthSession | null> {
  if (!token) return null;
  const secret = getAuthSecret();
  if (!secret) return null;

  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0 || dotIdx === token.length - 1) return null;

  const payloadB64 = token.slice(0, dotIdx);
  const sigB64 = token.slice(dotIdx + 1);
  if (sigB64.includes('.')) return null;

  try {
    const valid = await verifySignature(payloadB64, sigB64, secret);
    if (!valid) return null;

    const payloadBytes = base64UrlToBytes(payloadB64);
    if (!payloadBytes) return null;

    const parsed = JSON.parse(new TextDecoder().decode(payloadBytes)) as Partial<AuthSession>;
    if (
      !parsed ||
      typeof parsed.id !== 'string' ||
      typeof parsed.username !== 'string' ||
      typeof parsed.fullName !== 'string' ||
      !parsed.role ||
      !VALID_ROLES.has(parsed.role) ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }

    return {
      id: parsed.id,
      username: parsed.username,
      fullName: parsed.fullName,
      fullNameAr: parsed.fullNameAr ?? null,
      role: parsed.role,
      iat: parsed.iat,
      exp: parsed.exp,
      ver: parsed.ver,
    };
  } catch {
    return null;
  }
}

/**
 * Creates a short-lived signed token allowing server-side headless Chrome to render a report PDF.
 */
export async function createInternalPdfTokenEdge(orderId: string): Promise<string> {
  const secret = getAuthSecret();
  if (!secret) {
    throw new Error('LABWISE_AUTH_SECRET is not configured');
  }
  const payload = {
    scope: 'pdf_render',
    orderId,
    exp: Date.now() + INTERNAL_PDF_TOKEN_TTL_MS,
  };
  const payloadB64 = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const sigB64 = await signValue(payloadB64, secret);
  return `${payloadB64}.${sigB64}`;
}

/**
 * Verifies a short-lived internal PDF render token for a specific orderId.
 */
export async function verifyInternalPdfTokenEdge(token: string | null | undefined, orderId: string): Promise<boolean> {
  if (!token || !orderId) return false;
  const secret = getAuthSecret();
  if (!secret) return false;

  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0 || dotIdx === token.length - 1) return false;

  const payloadB64 = token.slice(0, dotIdx);
  const sigB64 = token.slice(dotIdx + 1);
  if (sigB64.includes('.')) return false;

  try {
    const valid = await verifySignature(payloadB64, sigB64, secret);
    if (!valid) return false;

    const payloadBytes = base64UrlToBytes(payloadB64);
    if (!payloadBytes) return false;

    const parsed = JSON.parse(new TextDecoder().decode(payloadBytes)) as {
      scope?: string;
      orderId?: string;
      exp?: number;
    };
    return (
      parsed.scope === 'pdf_render' &&
      parsed.orderId === orderId &&
      typeof parsed.exp === 'number' &&
      parsed.exp > Date.now()
    );
  } catch {
    return false;
  }
}
