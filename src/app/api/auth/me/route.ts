import { NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, getSessionFromCookies, isHttpsRequest } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = await getSessionFromCookies();
  if (!session) {
    const res = NextResponse.json({ user: null });
    res.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: '',
      httpOnly: true,
      secure: isHttpsRequest(request),
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });
    return res;
  }
  return NextResponse.json({ user: session });
}
