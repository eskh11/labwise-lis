import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth';
import { ensureBackupSchedulerStarted } from '@/lib/backupScheduler';
import {
  BACKUP_SETTING_KEYS,
  clampInt,
  createLocalBackup,
  deleteLocalBackup,
  getBackupPublicStatus,
  getBackupSettingsMap,
  isGoogleDriveConnectedMap,
  normalizeScheduleMode,
  setBackupSettings,
} from '@/lib/backupService';
import { uploadBackupFileToGoogleDrive } from '@/lib/googleDriveBackup';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAdminSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    ensureBackupSchedulerStarted();
    const status = await getBackupPublicStatus();
    return NextResponse.json(status);
  } catch (error: any) {
    console.error('GET /api/backup error:', error);
    return NextResponse.json(
      { error: error?.message || 'تعذر قراءة حالة النسخ الاحتياطي' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    ensureBackupSchedulerStarted();
    const body = await request.json().catch(() => ({}));
    const action = typeof body?.action === 'string' ? body.action : '';

    if (action === 'update_schedule') {
      const mode = normalizeScheduleMode(body?.mode);
      const hour = clampInt(body?.hour, 0, 23, 2);
      const weekday = clampInt(body?.weekday, 0, 6, 5);
      const retention = clampInt(body?.retention, 1, 90, 14);
      const updates: Record<string, string> = {
        [BACKUP_SETTING_KEYS.MODE]: mode,
        [BACKUP_SETTING_KEYS.HOUR]: String(hour),
        [BACKUP_SETTING_KEYS.WEEKDAY]: String(weekday),
        [BACKUP_SETTING_KEYS.RETENTION]: String(retention),
        [BACKUP_SETTING_KEYS.SCHEDULE_UPDATED_AT]: new Date().toISOString(),
      };
      if (typeof body?.autoUploadDrive === 'boolean') {
        updates[BACKUP_SETTING_KEYS.AUTO_UPLOAD_DRIVE] = body.autoUploadDrive
          ? 'true'
          : 'false';
      }
      await setBackupSettings(updates);
      const status = await getBackupPublicStatus();
      return NextResponse.json({ ok: true, status });
    }

    if (action === 'backup_now') {
      const entry = await createLocalBackup('manual');
      const map = await getBackupSettingsMap();
      const hasGoogle = isGoogleDriveConnectedMap(map);
      const shouldUpload =
        Boolean(body?.uploadToDrive) ||
        (map[BACKUP_SETTING_KEYS.AUTO_UPLOAD_DRIVE] === 'true' && hasGoogle);

      let driveUpload: {
        attempted: boolean;
        ok?: boolean;
        fileId?: string;
        webViewLink?: string | null;
        error?: string;
      } = { attempted: false };

      if (shouldUpload && hasGoogle) {
        driveUpload = { attempted: true };
        try {
          const uploaded = await uploadBackupFileToGoogleDrive(entry.name);
          driveUpload.ok = true;
          driveUpload.fileId = uploaded.fileId;
          driveUpload.webViewLink = uploaded.webViewLink;
        } catch (err: any) {
          driveUpload.ok = false;
          driveUpload.error = err?.message || 'فشل رفع النسخة إلى Google Drive';
        }
      }

      const status = await getBackupPublicStatus();
      return NextResponse.json({ ok: true, backup: entry, driveUpload, status });
    }

    if (action === 'upload_to_drive') {
      let targetFile = typeof body?.file === 'string' ? body.file.trim() : '';
      if (!targetFile) {
        const preStatus = await getBackupPublicStatus();
        if (preStatus.backups.length > 0) {
          targetFile = preStatus.backups[0].name;
        } else {
          const created = await createLocalBackup('manual');
          targetFile = created.name;
        }
      }

      const uploaded = await uploadBackupFileToGoogleDrive(targetFile);
      const status = await getBackupPublicStatus();
      return NextResponse.json({ ok: true, uploaded, status });
    }

    if (action === 'delete_backup') {
      const file = typeof body?.file === 'string' ? body.file.trim() : '';
      const deleted = deleteLocalBackup(file);
      if (!deleted) {
        return NextResponse.json(
          { error: 'الملف غير موجود أو اسم الملف غير صالح' },
          { status: 404 }
        );
      }
      const status = await getBackupPublicStatus();
      return NextResponse.json({ ok: true, status });
    }

    return NextResponse.json({ error: 'إجراء غير معروف' }, { status: 400 });
  } catch (error: any) {
    console.error('POST /api/backup error:', error);
    return NextResponse.json(
      { error: error?.message || 'تعذر تنفيذ عملية النسخ الاحتياطي' },
      { status: 500 }
    );
  }
}
