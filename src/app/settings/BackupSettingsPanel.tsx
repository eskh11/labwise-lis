'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Calendar,
  CalendarDays,
  Check,
  ClipboardList,
  Clock,
  Cloud,
  Download,
  Folder,
  FolderOpen,
  HardDrive,
  KeyRound,
  Link2,
  MousePointerClick,
  RefreshCw,
  Save,
  X,
  Zap,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';

export type BackupScheduleMode = 'manual' | 'daily' | 'weekly';

export interface OAuthNotice {
  type: 'success' | 'error';
  message: string;
}

interface LocalBackupEntry {
  name: string;
  sizeBytes: number;
  createdAt: string;
  kind: 'auto' | 'manual';
}

interface BackupPublicStatus {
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

const WEEKDAYS_AR = [
  { value: 6, label: 'السبت (Saturday)' },
  { value: 0, label: 'الأحد (Sunday)' },
  { value: 1, label: 'الإثنين (Monday)' },
  { value: 2, label: 'الثلاثاء (Tuesday)' },
  { value: 3, label: 'الأربعاء (Wednesday)' },
  { value: 4, label: 'الخميس (Thursday)' },
  { value: 5, label: 'الجمعة (Friday)' },
];

const HOURS_LIST = Array.from({ length: 24 }, (_, h) => {
  const period = h < 12 ? 'ص' : 'م';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return {
    value: h,
    label: `${String(h).padStart(2, '0')}:00 (${h12}:00 ${period})`,
  };
});

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDateTimeAr(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('ar-EG', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function scheduleLabel(mode: BackupScheduleMode): string {
  if (mode === 'daily') return 'تلقائي كل يوم';
  if (mode === 'weekly') return 'تلقائي كل أسبوع';
  return 'يدوي فقط';
}

type DriveSetupTab = 'apps_script' | 'local_mirror' | 'oauth';

const APPS_SCRIPT_BRIDGE_CODE = `function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var data = JSON.parse(raw);

    if (data.action === 'ping') {
      var email = '';
      try { email = Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail() || ''; } catch (_) {}
      return jsonOut({ ok: true, email: email });
    }

    var folderName = data.folderName || 'LabWise Backups';
    var folders = DriveApp.getFoldersByName(folderName);
    var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(folderName);

    var bytes = Utilities.base64Decode(data.base64 || '');
    var blob = Utilities.newBlob(bytes, data.mimeType || 'application/octet-stream', data.filename || 'file.bin');
    var file = folder.createFile(blob);

    var permissionWarning = null;
    if (data.makePublic) {
      try {
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      } catch (permErr) {
        permissionWarning = String(permErr);
      }
    }

    var email = '';
    try { email = Session.getEffectiveUser().getEmail() || ''; } catch (_) {}

    return jsonOut({
      ok: true,
      fileId: file.getId(),
      name: file.getName(),
      webViewLink: 'https://drive.google.com/file/d/' + file.getId() + '/view?usp=sharing',
      email: email,
      permissionWarning: permissionWarning
    });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function doGet() {
  return jsonOut({ ok: true, service: 'LabWise Google Drive Bridge Ready' });
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}`;

export default function BackupSettingsPanel({
  oauthNotice,
}: {
  oauthNotice?: OAuthNotice | null;
}) {
  const [status, setStatus] = useState<BackupPublicStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [banner, setBanner] = useState<OAuthNotice | null>(oauthNotice || null);

  // Schedule form state
  const [mode, setMode] = useState<BackupScheduleMode>('manual');
  const [hour, setHour] = useState<number>(2);
  const [weekday, setWeekday] = useState<number>(5);
  const [retention, setRetention] = useState<number>(14);
  const [autoUploadDrive, setAutoUploadDrive] = useState<boolean>(false);

  // Google Drive state (Apps Script + Local Mirror + OAuth fallback)
  const [driveTab, setDriveTab] = useState<DriveSetupTab>('apps_script');
  const [scriptUrl, setScriptUrl] = useState('');
  const [showScriptCode, setShowScriptCode] = useState(true);
  const [copiedScriptCode, setCopiedScriptCode] = useState(false);
  const [localMirrorDir, setLocalMirrorDir] = useState('');
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [showDriveSetup, setShowDriveSetup] = useState(true);
  const [confirmDeleteFile, setConfirmDeleteFile] = useState<string | null>(null);
  const [copiedUri, setCopiedUri] = useState<string | null>(null);
  const [browserOrigin, setBrowserOrigin] = useState<string>('http://localhost:3000');

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      setBrowserOrigin(window.location.origin);
    }
  }, []);

