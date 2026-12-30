import fs from 'fs';
import os from 'os';
import path from 'path';
import prisma from '@/lib/prisma';
import { decryptSecretValue, encryptSecretValue } from '@/lib/secretBox';

export type BackupScheduleMode = 'manual' | 'daily' | 'weekly';

export const BACKUP_SETTING_KEYS = {
  MODE: 'backup_mode',
  HOUR: 'backup_hour',
  WEEKDAY: 'backup_weekday',
  RETENTION: 'backup_retention',
  AUTO_UPLOAD_DRIVE: 'backup_auto_upload_drive',
  SCHEDULE_UPDATED_AT: 'backup_schedule_updated_at',
  LAST_RUN_AT: 'backup_last_run_at',
  LAST_STATUS: 'backup_last_status',
  LAST_MESSAGE: 'backup_last_message',
  LAST_FILE: 'backup_last_file',
  LAST_DRIVE_AT: 'backup_last_drive_at',
  LAST_DRIVE_FILE: 'backup_last_drive_file',
  LAST_DRIVE_FILE_ID: 'backup_last_drive_file_id',
  LAST_DRIVE_LINK: 'backup_last_drive_link',
  LAST_DRIVE_ERROR: 'backup_last_drive_error',
  GDRIVE_CLIENT_ID: 'backup_gdrive_client_id',
  GDRIVE_CLIENT_SECRET: 'backup_gdrive_client_secret',
  GDRIVE_ACCESS_TOKEN: 'backup_gdrive_access_token',
  GDRIVE_REFRESH_TOKEN: 'backup_gdrive_refresh_token',
  GDRIVE_TOKEN_EXPIRY: 'backup_gdrive_token_expiry',
  GDRIVE_EMAIL: 'backup_gdrive_email',
  GDRIVE_FOLDER_ID: 'backup_gdrive_folder_id',
  GDRIVE_OAUTH_STATE: 'backup_gdrive_oauth_state',
  GDRIVE_MODE: 'backup_gdrive_mode',
  GDRIVE_SCRIPT_URL: 'backup_gdrive_script_url',
  LOCAL_MIRROR_DIR: 'backup_local_mirror_dir',
} as const;

export const SECRET_SETTING_KEYS = new Set<string>([
  BACKUP_SETTING_KEYS.GDRIVE_CLIENT_SECRET,
  BACKUP_SETTING_KEYS.GDRIVE_ACCESS_TOKEN,
  BACKUP_SETTING_KEYS.GDRIVE_REFRESH_TOKEN,
  BACKUP_SETTING_KEYS.GDRIVE_OAUTH_STATE,
  BACKUP_SETTING_KEYS.GDRIVE_SCRIPT_URL,
]);

export const RESTRICTED_SETTINGS_PREFIX = 'backup_gdrive_';

export function filterPublicSettings<T extends { key: string }>(settings: T[]): T[] {
  return settings.filter((item) => !SECRET_SETTING_KEYS.has(item.key));
}

export const BACKUPS_DIR = path.join(process.cwd(), 'backups');
const SAFE_BACKUP_FILENAME_RE = /^[a-zA-Z0-9._-]+\.db$/;

export interface LocalBackupEntry {
  name: string;
  sizeBytes: number;
  createdAt: string;
  kind: 'auto' | 'manual';
}

export interface BackupPublicStatus {
  schedule: {
    mode: BackupScheduleMode;
    hour: number;
    weekday: number;
    retention: number;
    autoUploadDrive: boolean;
    nextRunAt: string | null;
  };
  lastBackup: {
    at: string | null;
    status: string;
    message: string;
    file: string | null;
  };
  googleDrive: {
    connectionMethod: 'apps_script' | 'oauth' | 'none';
    scriptUrlConfigured: boolean;
    scriptUrlMasked: string | null;
    localMirrorDir: string;
    detectedMirrorFolders: Array<{ label: string; path: string }>;
    hasEnvCredentials: boolean;
    clientId: string;
    clientSecretConfigured: boolean;
    connected: boolean;
    email: string | null;
    folderId: string | null;
    lastUploadAt: string | null;
    lastUploadFile: string | null;
    lastUploadFileId: string | null;
    lastUploadLink: string | null;
    lastUploadError: string | null;
  };
  database: {
    pathLabel: string;
    sizeBytes: number;
    backupsDirLabel: string;
    totalBackupFiles: number;
    totalBackupBytes: number;
  };
  backups: LocalBackupEntry[];
}

