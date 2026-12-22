import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyLicense } from '@/lib/license';
import {
  AuthSession,
  SESSION_COOKIE_NAME,
  SESSION_DURATION_MS,
  UserRole,
  signSessionTokenEdge,
  verifyInternalPdfTokenEdge,
  verifySessionTokenEdge,
} from '@/lib/authEdge';

export type { AuthSession, UserRole };
export { SESSION_COOKIE_NAME, SESSION_DURATION_MS };

/**
 * Detects whether an incoming request arrived over HTTPS (directly or via the HTTPS proxy).
 */
export function isHttpsRequest(request: Request): boolean {
  const protoHeader = request.headers.get('x-forwarded-proto') || '';
  if (protoHeader.split(',')[0].trim().toLowerCase() === 'https') {
    return true;
  }
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Signs a session token and builds standard cookie options for login/password-change responses.
 */
export async function buildSessionCookie(session: AuthSession, request: Request) {
  const token = await signSessionTokenEdge(session);
  return {
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: isHttpsRequest(request),
    sameSite: 'lax' as const,
    path: '/',
    maxAge: Math.floor(SESSION_DURATION_MS / 1000),
  };
}

/**
 * Validates the signed session cookie AND checks the live User row in SQLite
 * (rejecting inactive accounts or tokens issued before password/role updates).
 */
export async function getSessionFromCookies(): Promise<AuthSession | null> {
  try {
    if (!verifyLicense().valid) return null;

    const cookieStore = cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const verified = await verifySessionTokenEdge(token);
    if (!verified) return null;

    const user = await prisma.user.findUnique({
      where: { id: verified.id },
      select: {
        id: true,
        username: true,
        fullName: true,
        fullNameAr: true,
        role: true,
        isActive: true,
        updatedAt: true,
      },
    });

    if (!user || !user.isActive) return null;
    if (user.updatedAt.getTime() !== (verified.ver ?? 0)) return null;

    return {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      fullNameAr: user.fullNameAr,
      role: user.role as UserRole,
      iat: verified.iat,
      exp: verified.exp,
      ver: user.updatedAt.getTime(),
    };
  } catch {
    return null;
  }
}

/**
 * Guards an API route so only an authenticated active user can proceed.
 */
export async function requireAuthenticatedSession(): Promise<
  { session: AuthSession; errorResponse: null } | { session: null; errorResponse: NextResponse }
> {
  const license = verifyLicense();
  if (!license.valid) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        {
          error: license.message,
          code: 'LICENSE_INVALID',
          reason: license.reason,
          machineId: license.machineId,
        },
        { status: 403 }
      ),
    };
  }

  const session = await getSessionFromCookies();
  if (!session) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: 'يرجى تسجيل الدخول أولاً (Authentication required)' },
        { status: 401 }
      ),
    };
  }
  return { session, errorResponse: null };
}

/**
 * Guards an API route so only an authenticated user with an allowed role can proceed.
 * Admins always pass.
 */
export async function requireRoleSession(allowedRoles: UserRole[]): Promise<
  { session: AuthSession; errorResponse: null } | { session: null; errorResponse: NextResponse }
> {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth;
  if (auth.session.role !== 'admin' && !allowedRoles.includes(auth.session.role)) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: 'ليس لديك صلاحية تنفيذ هذا الإجراء (Forbidden)' },
        { status: 403 }
      ),
    };
  }
  return { session: auth.session, errorResponse: null };
}

/**
 * Guards an API route so only an authenticated admin user can proceed.
 */
export async function requireAdminSession(): Promise<
  { session: AuthSession; errorResponse: null } | { session: null; errorResponse: NextResponse }
> {
  return requireRoleSession([]);
}

/**
 * Guards an SSR App Router page against middleware bypass or deactivated/revoked sessions.
 * Allows internal PDF rendering when a valid short-lived order-scoped __pdf_token is supplied.
 */
export async function requireAuthenticatedPage(options?: {
  allowedRoles?: UserRole[];
  pdfOrderId?: string;
  pdfToken?: string | null;
}): Promise<AuthSession | null> {
  if (!verifyLicense().valid) {
    redirect('/license-required');
  }

  if (options?.pdfOrderId && options?.pdfToken) {
    const validPdf = await verifyInternalPdfTokenEdge(options.pdfToken, options.pdfOrderId);
    if (validPdf) {
      return null;
    }
  }

  const session = await getSessionFromCookies();
  if (!session) {
    redirect('/login');
  }

  if (
    options?.allowedRoles &&
    session.role !== 'admin' &&
    !options.allowedRoles.includes(session.role)
  ) {
    redirect('/');
  }

  return session;
}
