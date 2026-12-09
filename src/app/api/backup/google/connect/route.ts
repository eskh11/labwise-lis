import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { isHttpsRequest, requireAdminSession } from '@/lib/auth';
import { BACKUP_SETTING_KEYS, setBackupSetting } from '@/lib/backupService';
import {
  GDRIVE_STATE_COOKIE,
  buildGoogleAuthUrl,
  resolvePublicOrigin,
} from '@/lib/googleDriveBackup';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAdminSession();
  if (auth.errorResponse) return auth.errorResponse;
  const origin = resolvePublicOrigin(request);

  try {
    const state = crypto.randomBytes(24).toString('hex');
    await setBackupSetting(BACKUP_SETTING_KEYS.GDRIVE_OAUTH_STATE, state);

    const authUrl = await buildGoogleAuthUrl(origin, state);
    const response = NextResponse.redirect(authUrl);
    response.cookies.set(GDRIVE_STATE_COOKIE, state, {
      httpOnly: true,
      secure: isHttpsRequest(request),
      sameSite: 'lax',
      path: '/',
      maxAge: 600,
    });
    return response;
  } catch (error: any) {
    const msg = error?.message || 'تعذر بدء ربط حساب Google';
    return NextResponse.redirect(
      `${origin}/settings?tab=backup&gdrive_error=${encodeURIComponent(msg)}`
    );
  }
}