const globalForBackupLock = globalThis as unknown as {
  __labwiseBackupLock?: Promise<any>;
};

export function ensureBackupsDir(): string {
  if (!fs.existsSync(BACKUPS_DIR)) {
    fs.mkdirSync(BACKUPS_DIR, { recursive: true });
  }
  return BACKUPS_DIR;
}

export function getSafeBackupFilePath(filename: string): string | null {
  if (!filename || typeof filename !== 'string') return null;
  const trimmed = filename.trim();
  if (path.basename(trimmed) !== trimmed || !SAFE_BACKUP_FILENAME_RE.test(trimmed)) {
    return null;
  }
  const baseDir = path.resolve(ensureBackupsDir());
  const resolved = path.resolve(baseDir, trimmed);
  if (!resolved.startsWith(baseDir + path.sep)) {
    return null;
  }
  return resolved;
}

export async function getBackupSettingsMap(): Promise<Record<string, string>> {
  const rows = await prisma.labSetting.findMany({
    where: {
      OR: [{ category: 'backup' }, { key: { startsWith: 'backup_' } }],
    },
  });
  const map: Record<string, string> = {};
  for (const row of rows) {
    map[row.key] = SECRET_SETTING_KEYS.has(row.key)
      ? decryptSecretValue(row.value)
      : row.value;
  }
  return map;
}

export async function setBackupSetting(key: string, value: string): Promise<void> {
  const storedValue =
    SECRET_SETTING_KEYS.has(key) && value ? encryptSecretValue(value) : value;
  await prisma.labSetting.upsert({
    where: { key },
    update: { value: storedValue, category: 'backup' },
    create: { key, value: storedValue, category: 'backup' },
  });
}

export async function setBackupSettings(entries: Record<string, string>): Promise<void> {
  for (const [key, value] of Object.entries(entries)) {
    await setBackupSetting(key, value);
  }
}

export async function deleteBackupSettings(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  await prisma.labSetting.deleteMany({
    where: { key: { in: keys } },
  });
}

function formatBackupTimestamp(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}_${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;
}

function buildUniqueBackupFilename(prefix: 'manual' | 'auto' | 'tmp'): string {
  const dir = ensureBackupsDir();
  const stamp = formatBackupTimestamp();
  let candidate = `labwise-${prefix}-${stamp}.db`;
  let counter = 1;
  while (fs.existsSync(path.join(dir, candidate))) {
    candidate = `labwise-${prefix}-${stamp}-${counter}.db`;
    counter += 1;
  }
  return candidate;
}

async function runWithBackupLock<T>(task: () => Promise<T>): Promise<T> {
  const prev = globalForBackupLock.__labwiseBackupLock || Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  globalForBackupLock.__labwiseBackupLock = prev.then(() => current, () => current);
  await prev;
  try {
    return await task();
  } finally {
    release();
  }
}

