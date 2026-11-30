import { cookies } from 'next/headers';

export interface AuthSession {
  id: string;
  username: string;
  fullName: string;
  fullNameAr?: string | null;
  role: 'admin' | 'doctor' | 'technician' | 'receptionist';
}

const SESSION_COOKIE_NAME = 'labwise_session';

export function encodeSession(session: AuthSession): string {
  return Buffer.from(JSON.stringify(session)).toString('base64');
}

export function decodeSession(token: string): AuthSession | null {
  try {
    const json = Buffer.from(token, 'base64').toString('utf8');
    return JSON.parse(json) as AuthSession;
  } catch (e) {
    return null;
  }
}

export function getSessionFromCookies(): AuthSession | null {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;
    return decodeSession(token);
  } catch (e) {
    return null;
  }
}
