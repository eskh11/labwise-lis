import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { AuthSession, UserRole, buildSessionCookie } from '@/lib/auth';
import { verifyLicense } from '@/lib/license';
import { hashPassword, needsPasswordRehash, verifyPassword } from '@/lib/password';

const MAX_FAILED_ATTEMPTS = 10;
const MAX_FAILED_USER_ATTEMPTS = 20;
const LOCK_WINDOW_MS = 15 * 60 * 1000;

interface AttemptRecord {
  count: number;
  resetAt: number;
}

const globalForRateLimit = globalThis as unknown as {
  __labwiseLoginAttempts?: Map<string, AttemptRecord>;
};

function getAttemptsMap(): Map<string, AttemptRecord> {
  if (!globalForRateLimit.__labwiseLoginAttempts) {
    globalForRateLimit.__labwiseLoginAttempts = new Map();
  }
  return globalForRateLimit.__labwiseLoginAttempts;
}

function getClientKey(request: Request, username: string): string {
  const realIp = request.headers.get('x-real-ip')?.trim();
  const forwardedParts = (request.headers.get('x-forwarded-for') || '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  // Prefer proxy-supplied x-real-ip or rightmost proxy-appended address, never leftmost spoofable header.
  const ip = realIp || forwardedParts[forwardedParts.length - 1] || 'local';
  return `ip:${ip}:${username}`;
}

function getUserRateKey(username: string): string {
  return `user:${username}`;
}

function isRateLimited(key: string, maxAttempts: number, now: number): boolean {
  const map = getAttemptsMap();
  const record = map.get(key);
  if (!record) return false;
  if (record.resetAt <= now) {
    map.delete(key);
    return false;
  }
  return record.count >= maxAttempts;
}

function recordFailedAttempt(key: string, now: number): void {
  const map = getAttemptsMap();
  if (map.size > 1000) {
    for (const [k, v] of Array.from(map.entries())) {
      if (v.resetAt <= now) map.delete(k);
    }
  }
  const current = map.get(key);
  if (!current || current.resetAt <= now) {
    map.set(key, { count: 1, resetAt: now + LOCK_WINDOW_MS });
  } else {
    current.count += 1;
  }
}

export async function POST(request: Request) {
  try {
    const license = verifyLicense();
    if (!license.valid) {
      return NextResponse.json(
        {
          error: `${license.message} — Machine ID: ${license.machineId}`,
          code: 'LICENSE_INVALID',
          reason: license.reason,
          machineId: license.machineId,
        },
        { status: 403 }
      );
    }

    const body = await request.json();
    const rawUsername = typeof body?.username === 'string' ? body.username.toLowerCase().trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!rawUsername || !password) {
      return NextResponse.json(
        { error: 'اسم المستخدم وكلمة المرور مطلوبان (Username and password are required)' },
        { status: 400 }
      );
    }

    const now = Date.now();
    const rateKey = getClientKey(request, rawUsername);
    const userRateKey = getUserRateKey(rawUsername);
    if (
      isRateLimited(rateKey, MAX_FAILED_ATTEMPTS, now) ||
      isRateLimited(userRateKey, MAX_FAILED_USER_ATTEMPTS, now)
    ) {
      return NextResponse.json(
        { error: 'تم تجاوز عدد محاولات الدخول المسموح بها، حاول مرة أخرى بعد 15 دقيقة' },
        { status: 429 }
      );
    }

    let user = await prisma.user.findUnique({
      where: { username: rawUsername },
    });

    if (!user || !verifyPassword(password, user.password)) {
      recordFailedAttempt(rateKey, now);
      recordFailedAttempt(userRateKey, now);
      return NextResponse.json(
        { error: 'اسم المستخدم أو كلمة المرور غير صحيحة (Invalid username or password)' },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: 'هذا الحساب موقوف حالياً، تواصل مع مدير النظام (Account inactive)' },
        { status: 403 }
      );
    }

    getAttemptsMap().delete(rateKey);
    getAttemptsMap().delete(userRateKey);

    if (needsPasswordRehash(user.password)) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { password: hashPassword(password) },
      });
    }

    const session: AuthSession = {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      fullNameAr: user.fullNameAr,
      role: user.role as UserRole,
      ver: user.updatedAt.getTime(),
    };

    const DEFAULT_PASSWORDS: Record<string, string> = {
      admin: 'admin123',
      doctor: 'doctor123',
      tech: 'tech123',
      reception: 'rec123',
    };
    const usesDefaultPassword = DEFAULT_PASSWORDS[user.username] === password;

    const cookieOptions = await buildSessionCookie(session, request);
    const response = NextResponse.json({
      success: true,
      user: session,
      ...(usesDefaultPassword ? { usesDefaultPassword: true } : {}),
    });
    response.cookies.set(cookieOptions);
    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'تعذر إتمام تسجيل الدخول' }, { status: 500 });
  }
}