export async function createAtomicSqliteSnapshot(targetFilePath: string): Promise<void> {
  const resolvedDir = path.dirname(targetFilePath);
  if (!fs.existsSync(resolvedDir)) {
    fs.mkdirSync(resolvedDir, { recursive: true });
  }
  if (fs.existsSync(targetFilePath)) {
    fs.unlinkSync(targetFilePath);
  }
  const escaped = targetFilePath.replace(/'/g, "''");
  await prisma.$executeRawUnsafe(`VACUUM INTO '${escaped}'`);
}

export function isAllowedLocalMirrorDir(rawDir: string): boolean {
  if (!rawDir || typeof rawDir !== 'string') return false;
  const trimmed = rawDir.trim();
  if (!path.isAbsolute(trimmed)) return false;
  const resolved = path.resolve(trimmed);
  const normalized = resolved.toLowerCase().replace(/\\/g, '/');

  // Block root drives (e.g. C:\) and sensitive OS/application folders
  if (/^[a-z]:\/?$/i.test(normalized) || normalized === '/') return false;
  const blockedFragments = [
    '/windows',
    '/program files',
    '/program files (x86)',
    '/programdata',
    '/system32',
    '/syswow64',
    '/start menu',
    '/startup',
    '/node_modules',
    '/.certs',
    '/.git',
    '/etc',
    '/usr',
    '/bin',
    '/sbin',
    '/var/lib',
  ];
  for (const frag of blockedFragments) {
    if (normalized === frag || normalized.startsWith(`${frag}/`) || normalized.includes(`${frag}/`)) {
      return false;
    }
  }
  if (normalized.endsWith('/windows') || normalized.endsWith('/startup')) return false;
  return true;
}

export async function saveBufferToLocalMirror(
  subFolder: string | null,
  filename: string,
  buffer: Buffer
): Promise<boolean> {
  try {
    const map = await getBackupSettingsMap();
    const mirrorDir = map[BACKUP_SETTING_KEYS.LOCAL_MIRROR_DIR]?.trim();
    if (!mirrorDir || !isAllowedLocalMirrorDir(mirrorDir)) return false;

    const safeSubFolder = subFolder ? path.basename(subFolder.trim()) : null;
    const safeFilename = path.basename(String(filename || '').trim());
    if (
      !safeFilename ||
      safeFilename === '.' ||
      safeFilename === '..' ||
      safeFilename !== String(filename || '').trim() ||
      /[\/\\:*?"<>|\x00-\x1f]/.test(safeFilename)
    ) {
      return false;
    }

    const baseMirror = path.resolve(mirrorDir);
    const targetDir = safeSubFolder ? path.resolve(baseMirror, safeSubFolder) : baseMirror;
    if (safeSubFolder && !targetDir.startsWith(baseMirror + path.sep)) return false;

    const targetPath = path.resolve(targetDir, safeFilename);
    if (!targetPath.startsWith(targetDir + path.sep)) return false;

    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }
    fs.writeFileSync(targetPath, buffer);
    return true;
  } catch {
    return false;
  }
}

export async function createLocalBackup(
  trigger: 'manual' | 'auto'
): Promise<LocalBackupEntry> {
  return runWithBackupLock(async () => {
    const filename = buildUniqueBackupFilename(trigger);
    const targetPath = getSafeBackupFilePath(filename);
    if (!targetPath) {
      throw new Error('Invalid generated backup path');
    }

    try {
      await createAtomicSqliteSnapshot(targetPath);
      const stat = fs.statSync(targetPath);
      const nowIso = new Date().toISOString();

      await setBackupSettings({
        [BACKUP_SETTING_KEYS.LAST_RUN_AT]: nowIso,
        [BACKUP_SETTING_KEYS.LAST_STATUS]: 'success',
        [BACKUP_SETTING_KEYS.LAST_FILE]: filename,
        [BACKUP_SETTING_KEYS.LAST_MESSAGE]:
          trigger === 'auto'
            ? 'تم إنشاء نسخة احتياطية تلقائية بنجاح'
            : 'تم إنشاء نسخة احتياطية يدوية بنجاح',
      });

      if (trigger === 'auto') {
        const map = await getBackupSettingsMap();
        const retention = clampInt(map[BACKUP_SETTING_KEYS.RETENTION], 1, 90, 14);
        pruneAutoBackups(retention);
      }

      // Copy snapshot into synced local Google Drive / OneDrive mirror directory if configured
      await saveBufferToLocalMirror(null, filename, fs.readFileSync(targetPath));

      return {
        name: filename,
        sizeBytes: stat.size,
        createdAt: stat.birthtime.toISOString(),
        kind: trigger,
      };
    } catch (error: any) {
      await setBackupSettings({
        [BACKUP_SETTING_KEYS.LAST_RUN_AT]: new Date().toISOString(),
        [BACKUP_SETTING_KEYS.LAST_STATUS]: 'error',
        [BACKUP_SETTING_KEYS.LAST_MESSAGE]: error?.message || 'فشل إنشاء النسخة الاحتياطية',
      });
      throw error;
    }
  });
}

export async function createEphemeralSnapshotBuffer(): Promise<{
  filename: string;
  buffer: Buffer;
}> {
  return runWithBackupLock(async () => {
    const tmpName = buildUniqueBackupFilename('tmp');
    const tmpPath = getSafeBackupFilePath(tmpName);
    if (!tmpPath) {
      throw new Error('Failed to create temporary snapshot path');
    }
    try {
      await createAtomicSqliteSnapshot(tmpPath);
      const buffer = fs.readFileSync(tmpPath);
      return {
        filename: `labwise-snapshot-${formatBackupTimestamp()}.db`,
        buffer,
      };
    } finally {
      if (fs.existsSync(tmpPath)) {
        try {
          fs.unlinkSync(tmpPath);
        } catch {
          // ignore cleanup failure
        }
      }
    }
  });
}

export function listLocalBackups(): LocalBackupEntry[] {
  const dir = ensureBackupsDir();
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results: LocalBackupEntry[] = [];

  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (!SAFE_BACKUP_FILENAME_RE.test(entry.name)) continue;
    if (entry.name.startsWith('labwise-tmp-')) continue;

    const fullPath = path.join(dir, entry.name);
    const stat = fs.statSync(fullPath);
    results.push({
      name: entry.name,
      sizeBytes: stat.size,
      createdAt: stat.mtime.toISOString(),
      kind: entry.name.startsWith('labwise-auto-') ? 'auto' : 'manual',
    });
  }

  results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return results;
}