  const applyServerStatus = useCallback(
    (data: BackupPublicStatus, options?: { keepSetupOpen?: boolean }) => {
      setStatus(data);
      setMode(data.schedule.mode);
      setHour(data.schedule.hour);
      setWeekday(data.schedule.weekday);
      setRetention(data.schedule.retention);
      setAutoUploadDrive(data.schedule.autoUploadDrive);
      setClientId(data.googleDrive.clientId || '');
      setLocalMirrorDir(data.googleDrive.localMirrorDir || '');
      if (data.googleDrive.connectionMethod === 'oauth') {
        setDriveTab('oauth');
      } else if (data.googleDrive.connectionMethod === 'apps_script') {
        setDriveTab('apps_script');
        setShowScriptCode(false);
      }
      if (!options?.keepSetupOpen) {
        setShowDriveSetup(!data.googleDrive.connected);
      }
    },
    []
  );

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/backup', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'تعذر تحميل حالة النسخ الاحتياطي');
      }
      applyServerStatus(data);
    } catch (err: any) {
      setBanner({
        type: 'error',
        message: err?.message || 'تعذر الاتصال بخدمة النسخ الاحتياطي',
      });
    } finally {
      setLoading(false);
    }
  }, [applyServerStatus]);

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

  const localhostRedirectUri = 'http://localhost:3000/api/backup/google/callback';
  const currentRedirectUri = `${browserOrigin.replace(/\/+$/, '')}/api/backup/google/callback`;
  const isLanHost = useMemo(() => {
    if (!browserOrigin) return false;
    return (
      !browserOrigin.includes('localhost') &&
      !browserOrigin.includes('127.0.0.1') &&
      browserOrigin.startsWith('http://')
    );
  }, [browserOrigin]);

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedUri(text);
      setTimeout(() => setCopiedUri(null), 2000);
    } catch {
      setBanner({ type: 'error', message: 'تعذر النسخ التلقائي — انسخ الرابط يدوياً.' });
    }
  };

  const handleSaveSchedule = async () => {
    setActionBusy('save_schedule');
    setBanner(null);
    try {
      const res = await fetch('/api/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_schedule',
          mode,
          hour,
          weekday,
          retention,
          autoUploadDrive,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'فشل حفظ الجدولة');
      applyServerStatus(data.status);
      setBanner({
        type: 'success',
        message: `تم حفظ نظام النسخ الاحتياطي (${scheduleLabel(mode)}) بنجاح.`,
      });
    } catch (err: any) {
      setBanner({ type: 'error', message: err?.message || 'حدث خطأ أثناء حفظ الجدولة' });
    } finally {
      setActionBusy(null);
    }
  };

  const handleBackupNow = async () => {
    setActionBusy('backup_now');
    setBanner(null);
    try {
      const res = await fetch('/api/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'backup_now',
          uploadToDrive: Boolean(status?.googleDrive.connected && autoUploadDrive),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'فشل إنشاء النسخة الاحتياطية');
      applyServerStatus(data.status);

      let msg = `تم إنشاء النسخة الاحتياطية "${data.backup?.name}" بنجاح.`;
      if (data.driveUpload?.attempted) {
        msg += data.driveUpload.ok
          ? ' وتم رفعها إلى Google Drive بنجاح.'
          : ` (تم الحفظ محلياً، تعذر الرفع لـ Drive: ${data.driveUpload.error})`;
      }
      setBanner({
        type: data.driveUpload?.attempted && !data.driveUpload.ok ? 'error' : 'success',
        message: msg,
      });
    } catch (err: any) {
      setBanner({ type: 'error', message: err?.message || 'تعذر إنشاء النسخة الاحتياطية' });
    } finally {
      setActionBusy(null);
    }
  };

  const handleUploadToDrive = async (filename?: string) => {
    setActionBusy(filename ? `upload:${filename}` : 'upload_latest');
    setBanner(null);
    try {
      const res = await fetch('/api/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'upload_to_drive',
          ...(filename ? { file: filename } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'فشل الرفع إلى Google Drive');
      applyServerStatus(data.status);
      setBanner({
        type: 'success',
        message: `تم رفع النسخة "${data.uploaded?.name}" إلى مجلد LabWise Backups في Google Drive.`,
      });
    } catch (err: any) {
      setBanner({ type: 'error', message: err?.message || 'تعذر الرفع إلى Google Drive' });
    } finally {
      setActionBusy(null);
    }
  };

  const handleDeleteBackup = async (filename: string) => {
    setActionBusy(`delete:${filename}`);
    setBanner(null);
    try {
      const res = await fetch('/api/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete_backup', file: filename }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'فشل حذف الملف');
      applyServerStatus(data.status);
      setConfirmDeleteFile(null);
      setBanner({ type: 'success', message: `تم حذف النسخة "${filename}".` });
    } catch (err: any) {
      setBanner({ type: 'error', message: err?.message || 'تعذر حذف النسخة' });
    } finally {
      setActionBusy(null);
    }
  };

  const handleSaveGoogleConfig = async () => {
    setActionBusy('save_gdrive_config');
    setBanner(null);
    try {
      const res = await fetch('/api/backup/google/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: clientId.trim(),
          ...(clientSecret.trim() ? { clientSecret: clientSecret.trim() } : {}),
          autoUploadDrive,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'فشل حفظ مفاتيح Google');
      setClientSecret('');
      applyServerStatus(data.status);
      setBanner({
        type: 'success',
        message: 'تم حفظ بيانات Google OAuth بأمان في السيرفر.',
      });
    } catch (err: any) {
      setBanner({ type: 'error', message: err?.message || 'تعذر حفظ مفاتيح Google' });
    } finally {
      setActionBusy(null);
    }
  };

  const handleConnectGoogle = async () => {
    setBanner(null);
    // If user typed a new clientId or clientSecret without hitting Save first, save first automatically
    const trimmedId = clientId.trim();
    const trimmedSecret = clientSecret.trim();
    if (!trimmedId) {
      setBanner({
        type: 'error',
        message: 'أدخل Google OAuth Client ID أولاً ثم أعد المحاولة.',
      });
      return;
    }

    if (
      trimmedSecret ||
      trimmedId !== (status?.googleDrive.clientId || '')
    ) {
      setActionBusy('connect_google');
      try {
        const res = await fetch('/api/backup/google/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientId: trimmedId,
            ...(trimmedSecret ? { clientSecret: trimmedSecret } : {}),
            autoUploadDrive,
          }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data?.error || 'فشل حفظ المفاتيح قبل الربط');
        }
      } catch (err: any) {
        setActionBusy(null);
        setBanner({ type: 'error', message: err?.message || 'تعذر بدء ربط Google' });
        return;
      }
    }

    window.location.href = '/api/backup/google/connect';
  };

  const handleDisconnectGoogle = async () => {
    setActionBusy('disconnect_google');
    setBanner(null);
    try {
      const res = await fetch('/api/backup/google/disconnect', {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'تعذر فصل الحساب');
      setScriptUrl('');
      setShowScriptCode(true);
      applyServerStatus(data.status);
      setBanner({
        type: 'success',
        message: 'تم فصل حساب Google Drive بنجاح.',
      });
    } catch (err: any) {
      setBanner({ type: 'error', message: err?.message || 'تعذر فصل حساب Google' });
    } finally {
      setActionBusy(null);
    }
  };

  const handleCopyScriptCode = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_BRIDGE_CODE);
      setCopiedScriptCode(true);
      setTimeout(() => setCopiedScriptCode(false), 2500);
    } catch {
      setBanner({
        type: 'error',
        message: 'تعذر النسخ التلقائي — حدد الكود وانسخه يدوياً (Ctrl+C).',
      });
    }
  };

  const handleConnectAppsScript = async () => {
    const trimmed = scriptUrl.trim();
    if (!trimmed) {
      setBanner({
        type: 'error',
        message: 'الصق رابط Web app URL المنتهي بـ /exec من Google Apps Script أولاً.',
      });
      return;
    }

    setActionBusy('connect_apps_script');
    setBanner(null);
    try {
      const res = await fetch('/api/backup/google/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scriptUrl: trimmed,
          testConnection: true,
          autoUploadDrive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'تعذر الاتصال برابط Google Apps Script');
      }
      setScriptUrl('');
      applyServerStatus(data.status);
      setBanner({
        type: 'success',
        message: data.email
          ? `تم اختبار وربط Google Drive (${data.email}) بنجاح بالطريقة السريعة`
          : 'تم اختبار وربط Google Drive بنجاح بالطريقة السريعة (جاهز لرفع النسخ والتقارير الآن)',
      });
    } catch (err: any) {
      setBanner({
        type: 'error',
        message: err?.message || 'فشل اختبار رابط Google Apps Script',
      });
    } finally {
      setActionBusy(null);
    }
  };

  const handleSaveLocalMirror = async (overridePath?: string) => {
    const targetPath = typeof overridePath === 'string' ? overridePath : localMirrorDir.trim();
    setActionBusy('save_local_mirror');
    setBanner(null);
    try {
      const res = await fetch('/api/backup/google/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          localMirrorDir: targetPath,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'تعذر حفظ مسار المجلد المحلي');
      }
      applyServerStatus(data.status, { keepSetupOpen: true });
      setBanner({
        type: 'success',
        message: targetPath
          ? `تم تفعيل المزامنة المحلية داخل: ${targetPath}`
          : 'تم إلغاء مجلد المزامنة المحلي.',
      });
    } catch (err: any) {
      setBanner({
        type: 'error',
        message: err?.message || 'تعذر حفظ مجلد المزامنة',
      });
    } finally {
      setActionBusy(null);
    }
  };

  if (loading && !status) {
    return (
      <div className="space-y-5" dir="rtl">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white p-5 rounded-2xl border border-slate-200/80 space-y-3"
            >
              <Skeleton className="h-4 w-32 rounded-full" />
              <Skeleton className="h-7 w-40 rounded-lg" />
              <Skeleton className="h-3 w-28 rounded-full" />
            </div>
          ))}
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 space-y-4">
          <Skeleton className="h-5 w-52 rounded-lg" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" dir="rtl">
      {banner && (
        <div
          className={`px-4 py-3 rounded-xl text-sm font-medium border flex items-start justify-between gap-3 ${
            banner.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-red-50 text-red-800 border-red-200'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            {banner.type === 'success' ? (
              <Check className="w-4 h-4 shrink-0" strokeWidth={2.5} />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={2.2} />
            )}
            <span>{banner.message}</span>
          </span>
          <button
            type="button"
            aria-label="Close"
            onClick={() => setBanner(null)}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-xs opacity-70 hover:opacity-100 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={2.2} />
          </button>
        </div>
      )}

      {/* Summary Health Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-[20px] border border-[#F0F0F0] shadow-vora-card space-y-1.5 min-w-0">
          <div className="text-xs font-medium text-[#858585] flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 truncate">
              <HardDrive className="w-3.5 h-3.5 text-[#404040] shrink-0" strokeWidth={2} />
              <span className="truncate">قاعدة البيانات المحلية</span>
            </span>
            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#F4F4F4] text-[#656565] font-mono whitespace-nowrap shrink-0">
              SQLite
            </span>
          </div>
          <div className="text-xl font-bold text-[#0F0F0F] font-mono" dir="ltr">
            {formatBytes(status?.database.sizeBytes || 0)}
          </div>
          <div className="text-[11px] text-[#858585] truncate" dir="ltr">
            {status?.database.pathLabel} • {status?.database.totalBackupFiles || 0} نسخة محفوظة
          </div>
        </div>

        <div className="bg-white p-5 rounded-[20px] border border-[#F0F0F0] shadow-vora-card space-y-1.5 min-w-0">
          <div className="text-xs font-medium text-[#858585] flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 truncate">
              <Clock className="w-3.5 h-3.5 text-[#404040] shrink-0" strokeWidth={2} />
              <span className="truncate">نظام النسخ الحالي</span>
            </span>
            <span
              className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold whitespace-nowrap shrink-0 ${
                status?.schedule.mode === 'manual'
                  ? 'bg-[#EEF2FF] text-[#2953E8]'
                  : 'bg-[#E8FAFC] text-[#379981]'
              }`}
            >
              {scheduleLabel(status?.schedule.mode || 'manual')}
            </span>
          </div>
          <div className="text-sm font-bold text-[#0F0F0F]">
            آخر نسخة: {formatDateTimeAr(status?.lastBackup.at || null)}
          </div>
          <div className="text-[11px] text-[#858585]">
            {status?.schedule.nextRunAt
              ? `القادمة: ${formatDateTimeAr(status.schedule.nextRunAt)}`
              : 'التشغيل يدوي عند الطلب'}
          </div>
        </div>

        <div className="bg-white p-5 rounded-[20px] border border-[#F0F0F0] shadow-vora-card space-y-1.5 min-w-0">
          <div className="text-xs font-medium text-[#858585] flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 truncate">
              <Cloud className="w-3.5 h-3.5 text-[#2953E8] shrink-0" strokeWidth={2} />
              <span className="truncate">Google Drive</span>
            </span>
            <span
              className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full font-semibold whitespace-nowrap shrink-0 ${
                status?.googleDrive.connected
                  ? 'bg-[#E2FFE7] text-[#379941]'
                  : status?.googleDrive.localMirrorDir
                  ? 'bg-[#EEF2FF] text-[#2953E8]'
                  : 'bg-[#F4F4F4] text-[#656565]'
              }`}
            >
              {status?.googleDrive.connectionMethod === 'apps_script' ? (
                <>
                  <Zap className="w-3 h-3 shrink-0" strokeWidth={2.2} />
                  <span>متصل (سريع)</span>
                </>
              ) : status?.googleDrive.connectionMethod === 'oauth' ? (
                'متصل (OAuth)'
              ) : status?.googleDrive.localMirrorDir ? (
                'مزامنة مجلد محلي'
              ) : (
                'غير مرتبط'
              )}
            </span>
          </div>
          <div className="text-sm font-bold text-slate-900 truncate" dir="ltr">
            {status?.googleDrive.connected
              ? status.googleDrive.email ||
                status.googleDrive.scriptUrlMasked ||
                'Google Drive Linked'
              : status?.googleDrive.localMirrorDir || 'Not Linked Yet'}
          </div>
          <div className="text-[11px] text-slate-500 truncate">
            {status?.googleDrive.lastUploadAt
              ? `آخر رفع: ${formatDateTimeAr(status.googleDrive.lastUploadAt)}`
              : 'مجلد الحفظ: LabWise Backups'}
          </div>
        </div>
      </div>

      {/* Card 1: Backup Schedule & Instant Backup Actions */}
      <div className="bg-white p-5 sm:p-6 rounded-[20px] border border-[#F0F0F0] shadow-vora-card space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#F0F0F0] pb-4">
          <div>
            <h3 className="font-bold text-base text-[#0F0F0F]">
              النسخ الاحتياطي والجدولة التلقائية (Manual / Daily / Weekly)
            </h3>
            <p className="text-xs text-[#858585] mt-0.5">
              يتم أخذ نسخة آمنة ومتسقة من قاعدة البيانات باستخدام SQLite <code className="bg-[#F4F4F4] px-1.5 py-0.5 rounded">VACUUM INTO</code> دون إيقاف العمل في المعمل.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleBackupNow}
              disabled={actionBusy !== null}
              className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#2953E8] hover:bg-[#1F43C3] disabled:opacity-60 text-white text-sm font-semibold shadow-brand-blue transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4 shrink-0" strokeWidth={2} />
              <span>
                {actionBusy === 'backup_now' ? 'جاري إنشاء النسخة...' : 'نسخة احتياطية الآن'}
              </span>
            </button>
            <a
              href="/api/backup/download?live=1"
              className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#E7ECFF] hover:bg-[#DCE4FF] text-[#2953E8] text-sm font-semibold transition-colors flex items-center gap-2"
            >
              <Download className="w-4 h-4 shrink-0" strokeWidth={2} />
              <span>تحميل نسخة فورية (.db)</span>
            </a>
          </div>
        </div>

        {/* Mode Radio Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(
            [
              {
                id: 'manual' as const,
                Icon: MousePointerClick,
                title: 'يدوي فقط (Manual)',
                desc: 'يتم إنشاء النسخ الاحتياطية عند الضغط على الزر فقط بدون جدولة تلقائية.',
              },
              {
                id: 'daily' as const,
                Icon: Calendar,
                title: 'تلقائي كل يوم (Daily)',
                desc: 'نسخة احتياطية آلية يومياً في الساعة المحددة مع تنظيف النسخ الأقدم.',
              },
              {
                id: 'weekly' as const,
                Icon: CalendarDays,
                title: 'تلقائي كل أسبوع (Weekly)',
                desc: 'نسخة احتياطية آلية مرة كل أسبوع في اليوم والساعة المحددين.',
              },
            ] as const
          ).map((opt) => {
            const active = mode === opt.id;
            const OptIcon = opt.Icon;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                className={`text-right p-4 rounded-[18px] border-2 transition-[background-color,border-color,color,box-shadow,transform] cursor-pointer ${
                  active
                    ? 'border-[#2953E8] bg-[#EEF2FF]/75'
                    : 'border-[#EAEAEA] hover:border-[#2953E8]/35 bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold text-sm text-[#0F0F0F] flex items-center gap-2">
                    <OptIcon className="w-4 h-4 text-[#2953E8] shrink-0" strokeWidth={2} />
                    <span>{opt.title}</span>
                  </span>
                  <span
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                      active ? 'border-[#2953E8] bg-[#2953E8]' : 'border-[#D2D2D2]'
                    }`}
                  >
                    {active && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">{opt.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Schedule Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-slate-50/80 p-4 rounded-xl border border-slate-200/80">
          {mode === 'weekly' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                يوم النسخ الأسبوعي
              </label>
              <select
                value={weekday}
                onChange={(e) => setWeekday(Number(e.target.value))}
                className="w-full min-h-[44px] sm:min-h-[42px] px-3 py-2 border border-slate-200 rounded-lg text-base sm:text-sm bg-white"
              >
                {WEEKDAYS_AR.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              ساعة التنفيذ التلقائي
            </label>
            <select
              value={hour}
              disabled={mode === 'manual'}
              onChange={(e) => setHour(Number(e.target.value))}
              className="w-full min-h-[44px] sm:min-h-[42px] px-3 py-2 border border-slate-200 rounded-lg text-base sm:text-sm bg-white disabled:bg-slate-100 disabled:text-slate-400"
            >
              {HOURS_LIST.map((h) => (
                <option key={h.value} value={h.value}>
                  {h.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              الاحتفاظ بآخر (نسخ تلقائية)
            </label>
            <select
              value={retention}
              onChange={(e) => setRetention(Number(e.target.value))}
              className="w-full min-h-[44px] sm:min-h-[42px] px-3 py-2 border border-slate-200 rounded-lg text-base sm:text-sm bg-white"
            >
              {[5, 7, 14, 30, 60].map((n) => (
                <option key={n} value={n}>
                  {n} نسخ
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <label className="flex items-center gap-2.5 cursor-pointer bg-white px-3 py-2.5 rounded-lg border border-slate-200 w-full min-h-[42px]">
              <input
                type="checkbox"
                checked={autoUploadDrive}
                onChange={(e) => setAutoUploadDrive(e.target.checked)}
                className="w-4 h-4 accent-sky-600 rounded"
              />
              <span className="text-xs font-semibold text-slate-700">
                رفع النسخ تلقائياً إلى Google Drive
              </span>
            </label>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            ملاحظة: يعمل المُجدول التلقائي طوال فترة تشغيل سيرفر المعمل (LabWise Server) دون الحاجة لبرامج خارجية.
          </p>
          <button
            type="button"
            onClick={handleSaveSchedule}
            disabled={actionBusy !== null}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            {actionBusy !== 'save_schedule' && <Check className="w-4 h-4 shrink-0" strokeWidth={2.5} />}
            <span>{actionBusy === 'save_schedule' ? 'جاري الحفظ...' : 'حفظ إعدادات الجدولة'}</span>
          </button>
        </div>
      </div>

      {/* Card 2: Google Drive Account Linking (Easy Apps Script + Local Sync Folder + OAuth) */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <Cloud className="w-5 h-5 text-sky-600 shrink-0" strokeWidth={2} />
              <span>ربط Google Drive (النسخ السحابية + روابط تقارير واتساب التلقائية)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              اختر الطريقة الأسهل للمعمل: الربط السريع برابط Google Apps Script (بدون Google Cloud) أو المزامنة مع مجلد Drive على الكمبيوتر.
            </p>
          </div>

          {status?.googleDrive.connected && (
            <button
              type="button"
              onClick={() => setShowDriveSetup((v) => !v)}
              className="text-xs font-semibold text-sky-700 hover:text-sky-800 bg-sky-50 px-3 py-1.5 rounded-lg border border-sky-200 self-start sm:self-auto"
            >
              {showDriveSetup ? 'إخفاء إعدادات الربط' : 'إدارة / تغيير طريقة الربط'}
            </button>
          )}
        </div>

        {/* Connected Cloud State Panel */}
        {status?.googleDrive.connected && (
          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-emerald-900">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                <span>Google Drive مرتبط وجاهز للمزامنة</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white text-emerald-700 border border-emerald-200">
                  {status.googleDrive.connectionMethod === 'apps_script' ? (
                    <>
                      <Zap className="w-3 h-3 shrink-0" strokeWidth={2.2} />
                      <span>Apps Script السريع</span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="w-3 h-3 shrink-0" strokeWidth={2} />
                      <span>OAuth 2.0</span>
                    </>
                  )}
                </span>
              </div>
              {status.googleDrive.email && (
                <div className="text-xs text-emerald-800" dir="ltr">
                  Account: <strong>{status.googleDrive.email}</strong>
                </div>
              )}
              {status.googleDrive.scriptUrlMasked && (
                <div className="text-xs text-emerald-800 font-mono truncate" dir="ltr">
                  Web App: {status.googleDrive.scriptUrlMasked}
                </div>
              )}
              {status.googleDrive.lastUploadAt && (
                <div className="text-xs text-emerald-700 flex flex-wrap items-center gap-2">
                  <span>
                    آخر رفع: {status.googleDrive.lastUploadFile} (
                    {formatDateTimeAr(status.googleDrive.lastUploadAt)})
                  </span>
                  {status.googleDrive.lastUploadLink && (
                    <a
                      href={status.googleDrive.lastUploadLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline font-semibold text-sky-700"
                    >
                      فتح في Drive ↗
                    </a>
                  )}
                </div>
              )}
              {status.googleDrive.lastUploadError && (
                <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5 mt-1">
                  تنبيه آخر محاولة رفع: {status.googleDrive.lastUploadError}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => handleUploadToDrive()}
                disabled={actionBusy !== null}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Cloud className="w-4 h-4 shrink-0" strokeWidth={2} />
                <span>
                  {actionBusy === 'upload_latest'
                    ? 'جاري الرفع لـ Drive...'
                    : 'رفع أحدث نسخة لـ Drive الآن'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleDisconnectGoogle}
                disabled={actionBusy !== null}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-red-50 text-red-600 border border-red-200 text-sm font-semibold transition-colors"
              >
                فصل الربط
              </button>
            </div>
          </div>
        )}

        {/* Active Local Mirror Badge */}
        {status?.googleDrive.localMirrorDir && (
          <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="text-sky-900 min-w-0 flex flex-wrap items-center gap-1.5">
              <span className="font-bold inline-flex items-center gap-1">
                <Folder className="w-3.5 h-3.5 text-sky-600 shrink-0" strokeWidth={2} />
                <span>المزامنة المحلية التلقائية مفعّلة في:</span>
              </span>
              <code className="font-mono bg-white px-2 py-0.5 rounded border border-sky-200 break-all" dir="ltr">
                {status.googleDrive.localMirrorDir}
              </code>
            </div>
            <button
              type="button"
              onClick={() => handleSaveLocalMirror('')}
              disabled={actionBusy !== null}
              className="text-red-600 hover:underline font-semibold shrink-0 self-start sm:self-auto"
            >
              إيقاف المجلد
            </button>
          </div>
        )}

        {/* 3-Method Setup Section */}
        {showDriveSetup && (
          <div className="space-y-4">
            {/* Method Switcher Tabs */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {(
                [
                  {
                    id: 'apps_script' as const,
                    Icon: Zap,
                    badge: 'الأسهل والمُوصى به',
                    title: 'الربط السريع (Apps Script)',
                    desc: 'بدون Google Cloud أو Client ID — يدعم النسخ الاحتياطي + رابط واتساب PDF مباشرة.',
                  },
                  {
                    id: 'local_mirror' as const,
                    Icon: Folder,
                    badge: 'أوتوماتيك على الجهاز',
                    title: 'مجلد Drive للكمبيوتر',
                    desc: 'نسخ تلقائي داخل Google Drive Desktop / OneDrive بدون أي أكواد.',
                  },
                  {
                    id: 'oauth' as const,
                    Icon: KeyRound,
                    badge: 'متقدم',
                    title: 'Google OAuth 2.0',
                    desc: 'للمطورين باستخدام Client ID و Client Secret من Google Cloud Console.',
                  },
                ] as const
              ).map((tab) => {
                const active = driveTab === tab.id;
                const DriveTabIcon = tab.Icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDriveTab(tab.id)}
                    className={`text-right p-3.5 rounded-xl border-2 transition-[background-color,border-color,color,box-shadow,transform] space-y-1 ${
                      active
                        ? 'border-sky-600 bg-sky-50/70 shadow-sm'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs sm:text-sm text-slate-900 flex items-center gap-1.5 min-w-0">
                        <DriveTabIcon className="w-4 h-4 text-sky-600 shrink-0" strokeWidth={2} />
                        <span>{tab.title}</span>
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-sky-600 text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">{tab.desc}</p>
                  </button>
                );
              })}
            </div>

            {/* Method 1: Quick Google Apps Script Bridge */}
            {driveTab === 'apps_script' && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3 text-xs text-slate-600 leading-relaxed">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                      <Zap className="w-4 h-4 text-blue-600 shrink-0" strokeWidth={2.2} />
                      <span>خطوات الربط السريع في دقيقتين (مرة واحدة فقط — بدون Google Cloud Console):</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowScriptCode((v) => !v)}
                      className="text-xs font-semibold text-sky-700 hover:underline"
                    >
                      {showScriptCode ? 'إخفاء الكود' : 'عرض كود السكربت'}
                    </button>
                  </div>

                  <ol className="list-decimal list-inside space-y-1.5 text-slate-700">
                    <li>
                      افتح{' '}
                      <a
                        href="https://script.google.com/home/projects/create"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-700 font-bold underline"
                      >
                        script.google.com (إنشاء مشروع جديد) ↗
                      </a>{' '}
                      بحساب Gmail الخاص بالمعمل.
                    </li>
                    <li>
                      امسح أي سطور افتراضية داخل <code className="bg-slate-200 px-1 rounded">Code.gs</code>، واضغط زر <strong>نسخ الكود</strong> بالأسفل والصقه مكانه، ثم احفظ (<code dir="ltr">Ctrl + S</code>).
                    </li>
                    <li>
                      من أعلى اليمين اضغط <strong>Deploy ← New deployment ← Select type: Web app</strong>.
                    </li>
                    <li>
                      اضبط <strong>Execute as: Me</strong> و<strong>Who has access: Anyone</strong> ثم اضغط <strong>Deploy</strong> ووافق على الصلاحيات (لو ظهرت رسالة تحذير Google، اضغط <em>Advanced ← Go to project</em>).
                    </li>
                    <li>
                      انسخ رابط <strong>Web app URL</strong> (ينتهي بـ <code dir="ltr">/exec</code>) والصقه في الخانة بالأسفل.
                    </li>
                  </ol>

                  {showScriptCode && (
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-700">
                          كود <code className="font-mono">Code.gs</code> الجاهز للنسخ:
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyScriptCode}
                          className="min-h-[34px] px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedScriptCode ? (
                            <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
                          ) : (
                            <ClipboardList className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                          )}
                          <span>{copiedScriptCode ? 'تم نسخ الكود بنجاح!' : 'نسخ الكود'}</span>
                        </button>
                      </div>
                      <pre
                        dir="ltr"
                        className="p-3 rounded-lg bg-slate-900 text-slate-100 font-mono text-[11px] overflow-x-auto max-h-56 leading-relaxed"
                      >
                        {APPS_SCRIPT_BRIDGE_CODE}
                      </pre>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    رابط Google Apps Script Web App URL (ينتهي بـ /exec)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="url"
                      dir="ltr"
                      value={scriptUrl}
                      onChange={(e) => setScriptUrl(e.target.value)}
                      placeholder={
                        status?.googleDrive.scriptUrlMasked ||
                        'https://script.google.com/macros/s/AKfycb.../exec'
                      }
                      className="flex-1 min-h-[44px] px-3 py-2 border border-slate-200 rounded-xl text-base sm:text-sm font-mono bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleConnectAppsScript}
                      disabled={actionBusy !== null}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-bold shadow-sm transition-colors shrink-0 flex items-center justify-center gap-2 whitespace-nowrap"
                    >
                      <Zap className="w-4 h-4 shrink-0" strokeWidth={2} />
                      <span>
                        {actionBusy === 'connect_apps_script'
                          ? 'جاري الاختبار والربط...'
                          : 'اختبار وحفظ الربط السريع'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Method 2: Local Synced Google Drive / OneDrive Folder */}
            {driveTab === 'local_mirror' && (
              <div className="space-y-4 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="space-y-1">
                  <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                    <Folder className="w-4 h-4 text-sky-600 shrink-0" strokeWidth={2} />
                    <span>المزامنة التلقائية مع مجلد Google Drive على الكمبيوتر (Google Drive for Desktop)</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    عند تفعيل تطبيق Google Drive للكمبيوتر على الويندوز، اختر المجلد أو اكتب مساره وسيتم حفظ نسخة آلية من قاعدة البيانات (<code dir="ltr">.db</code>) وتقارير المرضى (<code dir="ltr">PDF</code>) داخله فور كل حفظ دون الحاجة لأي خطوات سحابية.
                  </p>
                  <p className="text-[11px] text-slate-800 bg-slate-100 border border-slate-300 rounded-lg px-2.5 py-1.5">
                    ملاحظة: المجلد المحلي لا يُنشئ رابط مشاركة خارجي لزر الواتساب بمفرده؛ للحصول على رابط واتساب مباشر للمريض استخدم تبويب &quot;الربط السريع&quot; (ويمكنك استخدام الطريقتين معاً).
                  </p>
                </div>

                {status?.googleDrive.detectedMirrorFolders &&
                  status.googleDrive.detectedMirrorFolders.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-xs font-semibold text-slate-700">
                        مجلدات سحابية تم اكتشافها تلقائياً على هذا الجهاز (اضغط للاختيار):
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {status.googleDrive.detectedMirrorFolders.map((item) => {
                          const suggested = `${item.path.replace(/[\\/]+$/, '')}\\LabWise Backups`;
                          return (
                            <button
                              key={item.path}
                              type="button"
                              onClick={() => setLocalMirrorDir(suggested)}
                              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white hover:bg-sky-50 border border-slate-200 hover:border-sky-300 text-xs font-semibold text-slate-800 flex items-center gap-1.5"
                            >
                              <FolderOpen className="w-3.5 h-3.5 text-sky-600 shrink-0" strokeWidth={2} />
                              <span>{item.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    مسار مجلد المزامنة على السيرفر
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="text"
                      dir="ltr"
                      value={localMirrorDir}
                      onChange={(e) => setLocalMirrorDir(e.target.value)}
                      placeholder="G:\My Drive\LabWise Backups"
                      className="flex-1 min-h-[44px] px-3 py-2 border border-slate-200 rounded-xl text-base sm:text-sm font-mono bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveLocalMirror()}
                      disabled={actionBusy !== null}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-bold transition-colors shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {actionBusy !== 'save_local_mirror' && <Save className="w-4 h-4 shrink-0" strokeWidth={2} />}
                      <span>
                        {actionBusy === 'save_local_mirror'
                          ? 'جاري الحفظ...'
                          : 'حفظ مجلد المزامنة'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Method 3: Advanced Google OAuth 2.0 */}
            {driveTab === 'oauth' && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5 text-xs text-slate-600 leading-relaxed">
                  <div className="font-bold text-slate-800 text-sm">
                    خطوات ربط Google OAuth 2.0 (للمستخدمين المتقدمين):
                  </div>
                  <ol className="list-decimal list-inside space-y-1.5">
                    <li>
                      افتح{' '}
                      <a
                        href="https://console.cloud.google.com/apis/credentials"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-700 font-semibold underline"
                      >
                        Google Cloud Console
                      </a>{' '}
                      وأنشئ مشروعاً ثم فعّل <strong className="text-slate-800">Google Drive API</strong>.
                    </li>
                    <li>
                      من <strong>OAuth consent screen</strong> أضف إيميل المعمل في <strong>Test users</strong>.
                    </li>
                    <li>
                      أنشئ <strong>OAuth client ID → Web application</strong> وأضف رابط الرجوع التالي في <strong>Authorized redirect URIs</strong>:
                    </li>
                  </ol>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 bg-white p-2.5 rounded-lg border border-slate-200">
                    <code className="text-[11px] sm:text-xs font-mono text-slate-800 break-all flex-1" dir="ltr">
                      {localhostRedirectUri}
                    </code>
                    <button
                      type="button"
                      onClick={() => handleCopy(localhostRedirectUri)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs shrink-0 inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedUri === localhostRedirectUri && (
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" strokeWidth={2.5} />
                      )}
                      <span>{copiedUri === localhostRedirectUri ? 'تم النسخ' : 'نسخ Redirect URI'}</span>
                    </button>
                  </div>

                  {isLanHost && (
                    <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-900">
                      <strong>ملاحظة هامة للشبكة المحلية:</strong> افتح هذه الصفحة من جهاز السيرفر عبر{' '}
                      <code className="font-mono font-bold" dir="ltr">http://localhost:3000/settings?tab=backup</code>{' '}
                      لأن Google لا تسمح بعناوين IP المحلية في OAuth.
                    </div>
                  )}

                  {currentRedirectUri !== localhostRedirectUri && !isLanHost && (
                    <div className="text-[11px] text-slate-500">
                      الرابط الحالي المكتشف: <code dir="ltr">{currentRedirectUri}</code>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Google OAuth Client ID
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={clientId}
                      onChange={(e) => setClientId(e.target.value)}
                      placeholder="xxxxxxxxxxxx-xxxxxxxxxxxxxxxx.apps.googleusercontent.com"
                      className="w-full min-h-[44px] sm:min-h-[42px] px-3 py-2 border border-slate-200 rounded-lg text-base sm:text-sm font-mono bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Google OAuth Client Secret
                    </label>
                    <input
                      type="password"
                      dir="ltr"
                      value={clientSecret}
                      onChange={(e) => setClientSecret(e.target.value)}
                      placeholder={
                        status?.googleDrive.clientSecretConfigured
                          ? '•••••••••••• (محفوظ ومشفّر في السيرفر)'
                          : 'GOCSPX-xxxxxxxxxxxxxxxxxxxxxxxx'
                      }
                      className="w-full min-h-[44px] sm:min-h-[42px] px-3 py-2 border border-slate-200 rounded-lg text-base sm:text-sm font-mono bg-white"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleSaveGoogleConfig}
                    disabled={actionBusy !== null}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-sm font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {actionBusy !== 'save_gdrive_config' && <Save className="w-4 h-4 shrink-0" strokeWidth={2} />}
                    <span>{actionBusy === 'save_gdrive_config' ? 'جاري الحفظ...' : 'حفظ مفاتيح OAuth'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleConnectGoogle}
                    disabled={actionBusy !== null}
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <Link2 className="w-4 h-4 shrink-0" strokeWidth={2} />
                    <span>
                      {status?.googleDrive.connectionMethod === 'oauth'
                        ? 'إعادة ربط / تغيير حساب Google'
                        : 'ربط حساب Google Drive بـ OAuth'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Card 3: Local Backup Archive List */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-base text-slate-900">
              أرشيف النسخ الاحتياطية المحفوظة على السيرفر
            </h3>
            <p className="text-xs text-slate-500">
              المسار: <code className="bg-slate-100 px-1.5 py-0.5 rounded font-mono" dir="ltr">{status?.database.backupsDirLabel}</code> • الإجمالي:{' '}
              {formatBytes(status?.database.totalBackupBytes || 0)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void fetchStatus()}
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 px-3 py-1.5 rounded-lg self-start sm:self-auto inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span>تحديث القائمة</span>
          </button>
        </div>

        {!status || status.backups.length === 0 ? (
          <div className="p-8 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 space-y-2">
            <div className="inline-flex w-10 h-10 rounded-xl bg-slate-100 text-slate-400 items-center justify-center mx-auto">
              <Archive className="w-5 h-5" strokeWidth={2} />
            </div>
            <div className="text-sm font-semibold text-slate-700">
              لا توجد نسخ احتياطية محفوظة في المجلد حتى الآن
            </div>
            <p className="text-xs text-slate-500">
              اضغط على &quot;نسخة احتياطية الآن&quot; بالأعلى لإنشاء أول نسخة احتياطية فورية.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile & Tablet Cards (< xl) */}
            <div className="xl:hidden grid grid-cols-1 md:grid-cols-2 gap-3">
              {status.backups.map((b) => (
                <div
                  key={b.name}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-mono text-xs font-bold text-slate-800 break-all" dir="ltr">
                      {b.name}
                    </div>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold whitespace-nowrap shrink-0 ${
                        b.kind === 'auto'
                          ? 'bg-sky-50 text-sky-700 border border-sky-200'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {b.kind === 'auto' ? 'تلقائي' : 'يدوي'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 flex items-center justify-between gap-2">
                    <span>{formatDateTimeAr(b.createdAt)}</span>
                    <span className="font-mono font-semibold text-slate-700 whitespace-nowrap shrink-0" dir="ltr">
                      {formatBytes(b.sizeBytes)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={`/api/backup/download?file=${encodeURIComponent(b.name)}`}
                      className="min-h-[40px] flex-1 px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-800 text-xs font-semibold flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                      <span>تحميل</span>
                    </a>
                    {status.googleDrive.connected && (
                      <button
                        type="button"
                        onClick={() => handleUploadToDrive(b.name)}
                        disabled={actionBusy !== null}
                        className="min-h-[40px] flex-1 px-3 py-2 rounded-lg bg-sky-50 border border-sky-200 text-sky-700 text-xs font-semibold whitespace-nowrap inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Cloud className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                        <span>{actionBusy === `upload:${b.name}` ? 'جاري الرفع...' : 'Drive'}</span>
                      </button>
                    )}
                    {confirmDeleteFile === b.name ? (
                      <button
                        type="button"
                        onClick={() => handleDeleteBackup(b.name)}
                        disabled={actionBusy !== null}
                        className="min-h-[40px] px-3 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold whitespace-nowrap"
                      >
                        تأكيد الحذف
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteFile(b.name)}
                        className="min-h-[40px] px-3 py-2 rounded-lg bg-white border border-red-200 text-red-600 text-xs font-semibold whitespace-nowrap"
                      >
                        حذف
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table (xl+) */}
            <div className="hidden xl:block overflow-x-auto rounded-xl border border-slate-200/80">
              <table className="w-full min-w-[780px] text-right border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                    <th className="py-3 px-4">اسم الملف</th>
                    <th className="py-3 px-4 whitespace-nowrap">النوع</th>
                    <th className="py-3 px-4 whitespace-nowrap">الحجم</th>
                    <th className="py-3 px-4 whitespace-nowrap">تاريخ الإنشاء</th>
                    <th className="py-3 px-4 text-left whitespace-nowrap">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {status.backups.map((b) => (
                    <tr key={b.name} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-800 break-all" dir="ltr">
                        {b.name}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold whitespace-nowrap ${
                            b.kind === 'auto'
                              ? 'bg-sky-50 text-sky-700 border border-sky-200'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {b.kind === 'auto' ? 'تلقائي' : 'يدوي'}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap" dir="ltr">
                        {formatBytes(b.sizeBytes)}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {formatDateTimeAr(b.createdAt)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <a
                            href={`/api/backup/download?file=${encodeURIComponent(b.name)}`}
                            className="min-h-[34px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                            <span>تحميل</span>
                          </a>
                          {status.googleDrive.connected && (
                            <button
                              type="button"
                              onClick={() => handleUploadToDrive(b.name)}
                              disabled={actionBusy !== null}
                              className="min-h-[34px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Cloud className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                              <span>
                                {actionBusy === `upload:${b.name}`
                                  ? 'جاري الرفع...'
                                  : 'رفع لـ Drive'}
                              </span>
                            </button>
                          )}
                          {confirmDeleteFile === b.name ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteBackup(b.name)}
                              disabled={actionBusy !== null}
                              className="min-h-[34px] inline-flex items-center px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                            >
                              تأكيد الحذف
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteFile(b.name)}
                              className="min-h-[34px] inline-flex items-center px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold transition-colors whitespace-nowrap"
                            >
                              حذف
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
