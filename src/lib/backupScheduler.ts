import {
  BACKUP_SETTING_KEYS,
  computeScheduleState,
  createLocalBackup,
  getBackupSettingsMap,
  isGoogleDriveConnectedMap,
  setBackupSettings,
} from '@/lib/backupService';
import { uploadBackupFileToGoogleDrive } from '@/lib/googleDriveBackup';

const CHECK_INTERVAL_MS = 10 * 60 * 1000; // Check every 10 minutes
const INITIAL_DELAY_MS = 15 * 1000;

const globalForScheduler = globalThis as unknown as {
  __labwiseBackupSchedulerStarted?: boolean;
  __labwiseBackupTimer?: ReturnType<typeof setInterval>;
  __labwiseBackupInitialTimer?: ReturnType<typeof setTimeout>;
  __labwiseBackupChecking?: boolean;
};

export async function runScheduledBackupCheck(): Promise<{
  ran: boolean;
  file?: string;
  driveUploaded?: boolean;
  error?: string;
}> {
  if (globalForScheduler.__labwiseBackupChecking) {
    return { ran: false };
  }
  globalForScheduler.__labwiseBackupChecking = true;

  try {
    const map = await getBackupSettingsMap();
    const schedule = computeScheduleState(map);

    if (!schedule.isDue) {
      return { ran: false };
    }

    const entry = await createLocalBackup('auto');
    let driveUploaded = false;

    const hasGoogle = isGoogleDriveConnectedMap(map);

    if (schedule.autoUploadDrive && hasGoogle) {
      try {
        await uploadBackupFileToGoogleDrive(entry.name);
        driveUploaded = true;
      } catch (driveErr: any) {
        await setBackupSettings({
          [BACKUP_SETTING_KEYS.LAST_DRIVE_ERROR]:
            driveErr?.message || 'تعذر الرفع التلقائي إلى Google Drive',
        });
      }
    }

    return { ran: true, file: entry.name, driveUploaded };
  } catch (error: any) {
    return { ran: false, error: error?.message || 'Backup scheduler error' };
  } finally {
    globalForScheduler.__labwiseBackupChecking = false;
  }
}

export function ensureBackupSchedulerStarted(): void {
  if (globalForScheduler.__labwiseBackupSchedulerStarted) {
    return;
  }
  globalForScheduler.__labwiseBackupSchedulerStarted = true;

  globalForScheduler.__labwiseBackupInitialTimer = setTimeout(() => {
    void runScheduledBackupCheck();
  }, INITIAL_DELAY_MS);
  if (globalForScheduler.__labwiseBackupInitialTimer.unref) {
    globalForScheduler.__labwiseBackupInitialTimer.unref();
  }

  globalForScheduler.__labwiseBackupTimer = setInterval(() => {
    void runScheduledBackupCheck();
  }, CHECK_INTERVAL_MS);
  if (globalForScheduler.__labwiseBackupTimer.unref) {
    globalForScheduler.__labwiseBackupTimer.unref();
  }
}
