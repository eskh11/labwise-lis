import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth';
import {
  BACKUP_SETTING_KEYS,
  deleteBackupSettings,
  getBackupSettingsMap,
} from '@/lib/backupService';
import {
  GDRIVE_STATE_COOKIE,
  exchangeCodeForTokens,
  resolvePublicOrigin,
} from '@/lib/googleDriveBackup';

export const dynamic = 'force-dynamic';

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function GET(request: NextRequest) {
  const auth = await requireAdminSession();
  if (auth.errorResponse) return auth.errorResponse;

  const origin = resolvePublicOrigin(request);
  const { searchParams } = request.nextUrl;
  const oauthError = searchParams.get('error');
  const code = searchParams.get('code');
  const state = searchParams.get('state') || '';

  const redirectWithError = (msg: string) => {
    const res = NextResponse.redirect(
      `${origin}/settings?tab=backup&gdrive_error=${encodeURIComponent(msg)}`
    );
    res.cookies.delete(GDRIVE_STATE_COOKIE);
    return res;
  };

  if (oauthError) {
    return redirectWithError(`Google OAuth error: ${oauthError}`);
  }

  if (!code || !state) {
    return redirectWithError('استجابة التوثيق من Google غير مكتملة');
  }

  try {
    const map = await getBackupSettingsMap();
    const expectedDbState = map[BACKUP_SETTING_KEYS.GDRIVE_OAUTH_STATE] || '';
    const cookieState = request.cookies.get(GDRIVE_STATE_COOKIE)?.value || '';

    const dbMatches = expectedDbState ? timingSafeMatch(state, expectedDbState) : false;
    const cookieMatches = cookieState ? timingSafeMatch(state, cookieState) : false;

    if (!dbMatches || !cookieMatches) {
      await deleteBackupSettings([BACKUP_SETTING_KEYS.GDRIVE_OAUTH_STATE]);
      return redirectWithError('فشل التحقق الأمني (Invalid OAuth state)، يرجى المحاولة مرة أخرى');
    }

    await exchangeCodeForTokens(code, origin);
    const res = NextResponse.redirect(
      `${origin}/settings?tab=backup&gdrive=connected`
    );
    res.cookies.delete(GDRIVE_STATE_COOKIE);
    return res;
  } catch (error: any) {
    await deleteBackupSettings([BACKUP_SETTING_KEYS.GDRIVE_OAUTH_STATE]);
    return redirectWithError(error?.message || 'تعذر إتمام ربط حساب Google Drive');
  }
}
