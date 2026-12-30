import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdminSession } from '@/lib/auth';
import { hashPassword, verifyPassword } from '@/lib/password';

const DEFAULT_PASSWORDS: Record<string, string> = {
  admin: 'admin123',
  doctor: 'doctor123',
  tech: 'tech123',
  reception: 'rec123',
};

const VALID_ROLES = new Set(['admin', 'doctor', 'technician', 'receptionist']);

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAdminSession();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const users = await prisma.user.findMany({
      orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
      select: {
        id: true,
        username: true,
        password: true,
        fullName: true,
        fullNameAr: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const sanitized = users.map(({ password, ...u }) => {
      const defaultPass = DEFAULT_PASSWORDS[u.username];
      return {
        ...u,
        usesDefaultPassword: defaultPass ? verifyPassword(defaultPass, password) : false,
      };
    });

    return NextResponse.json({ users: sanitized });
  } catch (error) {
    console.error('GET /api/users error:', error);
    return NextResponse.json({ error: 'تعذر تحميل المستخدمين' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminSession();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const username = typeof body?.username === 'string' ? body.username.toLowerCase().trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    const fullName = typeof body?.fullName === 'string' ? body.fullName.trim() : '';
    const fullNameAr = typeof body?.fullNameAr === 'string' ? body.fullNameAr.trim() : null;
    const role = typeof body?.role === 'string' ? body.role.trim() : 'technician';

    if (!username || !/^[a-z0-9_.-]{3,32}$/.test(username)) {
      return NextResponse.json(
        { error: 'اسم المستخدم يجب أن يكون بالإنجليزية من 3 إلى 32 حرف (حروف/أرقام/._-)' },
        { status: 400 }
      );
    }

    if (!password || password.length < 8) {
      return NextResponse.json(
        { error: 'كلمة المرور يجب أن لا تقل عن 8 أحرف' },
        { status: 400 }
      );
    }

    if (!fullName) {
      return NextResponse.json(
        { error: 'الاسم الكامل مطلوب' },
        { status: 400 }
      );
    }

    if (!VALID_ROLES.has(role)) {
      return NextResponse.json(
        { error: 'الصلاحية المحددة غير صالحة' },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { username } });
    if (existing) {
      return NextResponse.json(
        { error: 'اسم المستخدم موجود بالفعل' },
        { status: 409 }
      );
    }

    const created = await prisma.user.create({
      data: {
        username,
        password: hashPassword(password),
        fullName,
        fullNameAr: fullNameAr || null,
        role,
        isActive: true,
      },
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

    return NextResponse.json({
      user: { ...created, usesDefaultPassword: false },
    }, { status: 201 });
  } catch (error) {
    console.error('POST /api/users error:', error);
    return NextResponse.json({ error: 'تعذر إنشاء المستخدم' }, { status: 500 });
  }
}
