import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import {
  AuthSession,
  SESSION_COOKIE_NAME,
  SESSION_DURATION_MS,
  UserRole,
  signSessionTokenEdge,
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
 * Guards an API route so only an authenticated admin user can proceed.
 */
export async function requireAdminSession(): Promise<
  { session: AuthSession; errorResponse: null } | { session: null; errorResponse: NextResponse }
> {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth;
  if (auth.session.role !== 'admin') {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: 'صلاحية مدير النظام مطلوبة (Admin access required)' },
        { status: 403 }
      ),
    };
  }
  return { session: auth.session, errorResponse: null };
}
