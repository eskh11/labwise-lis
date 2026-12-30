import crypto from 'crypto';

const ENC_PREFIX = 'enc:v1:';
const KEY_DERIVE_SALT = 'labwise-settings-aes256gcm-v1';

function getEncryptionKey(): Buffer | null {
  const rawSecret =
    process.env.LABWISE_SETTINGS_KEY?.trim() ||
    process.env.LABWISE_AUTH_SECRET?.trim() ||
    '';
  if (rawSecret.length < 16) return null;
  return crypto.scryptSync(rawSecret, KEY_DERIVE_SALT, 32);
}

export function isEncryptedSecret(value: string): boolean {
  return value.startsWith(ENC_PREFIX);
}

/**
 * Encrypts a secret setting value with AES-256-GCM before storing in SQLite.
 * Falls back to throwing if no server secret is configured so plaintext tokens are never silently persisted.
 */
export function encryptSecretValue(plaintext: string): string {
  if (!plaintext || isEncryptedSecret(plaintext)) return plaintext;
  const key = getEncryptionKey();
  if (!key) {
    throw new Error('LABWISE_AUTH_SECRET (or LABWISE_SETTINGS_KEY) must be configured before saving secrets');
  }
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${ENC_PREFIX}${iv.toString('base64url')}:${authTag.toString('base64url')}:${ciphertext.toString('base64url')}`;
}

/**
 * Decrypts an AES-256-GCM secret setting value.
 * Legacy unencrypted values are returned as-is for backward compatibility until re-saved.
 */
export function decryptSecretValue(stored: string): string {
  if (!stored || !isEncryptedSecret(stored)) return stored;
  const key = getEncryptionKey();
  if (!key) return '';

  const payload = stored.slice(ENC_PREFIX.length);
  const parts = payload.split(':');
  if (parts.length !== 3) return '';

  const [ivB64, tagB64, ctB64] = parts;
  try {
    const iv = Buffer.from(ivB64, 'base64url');
    const authTag = Buffer.from(tagB64, 'base64url');
    const ciphertext = Buffer.from(ctB64, 'base64url');
    if (iv.length !== 12 || authTag.length !== 16) return '';

    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    return '';
  }
}
