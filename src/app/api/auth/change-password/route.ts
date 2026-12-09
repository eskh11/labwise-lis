import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import {
  AuthSession,
  UserRole,
  buildSessionCookie,
  requireAuthenticatedSession,
} from '@/lib/auth';
import { hashPassword, verifyPassword } from '@/lib/password';

export async function POST(request: Request) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: 'كلمة المرور الحالية والجديدة مطلوبتان' },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: 'كلمة المرور الجديدة يجب أن لا تقل عن 6 أحرف' },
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
      return NextResponse.json(
        { error: 'كلمة المرور الحالية غير صحيحة' },
        { status: 400 }
      );
    }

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
  } catch (error: any) {
    console.error('Change password error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
