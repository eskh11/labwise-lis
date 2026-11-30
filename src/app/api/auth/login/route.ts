import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { encodeSession, AuthSession } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { username, password } = body;

    if (!username || !password) {
      return NextResponse.json(
        { error: 'Username and password are required' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { username: username.toLowerCase().trim() },
    });

    if (!user || user.password !== password) {
      return NextResponse.json(
        { error: 'Invalid username or password (اسم المستخدم أو كلمة المرور غير صحيحة)' },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: 'This user account is inactive. Please contact the administrator.' },
        { status: 403 }
      );
    }

    const session: AuthSession = {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      fullNameAr: user.fullNameAr,
      role: user.role as any,
    };

    const token = encodeSession(session);

    const response = NextResponse.json({
      success: true,
      user: session,
    });

    // Set secure HTTP-only cookie valid for 30 days
    response.cookies.set({
      name: 'labwise_session',
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60, // 30 days
    });

    return response;
  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
