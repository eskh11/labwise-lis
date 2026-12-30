import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import {
  AuthSession,
  UserRole,
  buildSessionCookie,
  requireAuthenticatedSession,
} from '@/lib/auth';
import { hashPassword, verifyPassword } from '@/lib/password';

const MAX_PWD_ATTEMPTS = 5;
const PWD_LOCK_WINDOW_MS = 15 * 60 * 1000;

const globalForPwdRate = globalThis as unknown as {
  __labwisePwdChangeAttempts?: Map<string, { count: number; resetAt: number }>;
};

function getPwdAttemptsMap() {
  if (!globalForPwdRate.__labwisePwdChangeAttempts) {
    globalForPwdRate.__labwisePwdChangeAttempts = new Map();
  }
  return globalForPwdRate.__labwisePwdChangeAttempts;
}

export async function POST(request: Request) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const now = Date.now();
    const map = getPwdAttemptsMap();
    const key = auth.session.id;
    const record = map.get(key);
    if (record && record.resetAt > now && record.count >= MAX_PWD_ATTEMPTS) {
      return NextResponse.json(
        { error: 'تم تجاوز عدد محاولات تغيير كلمة المرور، حاول بعد 15 دقيقة' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: 'كلمة المرور الحالية والجديدة مطلوبتان' },
        { status: 400 }
      );
    }

    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: 'كلمة المرور الجديدة يجب أن لا تقل عن 8 أحرف' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: auth.session.id },
    });

    if (!user || !user.isActive) {
      return NextResponse.json({ error: 'الحساب غير موجود أو موقوف' }, { status: 404 });
    }

    if (!verifyPassword(currentPassword, user.password)) {
      if (!record || record.resetAt <= now) {
        map.set(key, { count: 1, resetAt: now + PWD_LOCK_WINDOW_MS });
      } else {
        record.count += 1;
      }
      return NextResponse.json(
        { error: 'كلمة المرور الحالية غير صحيحة' },
        { status: 400 }
      );
    }

    map.delete(key);

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { password: hashPassword(newPassword) },
    });

    const refreshedSession: AuthSession = {
      id: updated.id,
      username: updated.username,
      fullName: updated.fullName,
      fullNameAr: updated.fullNameAr,
      role: updated.role as UserRole,
      ver: updated.updatedAt.getTime(),
    };

    const cookieOptions = await buildSessionCookie(refreshedSession, request);
    const response = NextResponse.json({
      success: true,
      message: 'تم تغيير كلمة المرور بنجاح وتأمين الجلسة',
    });
    response.cookies.set(cookieOptions);
    return response;
  } catch (error) {
    console.error('Change password error:', error);
    return NextResponse.json({ error: 'تعذر تغيير كلمة المرور' }, { status: 500 });
  }
}