export function pruneAutoBackups(keepCount: number): number {
  const autoFiles = listLocalBackups().filter((f) => f.kind === 'auto');
  if (autoFiles.length <= keepCount) return 0;

  let removed = 0;
  for (const oldFile of autoFiles.slice(keepCount)) {
    const filePath = getSafeBackupFilePath(oldFile.name);
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      removed += 1;
    }
  }
  return removed;
}

export function deleteLocalBackup(filename: string): boolean {
  const filePath = getSafeBackupFilePath(filename);
  if (!filePath || !fs.existsSync(filePath)) {
    return false;
  }
  fs.unlinkSync(filePath);
  return true;
}

export function clampInt(
  raw: string | number | undefined,
  min: number,
  max: number,
  fallback: number
): number {
  const parsed = typeof raw === 'number' ? raw : Number.parseInt(String(raw ?? ''), 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, Math.trunc(parsed)));
}

export function normalizeScheduleMode(raw?: string): BackupScheduleMode {
  if (raw === 'daily' || raw === 'weekly') return raw;
  return 'manual';
}

export function computeScheduleState(
  map: Record<string, string>,
  now = new Date()
): {
  mode: BackupScheduleMode;
  hour: number;
  weekday: number;
  retention: number;
  autoUploadDrive: boolean;
  isDue: boolean;
  nextRunAt: string | null;
} {
  const mode = normalizeScheduleMode(map[BACKUP_SETTING_KEYS.MODE]);
  const hour = clampInt(map[BACKUP_SETTING_KEYS.HOUR], 0, 23, 2);
  const weekday = clampInt(map[BACKUP_SETTING_KEYS.WEEKDAY], 0, 6, 5);
  const retention = clampInt(map[BACKUP_SETTING_KEYS.RETENTION], 1, 90, 14);
  const autoUploadDrive = map[BACKUP_SETTING_KEYS.AUTO_UPLOAD_DRIVE] === 'true';

  if (mode === 'manual') {
    return { mode, hour, weekday, retention, autoUploadDrive, isDue: false, nextRunAt: null };
  }

  const lastRunRaw = map[BACKUP_SETTING_KEYS.LAST_RUN_AT];
  const scheduleUpdatedRaw = map[BACKUP_SETTING_KEYS.SCHEDULE_UPDATED_AT];
  const lastRunDate = lastRunRaw ? new Date(lastRunRaw) : null;
  const scheduleUpdatedDate = scheduleUpdatedRaw ? new Date(scheduleUpdatedRaw) : null;
  const lastRunMs =
    lastRunDate && !Number.isNaN(lastRunDate.getTime()) ? lastRunDate.getTime() : 0;
  const updatedMs =
    scheduleUpdatedDate && !Number.isNaN(scheduleUpdatedDate.getTime())
      ? scheduleUpdatedDate.getTime()
      : 0;
  const baselineMs = Math.max(lastRunMs, updatedMs);
  const baseline = baselineMs > 0 ? new Date(baselineMs) : null;

  if (mode === 'daily') {
    const todaySlot = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      hour,
      0,
      0,
      0
    );
    const mostRecentSlot =
      now.getTime() >= todaySlot.getTime()
        ? todaySlot
        : new Date(todaySlot.getTime() - 24 * 60 * 60 * 1000);
    const nextSlot =
      now.getTime() < todaySlot.getTime()
        ? todaySlot
        : new Date(todaySlot.getTime() + 24 * 60 * 60 * 1000);

    const isDue = !baseline || baseline.getTime() < mostRecentSlot.getTime();
    return {
      mode,
      hour,
      weekday,
      retention,
      autoUploadDrive,
      isDue,
      nextRunAt: nextSlot.toISOString(),
    };
  }

  // weekly mode
  const todayAtHour = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    hour,
    0,
    0,
    0
  );
  const currentDay = now.getDay();
  let daysSinceTarget = (currentDay - weekday + 7) % 7;
  const candidateRecent = new Date(
    todayAtHour.getTime() - daysSinceTarget * 24 * 60 * 60 * 1000
  );
  const mostRecentSlot =
    now.getTime() >= candidateRecent.getTime()
      ? candidateRecent
      : new Date(candidateRecent.getTime() - 7 * 24 * 60 * 60 * 1000);
  const nextSlot = new Date(mostRecentSlot.getTime() + 7 * 24 * 60 * 60 * 1000);

  const isDue = !baseline || baseline.getTime() < mostRecentSlot.getTime();
  return {
    mode,
    hour,
    weekday,
    retention,
    autoUploadDrive,
    isDue,
    nextRunAt: nextSlot.toISOString(),
  };
}

