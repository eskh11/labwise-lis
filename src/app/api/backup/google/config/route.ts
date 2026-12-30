import fs from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth';
import {
  BACKUP_SETTING_KEYS,
  deleteBackupSettings,
  getBackupPublicStatus,
  isAllowedLocalMirrorDir,
  setBackupSettings,
} from '@/lib/backupService';
import {
  testAppsScriptConnection,
  validateAppsScriptUrl,
} from '@/lib/googleDriveBackup';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await requireAdminSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const body = await request.json().catch(() => ({}));
    const updates: Record<string, string> = {};
    let testedEmail: string | null = null;

    if (typeof body?.connectionMethod === 'string') {
      const m = body.connectionMethod.trim();
      if (m === 'apps_script' || m === 'oauth') {
        updates[BACKUP_SETTING_KEYS.GDRIVE_MODE] = m;
      }
    }

    if (typeof body?.scriptUrl === 'string') {
      const trimmedUrl = body.scriptUrl.trim();
      if (!trimmedUrl) {
        await deleteBackupSettings([
          BACKUP_SETTING_KEYS.GDRIVE_SCRIPT_URL,
          BACKUP_SETTING_KEYS.GDRIVE_MODE,
        ]);
      } else {
        let validUrl = '';
        try {
          validUrl = validateAppsScriptUrl(trimmedUrl);
          if (body?.testConnection !== false) {
            const pingRes = await testAppsScriptConnection(validUrl);
            testedEmail = pingRes.email;
          }
        } catch (scriptErr: any) {
          return NextResponse.json(
            { error: scriptErr?.message || 'تعذر التحقق من رابط Google Apps Script' },
            { status: 400 }
          );
        }
        updates[BACKUP_SETTING_KEYS.GDRIVE_SCRIPT_URL] = validUrl;
        updates[BACKUP_SETTING_KEYS.GDRIVE_MODE] = 'apps_script';
        updates[BACKUP_SETTING_KEYS.LAST_DRIVE_ERROR] = '';
        if (testedEmail) {
          updates[BACKUP_SETTING_KEYS.GDRIVE_EMAIL] = testedEmail;
        }
      }
    }

    if (typeof body?.localMirrorDir === 'string') {
      const trimmedDir = body.localMirrorDir.trim();
      if (!trimmedDir) {
        await deleteBackupSettings([BACKUP_SETTING_KEYS.LOCAL_MIRROR_DIR]);
      } else {
        if (!path.isAbsolute(trimmedDir) || !isAllowedLocalMirrorDir(trimmedDir)) {
          return NextResponse.json(
            {
              error:
                'يجب إدخال مسار مجلد مخصص آمن وكامل (Absolute Path) مثل: G:\\My Drive\\LabWise',
            },
            { status: 400 }
          );
        }
        try {
          if (!fs.existsSync(trimmedDir)) {
            fs.mkdirSync(trimmedDir, { recursive: true });
          }
          fs.accessSync(trimmedDir, fs.constants.W_OK);
        } catch {
          return NextResponse.json(
            {
              error: `تعذر الوصول للمجلد أو الكتابة فيه: ${trimmedDir} — تأكد أن القرص متصل وأن المجلد صحيح.`,
            },
            { status: 400 }
          );
        }
        updates[BACKUP_SETTING_KEYS.LOCAL_MIRROR_DIR] = trimmedDir;
      }
    }

    if (typeof body?.clientId === 'string') {
      updates[BACKUP_SETTING_KEYS.GDRIVE_CLIENT_ID] = body.clientId.trim();
    }

    if (typeof body?.clientSecret === 'string' && body.clientSecret.trim().length > 0) {
      updates[BACKUP_SETTING_KEYS.GDRIVE_CLIENT_SECRET] = body.clientSecret.trim();
    }

    if (typeof body?.autoUploadDrive === 'boolean') {
      updates[BACKUP_SETTING_KEYS.AUTO_UPLOAD_DRIVE] = body.autoUploadDrive
        ? 'true'
        : 'false';
    }

    if (body?.clearCredentials === true) {
      await deleteBackupSettings([
        BACKUP_SETTING_KEYS.GDRIVE_CLIENT_ID,
        BACKUP_SETTING_KEYS.GDRIVE_CLIENT_SECRET,
      ]);
    }

    if (Object.keys(updates).length > 0) {
      await setBackupSettings(updates);
    }

    const status = await getBackupPublicStatus();
    return NextResponse.json({
      ok: true,
      tested: typeof body?.scriptUrl === 'string' && Boolean(body.scriptUrl.trim()),
      email: testedEmail,
      status,
    });
  } catch (error) {
    console.error('POST /api/backup/google/config error:', error);
    return NextResponse.json(
      { error: 'تعذر حفظ إعدادات Google Drive' },
      { status: 500 }
    );
  }
}
