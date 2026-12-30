import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import {
  AuthSession,
  UserRole,
  buildSessionCookie,
  requireAdminSession,
} from '@/lib/auth';
import { hashPassword } from '@/lib/password';

const VALID_ROLES = new Set(['admin', 'doctor', 'technician', 'receptionist']);

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireAdminSession();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const targetUser = await prisma.user.findUnique({
      where: { id: params.id },
    });

    if (!targetUser) {
      return NextResponse.json({ error: 'المستخدم غير موجود' }, { status: 404 });
    }

    const body = await request.json();
    const updateData: Record<string, any> = {};

    if (typeof body?.fullName === 'string' && body.fullName.trim()) {
      updateData.fullName = body.fullName.trim();
    }

    if (body?.fullNameAr !== undefined) {
      updateData.fullNameAr = typeof body.fullNameAr === 'string' && body.fullNameAr.trim()
        ? body.fullNameAr.trim()
        : null;
    }

    if (typeof body?.role === 'string') {
      if (!VALID_ROLES.has(body.role)) {
        return NextResponse.json({ error: 'الصلاحية غير صالحة' }, { status: 400 });
      }
      if (targetUser.id === auth.session.id && body.role !== 'admin') {
        return NextResponse.json(
          { error: 'لا يمكنك إزالة صلاحية المدير من حسابك الحالي' },
          { status: 400 }
        );
      }
      updateData.role = body.role;
    }

    if (typeof body?.isActive === 'boolean') {
      if (targetUser.id === auth.session.id && !body.isActive) {
        return NextResponse.json(
          { error: 'لا يمكنك تعطيل حسابك الحالي' },
          { status: 400 }
        );
      }
      updateData.isActive = body.isActive;
    }

    if (typeof body?.newPassword === 'string' && body.newPassword.length > 0) {
      if (body.newPassword.length < 8) {
        return NextResponse.json(
          { error: 'كلمة المرور يجب أن لا تقل عن 8 أحرف' },
          { status: 400 }
        );
      }
      updateData.password = hashPassword(body.newPassword);
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'لا توجد تعديلات لحفظها' }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id: targetUser.id },
      data: updateData,
      select: {
        id: true,
        username: true,
        fullName: true,
        fullNameAr: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const response = NextResponse.json({
      user: { ...updated, usesDefaultPassword: false },
    });

    // Keep the current admin logged in seamlessly if they updated their own password/profile.
    if (updated.id === auth.session.id) {
      const refreshedSession: AuthSession = {
        id: updated.id,
        username: updated.username,
        fullName: updated.fullName,
        fullNameAr: updated.fullNameAr,
        role: updated.role as UserRole,
        ver: updated.updatedAt.getTime(),
      };
      response.cookies.set(await buildSessionCookie(refreshedSession, request));
    }

    return response;
  } catch (error) {
    console.error('PATCH /api/users/[id] error:', error);
    return NextResponse.json({ error: 'تعذر تحديث بيانات المستخدم' }, { status: 500 });
  }
}