export function getGoogleDriveConnectionMethod(
  map: Record<string, string>
): 'apps_script' | 'oauth' | 'none' {
  const scriptUrl = map[BACKUP_SETTING_KEYS.GDRIVE_SCRIPT_URL]?.trim() || '';
  const refreshToken = map[BACKUP_SETTING_KEYS.GDRIVE_REFRESH_TOKEN]?.trim() || '';
  const accessToken = map[BACKUP_SETTING_KEYS.GDRIVE_ACCESS_TOKEN]?.trim() || '';
  const mode = map[BACKUP_SETTING_KEYS.GDRIVE_MODE]?.trim() || '';

  if (mode === 'apps_script' && scriptUrl) return 'apps_script';
  if (mode === 'oauth' && (refreshToken || accessToken)) return 'oauth';
  if (scriptUrl) return 'apps_script';
  if (refreshToken || accessToken) return 'oauth';
  return 'none';
}

export function isGoogleDriveConnectedMap(map: Record<string, string>): boolean {
  return getGoogleDriveConnectionMethod(map) !== 'none';
}

function maskScriptUrl(rawUrl: string): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  const marker = '/macros/s/';
  const idx = trimmed.indexOf(marker);
  if (idx === -1) return 'https://script.google.com/••••';
  const tail = trimmed.slice(idx + marker.length);
  const idPart = tail.split('/')[0] || '';
  const shortTail = idPart.length > 6 ? `••••${idPart.slice(-6)}` : '••••';
  return `https://script.google.com/macros/s/${shortTail}/exec`;
}

export function detectWindowsGoogleDriveFolders(): Array<{ label: string; path: string }> {
  const found: Array<{ label: string; path: string }> = [];
  const seen = new Set<string>();
  const addCandidate = (label: string, dirPath: string) => {
    try {
      const normalized = path.resolve(dirPath);
      if (!seen.has(normalized.toLowerCase()) && fs.existsSync(normalized)) {
        seen.add(normalized.toLowerCase());
        found.push({ label, path: normalized });
      }
    } catch {
      // ignore unreachable drives
    }
  };

  const home = os.homedir();
  addCandidate('Google Drive (User Home)', path.join(home, 'Google Drive'));
  addCandidate('My Drive (User Home)', path.join(home, 'My Drive'));
  addCandidate('Google Drive (ملفاتي)', path.join(home, 'ملفاتي'));
  addCandidate('OneDrive (User Home)', path.join(home, 'OneDrive'));

  for (let code = 68; code <= 90; code++) {
    const drive = `${String.fromCharCode(code)}:`;
    addCandidate(`Google Drive (${drive}\\My Drive)`, `${drive}\\My Drive`);
    addCandidate(`Google Drive (${drive}\\ملفاتي)`, `${drive}\\ملفاتي`);
  }

  return found;
}

export async function getBackupPublicStatus(): Promise<BackupPublicStatus> {
  const map = await getBackupSettingsMap();
  const scheduleState = computeScheduleState(map);
  const backups = listLocalBackups();
  const dbPath = path.join(process.cwd(), 'prisma', 'dev.db');
  const dbSize = fs.existsSync(dbPath) ? fs.statSync(dbPath).size : 0;

  const envClientId = process.env.GOOGLE_CLIENT_ID?.trim() || '';
  const envClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() || '';
  const savedClientId = map[BACKUP_SETTING_KEYS.GDRIVE_CLIENT_ID]?.trim() || '';
  const savedClientSecret = map[BACKUP_SETTING_KEYS.GDRIVE_CLIENT_SECRET]?.trim() || '';
  const scriptUrl = map[BACKUP_SETTING_KEYS.GDRIVE_SCRIPT_URL]?.trim() || '';
  const connectionMethod = getGoogleDriveConnectionMethod(map);
  const detectedMirrorFolders = detectWindowsGoogleDriveFolders();

  return {
    schedule: {
      mode: scheduleState.mode,
      hour: scheduleState.hour,
      weekday: scheduleState.weekday,
      retention: scheduleState.retention,
      autoUploadDrive: scheduleState.autoUploadDrive,
      nextRunAt: scheduleState.nextRunAt,
    },
    lastBackup: {
      at: map[BACKUP_SETTING_KEYS.LAST_RUN_AT] || null,
      status: map[BACKUP_SETTING_KEYS.LAST_STATUS] || 'idle',
      message: map[BACKUP_SETTING_KEYS.LAST_MESSAGE] || '',
      file: map[BACKUP_SETTING_KEYS.LAST_FILE] || null,
    },
    googleDrive: {
      connectionMethod,
      scriptUrlConfigured: Boolean(scriptUrl),
      scriptUrlMasked: maskScriptUrl(scriptUrl),
      localMirrorDir: map[BACKUP_SETTING_KEYS.LOCAL_MIRROR_DIR]?.trim() || '',
      detectedMirrorFolders,
      hasEnvCredentials: Boolean(envClientId && envClientSecret),
      clientId: savedClientId || envClientId,
      clientSecretConfigured: Boolean(savedClientSecret || envClientSecret),
      connected: connectionMethod !== 'none',
      email: map[BACKUP_SETTING_KEYS.GDRIVE_EMAIL] || null,
      folderId: map[BACKUP_SETTING_KEYS.GDRIVE_FOLDER_ID] || null,
      lastUploadAt: map[BACKUP_SETTING_KEYS.LAST_DRIVE_AT] || null,
      lastUploadFile: map[BACKUP_SETTING_KEYS.LAST_DRIVE_FILE] || null,
      lastUploadFileId: map[BACKUP_SETTING_KEYS.LAST_DRIVE_FILE_ID] || null,
      lastUploadLink: map[BACKUP_SETTING_KEYS.LAST_DRIVE_LINK] || null,
      lastUploadError: map[BACKUP_SETTING_KEYS.LAST_DRIVE_ERROR] || null,
    },
    database: {
      pathLabel: 'labwise/prisma/dev.db',
      sizeBytes: dbSize,
      backupsDirLabel: 'labwise/backups',
      totalBackupFiles: backups.length,
      totalBackupBytes: backups.reduce((acc, b) => acc + b.sizeBytes, 0),
    },
    backups,
  };
}
