import crypto from 'crypto';
import fs from 'fs';
import prisma from '@/lib/prisma';
import {
  BACKUP_SETTING_KEYS,
  deleteBackupSettings,
  getBackupSettingsMap,
  getGoogleDriveConnectionMethod,
  getSafeBackupFilePath,
  saveBufferToLocalMirror,
  setBackupSettings,
} from '@/lib/backupService';

const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_ENDPOINT = 'https://www.googleapis.com/oauth2/v2/userinfo';
const GOOGLE_DRIVE_FILES_ENDPOINT = 'https://www.googleapis.com/drive/v3/files';
const GOOGLE_DRIVE_UPLOAD_ENDPOINT = 'https://www.googleapis.com/upload/drive/v3/files';
const GOOGLE_REVOKE_ENDPOINT = 'https://oauth2.googleapis.com/revoke';

const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/userinfo.email',
].join(' ');

const DRIVE_FOLDER_NAME = 'LabWise Backups';
const REPORT_DRIVE_FOLDER_NAME = 'LabWise Patient Reports';
const REPORT_DRIVE_FOLDER_KEY = 'report_drive_folder_id';
const REPORT_DRIVE_SHARE_PREFIX = 'report_drive_share_';
export const GDRIVE_STATE_COOKIE = 'labwise_gdrive_oauth_state';

export function validateAppsScriptUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('رابط Google Apps Script غير صالح');
  }

  if (parsed.protocol !== 'https:' || parsed.hostname !== 'script.google.com') {
    throw new Error('يجب أن يبدأ الرابط بـ https://script.google.com/');
  }

  if (!parsed.pathname.includes('/macros/') || !parsed.pathname.endsWith('/exec')) {
    throw new Error(
      'الرابط غير مكتمل — تأكد من نسخ رابط Web app URL المنتهي بـ /exec وليس رابط محرر الكود'
    );
  }

  return trimmed;
}

interface AppsScriptUploadResponse {
  ok: boolean;
  fileId?: string;
  name?: string;
  webViewLink?: string;
  email?: string;
  permissionWarning?: string | null;
  error?: string;
}

async function callAppsScript(
  rawScriptUrl: string,
  payload: Record<string, any>
): Promise<AppsScriptUploadResponse> {
  const validUrl = validateAppsScriptUrl(rawScriptUrl);
  const res = await fetch(validUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
    redirect: 'follow',
    signal: AbortSignal.timeout(45_000),
  });

  const text = await res.text();
  const trimmed = text.trim();

  if (
    trimmed.startsWith('<!doctype html') ||
    trimmed.startsWith('<html') ||
    res.url.includes('accounts.google.com')
  ) {
    throw new Error(
      'تعذر الوصول لرابط Google Apps Script — تأكد عند النشر (Deploy) أن خيار "Who has access" مضبوط على "Anyone"'
    );
  }

  let data: AppsScriptUploadResponse;
  try {
    data = JSON.parse(trimmed);
  } catch {
    throw new Error(
      `استجابة غير متوقعة من Google Apps Script (${res.status}) — راجع كود السكربت وإعدادات النشر`
    );
  }

  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || 'رفض Google Apps Script العملية');
  }

  return data;
}

export async function testAppsScriptConnection(rawScriptUrl: string): Promise<{
  email: string | null;
}> {
  const data = await callAppsScript(rawScriptUrl, { action: 'ping' });
  const email = typeof data.email === 'string' && data.email.trim() ? data.email.trim() : null;
  return { email };
}

export function resolvePublicOrigin(request: Request): string {
  const url = new URL(request.url);
  const isLoopbackUpstream = url.hostname === '127.0.0.1' || url.hostname === 'localhost';
  const rawHost = request.headers.get('host')?.trim() || url.host;
  const host = /^[a-zA-Z0-9._:\[\]-]+$/.test(rawHost) ? rawHost : url.host;
  const forwardedProto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
  const proto =
    isLoopbackUpstream && (forwardedProto === 'https' || forwardedProto === 'http')
      ? forwardedProto
      : url.protocol.replace(/:$/, '') || 'http';
  return `${proto}://${host}`;
}

export function getGoogleRedirectUri(origin: string): string {
  return `${origin.replace(/\/+$/, '')}/api/backup/google/callback`;
}

export async function getGoogleOAuthCredentials(): Promise<{
  clientId: string;
  clientSecret: string;
}> {
  const map = await getBackupSettingsMap();
  const clientId =
    map[BACKUP_SETTING_KEYS.GDRIVE_CLIENT_ID]?.trim() ||
    process.env.GOOGLE_CLIENT_ID?.trim() ||
    '';
  const clientSecret =
    map[BACKUP_SETTING_KEYS.GDRIVE_CLIENT_SECRET]?.trim() ||
    process.env.GOOGLE_CLIENT_SECRET?.trim() ||
    '';
  return { clientId, clientSecret };
}

export async function buildGoogleAuthUrl(
  origin: string,
  state: string
): Promise<string> {
  const { clientId } = await getGoogleOAuthCredentials();
  if (!clientId) {
    throw new Error('يرجى حفظ Google OAuth Client ID أولاً قبل ربط الحساب');
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getGoogleRedirectUri(origin),
    response_type: 'code',
    scope: GOOGLE_SCOPES,
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    state,
  });

  return `${GOOGLE_AUTH_ENDPOINT}?${params.toString()}`;
}

export async function exchangeCodeForTokens(
  code: string,
  origin: string
): Promise<{ email: string }> {
  const { clientId, clientSecret } = await getGoogleOAuthCredentials();
  if (!clientId || !clientSecret) {
    throw new Error('بيانات Google OAuth (Client ID / Client Secret) غير مكتملة');
  }

  const body = new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: getGoogleRedirectUri(origin),
    grant_type: 'authorization_code',
  });

  const tokenRes = await fetch(GOOGLE_TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  const tokenData = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenData.access_token) {
    const desc = tokenData.error_description || tokenData.error || 'فشل تبادل رمز التوثيق مع Google';
    throw new Error(desc);
  }

  let email = '';
  try {
    const userRes = await fetch(GOOGLE_USERINFO_ENDPOINT, {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (userRes.ok) {
      const userData = await userRes.json();
      email = userData?.email || '';
    }
  } catch {
    // non-fatal if email scope unavailable
  }

  const existing = await getBackupSettingsMap();
  const refreshToken =
    tokenData.refresh_token || existing[BACKUP_SETTING_KEYS.GDRIVE_REFRESH_TOKEN] || '';
  const expiresInSec = Number(tokenData.expires_in) || 3500;
  const expiryMs = Date.now() + expiresInSec * 1000;

  await setBackupSettings({
    [BACKUP_SETTING_KEYS.GDRIVE_ACCESS_TOKEN]: String(tokenData.access_token),
    ...(refreshToken ? { [BACKUP_SETTING_KEYS.GDRIVE_REFRESH_TOKEN]: String(refreshToken) } : {}),
    [BACKUP_SETTING_KEYS.GDRIVE_TOKEN_EXPIRY]: String(expiryMs),
    [BACKUP_SETTING_KEYS.GDRIVE_EMAIL]: email,
    [BACKUP_SETTING_KEYS.LAST_DRIVE_ERROR]: '',
  });

  await deleteBackupSettings([BACKUP_SETTING_KEYS.GDRIVE_OAUTH_STATE]);

  return { email };
}

export async function getValidGoogleAccessToken(): Promise<string> {
  const map = await getBackupSettingsMap();
  const accessToken = map[BACKUP_SETTING_KEYS.GDRIVE_ACCESS_TOKEN]?.trim() || '';
  const refreshToken = map[BACKUP_SETTING_KEYS.GDRIVE_REFRESH_TOKEN]?.trim() || '';
  const expiryMs = Number(map[BACKUP_SETTING_KEYS.GDRIVE_TOKEN_EXPIRY] || '0');

  if (accessToken && expiryMs > Date.now() + 60_000) {
    return accessToken;
  }

  if (!refreshToken) {
    throw new Error('حساب Google غير مرتبط أو انتهت صلاحية الجلسة. يرجى إعادة ربط حساب Google.');
  }

  const { clientId, clientSecret } = await getGoogleOAuthCredentials();
  if (!clientId || !clientSecret) {
    throw new Error('بيانات Google OAuth (Client ID / Client Secret) غير موجودة');
  }

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
  });

  const refreshRes = await fetch(GOOGLE_TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  const data = await refreshRes.json().catch(() => ({}));
  if (!refreshRes.ok || !data.access_token) {
    const errText =
      data.error === 'invalid_grant'
        ? 'تم إلغاء صلاحية الربط مع Google، يرجى إعادة ربط الحساب'
        : data.error_description || data.error || 'تعذر تجديد صلاحية Google Drive';
    await setBackupSettings({ [BACKUP_SETTING_KEYS.LAST_DRIVE_ERROR]: errText });
    throw new Error(errText);
  }

  const expiresInSec = Number(data.expires_in) || 3500;
  await setBackupSettings({
    [BACKUP_SETTING_KEYS.GDRIVE_ACCESS_TOKEN]: String(data.access_token),
    [BACKUP_SETTING_KEYS.GDRIVE_TOKEN_EXPIRY]: String(Date.now() + expiresInSec * 1000),
  });

  return String(data.access_token);
}

async function ensureDriveFolderByName(
  accessToken: string,
  folderName: string,
  settingKey: string,
  settingCategory = 'backup'
): Promise<string> {
  const saved = await prisma.labSetting.findUnique({ where: { key: settingKey } });
  const savedFolderId = saved?.value?.trim();

  if (savedFolderId) {
    const checkRes = await fetch(
      `${GOOGLE_DRIVE_FILES_ENDPOINT}/${encodeURIComponent(savedFolderId)}?fields=id,trashed`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (checkRes.ok) {
      const folderMeta = await checkRes.json().catch(() => null);
      if (folderMeta?.id && !folderMeta.trashed) {
        return savedFolderId;
      }
    }
  }

  const query = `name='${folderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  const searchRes = await fetch(
    `${GOOGLE_DRIVE_FILES_ENDPOINT}?q=${encodeURIComponent(query)}&fields=files(id,name)&spaces=drive`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  if (searchRes.ok) {
    const searchData = await searchRes.json().catch(() => ({}));
    const existing = searchData?.files?.[0]?.id;
    if (existing) {
      await prisma.labSetting.upsert({
        where: { key: settingKey },
        update: { value: existing, category: settingCategory },
        create: { key: settingKey, value: existing, category: settingCategory },
      });
      return existing;
    }
  }

  const createRes = await fetch(GOOGLE_DRIVE_FILES_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });

  const created = await createRes.json().catch(() => ({}));
  if (!createRes.ok || !created.id) {
    throw new Error(created?.error?.message || `فشل إنشاء مجلد ${folderName} في Google Drive`);
  }

  await prisma.labSetting.upsert({
    where: { key: settingKey },
    update: { value: created.id, category: settingCategory },
    create: { key: settingKey, value: created.id, category: settingCategory },
  });
  return created.id;
}

async function uploadMultipartBufferToDrive({
  accessToken,
  folderId,
  filename,
  mimeType,
  buffer,
  description,
}: {
  accessToken: string;
  folderId: string;
  filename: string;
  mimeType: string;
  buffer: Buffer;
  description: string;
}): Promise<{ fileId: string; name: string; webViewLink: string | null }> {
  const boundary = `----LabWiseDrive${crypto.randomBytes(12).toString('hex')}`;
  const metadataJson = JSON.stringify({
    name: filename,
    parents: [folderId],
    description,
  });

  const preamble = Buffer.from(
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadataJson}\r\n--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`,
    'utf8'
  );
  const epilogue = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8');
  const multipartBody = Buffer.concat([preamble, buffer, epilogue]);

  const uploadRes = await fetch(
    `${GOOGLE_DRIVE_UPLOAD_ENDPOINT}?uploadType=multipart&fields=id,name,size,webViewLink,createdTime`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
        'Content-Length': String(multipartBody.length),
      },
      body: multipartBody,
    }
  );

  const uploaded = await uploadRes.json().catch(() => ({}));
  if (!uploadRes.ok || !uploaded.id) {
    throw new Error(uploaded?.error?.message || 'فشل رفع الملف إلى Google Drive');
  }

  return {
    fileId: String(uploaded.id),
    name: uploaded.name || filename,
    webViewLink: uploaded.webViewLink || `https://drive.google.com/file/d/${uploaded.id}/view`,
  };
}

export async function uploadBackupFileToGoogleDrive(filename: string): Promise<{
  fileId: string;
  name: string;
  webViewLink: string | null;
}> {
  const safePath = getSafeBackupFilePath(filename);
  if (!safePath || !fs.existsSync(safePath)) {
    throw new Error('ملف النسخة الاحتياطية المطلوب غير موجود على القرص');
  }

  try {
    const map = await getBackupSettingsMap();
    const method = getGoogleDriveConnectionMethod(map);
    const fileBuffer = fs.readFileSync(safePath);

    let uploaded: { fileId: string; name: string; webViewLink: string | null };

    if (method === 'apps_script') {
      const scriptUrl = map[BACKUP_SETTING_KEYS.GDRIVE_SCRIPT_URL]?.trim() || '';
      const res = await callAppsScript(scriptUrl, {
        action: 'upload',
        folderName: DRIVE_FOLDER_NAME,
        filename,
        mimeType: 'application/x-sqlite3',
        base64: fileBuffer.toString('base64'),
        makePublic: false,
      });
      if (!res.fileId) {
        throw new Error('لم يُرجع Google Apps Script معرّف الملف المرفوع');
      }
      uploaded = {
        fileId: String(res.fileId),
        name: res.name || filename,
        webViewLink:
          res.webViewLink || `https://drive.google.com/file/d/${res.fileId}/view`,
      };
      if (res.email && !map[BACKUP_SETTING_KEYS.GDRIVE_EMAIL]) {
        await setBackupSettings({ [BACKUP_SETTING_KEYS.GDRIVE_EMAIL]: res.email });
      }
    } else if (method === 'oauth') {
      const accessToken = await getValidGoogleAccessToken();
      const folderId = await ensureDriveFolderByName(
        accessToken,
        DRIVE_FOLDER_NAME,
        BACKUP_SETTING_KEYS.GDRIVE_FOLDER_ID,
        'backup'
      );

      uploaded = await uploadMultipartBufferToDrive({
        accessToken,
        folderId,
        filename,
        mimeType: 'application/x-sqlite3',
        buffer: fileBuffer,
        description: 'LabWise LIS SQLite Database Backup',
      });
    } else {
      throw new Error('حساب Google Drive غير مرتبط بعد. يرجى ربط الحساب من الإعدادات.');
    }

    await setBackupSettings({
      [BACKUP_SETTING_KEYS.LAST_DRIVE_AT]: new Date().toISOString(),
      [BACKUP_SETTING_KEYS.LAST_DRIVE_FILE]: uploaded.name,
      [BACKUP_SETTING_KEYS.LAST_DRIVE_FILE_ID]: uploaded.fileId,
      [BACKUP_SETTING_KEYS.LAST_DRIVE_LINK]: uploaded.webViewLink || '',
      [BACKUP_SETTING_KEYS.LAST_DRIVE_ERROR]: '',
    });

    return uploaded;
  } catch (error: any) {
    const msg = error?.message || 'تعذر الرفع إلى Google Drive';
    await setBackupSettings({ [BACKUP_SETTING_KEYS.LAST_DRIVE_ERROR]: msg });
    throw error;
  }
}

export async function getPatientReportDriveStatus(orderId: string): Promise<{
  googleConnected: boolean;
  connectionMethod: 'apps_script' | 'oauth' | 'none';
  email: string | null;
  cachedShare: {
    fileId: string;
    webViewLink: string;
    filename: string;
    uploadedAt: string;
  } | null;
}> {
  const map = await getBackupSettingsMap();
  const connectionMethod = getGoogleDriveConnectionMethod(map);
  const googleConnected = connectionMethod !== 'none';
  const email =
    map[BACKUP_SETTING_KEYS.GDRIVE_EMAIL] ||
    (connectionMethod === 'apps_script' ? 'Google Apps Script (Connected)' : null);

  let cachedShare: {
    fileId: string;
    webViewLink: string;
    filename: string;
    uploadedAt: string;
  } | null = null;

  if (orderId) {
    const row = await prisma.labSetting.findUnique({
      where: { key: `${REPORT_DRIVE_SHARE_PREFIX}${orderId}` },
    });
    if (row?.value) {
      try {
        const parsed = JSON.parse(row.value);
        if (parsed?.fileId && parsed?.webViewLink) {
          cachedShare = parsed;
        }
      } catch {
        cachedShare = null;
      }
    }
  }

  return { googleConnected, connectionMethod, email, cachedShare };
}

export async function uploadPatientReportPdfToGoogleDrive({
  orderId,
  orderNumber,
  filename,
  pdfBuffer,
}: {
  orderId: string;
  orderNumber: string;
  filename: string;
  pdfBuffer: Buffer;
}): Promise<{
  fileId: string;
  filename: string;
  webViewLink: string;
  uploadedAt: string;
  permissionWarning?: string | null;
}> {
  const map = await getBackupSettingsMap();
  const method = getGoogleDriveConnectionMethod(map);

  let uploaded: { fileId: string; name: string; webViewLink: string | null };
  let permissionWarning: string | null = null;

  if (method === 'apps_script') {
    const scriptUrl = map[BACKUP_SETTING_KEYS.GDRIVE_SCRIPT_URL]?.trim() || '';
    const res = await callAppsScript(scriptUrl, {
      action: 'upload',
      folderName: REPORT_DRIVE_FOLDER_NAME,
      filename,
      mimeType: 'application/pdf',
      base64: pdfBuffer.toString('base64'),
      makePublic: true,
    });
    if (!res.fileId) {
      throw new Error('لم يُرجع Google Apps Script معرّف ملف التقرير');
    }
    uploaded = {
      fileId: String(res.fileId),
      name: res.name || filename,
      webViewLink:
        res.webViewLink ||
        `https://drive.google.com/file/d/${res.fileId}/view?usp=sharing`,
    };
    permissionWarning = res.permissionWarning || null;
  } else if (method === 'oauth') {
    const accessToken = await getValidGoogleAccessToken();
    const folderId = await ensureDriveFolderByName(
      accessToken,
      REPORT_DRIVE_FOLDER_NAME,
      REPORT_DRIVE_FOLDER_KEY,
      'report_share'
    );

    uploaded = await uploadMultipartBufferToDrive({
      accessToken,
      folderId,
      filename,
      mimeType: 'application/pdf',
      buffer: pdfBuffer,
      description: `LabWise Patient Lab Report PDF (${orderNumber})`,
    });

    // Grant read-only access to anyone with this link so patients can view their report from WhatsApp
    try {
      const permRes = await fetch(
        `${GOOGLE_DRIVE_FILES_ENDPOINT}/${encodeURIComponent(uploaded.fileId)}/permissions`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ role: 'reader', type: 'anyone' }),
        }
      );
      if (!permRes.ok) {
        permissionWarning =
          'تم الرفع لكن تعذر فتح المشاركة العامة للرابط تلقائياً — تأكد من إعدادات مشاركة Google Drive.';
      }
    } catch {
      permissionWarning = 'تم الرفع لكن تعذر ضبط صلاحية الرابط للمريض.';
    }
  } else {
    throw new Error('حساب Google Drive غير مرتبط بعد. يرجى ربط الحساب من الإعدادات.');
  }

  // Also mirror report PDF if a local Drive sync folder is configured
  await saveBufferToLocalMirror('LabWise Patient Reports', filename, pdfBuffer);

  const webViewLink =
    uploaded.webViewLink || `https://drive.google.com/file/d/${uploaded.fileId}/view?usp=sharing`;
  const uploadedAt = new Date().toISOString();

  await prisma.labSetting.upsert({
    where: { key: `${REPORT_DRIVE_SHARE_PREFIX}${orderId}` },
    update: {
      value: JSON.stringify({
        fileId: uploaded.fileId,
        webViewLink,
        filename: uploaded.name,
        uploadedAt,
      }),
      category: 'report_share',
    },
    create: {
      key: `${REPORT_DRIVE_SHARE_PREFIX}${orderId}`,
      value: JSON.stringify({
        fileId: uploaded.fileId,
        webViewLink,
        filename: uploaded.name,
        uploadedAt,
      }),
      category: 'report_share',
    },
  });

  return {
    fileId: uploaded.fileId,
    filename: uploaded.name,
    webViewLink,
    uploadedAt,
    permissionWarning,
  };
}

export async function revokePatientReportDriveShare(orderId: string): Promise<{
  ok: boolean;
  revokedOnDrive: boolean;
  warning?: string;
}> {
  if (!orderId) {
    throw new Error('orderId is required');
  }
  const key = `${REPORT_DRIVE_SHARE_PREFIX}${orderId}`;
  const row = await prisma.labSetting.findUnique({ where: { key } });
  let revokedOnDrive = false;
  let warning: string | undefined;

  if (row?.value) {
    try {
      const parsed = JSON.parse(row.value) as { fileId?: string };
      const map = await getBackupSettingsMap();
      const method = getGoogleDriveConnectionMethod(map);
      if (parsed?.fileId && method === 'oauth') {
        const accessToken = await getValidGoogleAccessToken();
        const delRes = await fetch(
          `${GOOGLE_DRIVE_FILES_ENDPOINT}/${encodeURIComponent(parsed.fileId)}/permissions/anyoneWithLink`,
          {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${accessToken}` },
          }
        );
        revokedOnDrive = delRes.ok || delRes.status === 404;
        if (!revokedOnDrive) {
          warning = 'تم مسح الرابط من النظام لكن تعذر إلغاء المشاركة تلقائياً من Google Drive.';
        }
      } else if (method === 'apps_script') {
        warning = 'تم مسح الرابط المحفوظ محلياً؛ يرجى مراجعة صلاحيات الملف من Google Drive مباشرة عند استخدام Apps Script.';
      }
    } catch {
      warning = 'تم مسح الرابط المحفوظ محلياً لكن تعذر الاتصال بـ Google Drive لإلغاء الصلاحية.';
    }
  }

  await prisma.labSetting.deleteMany({ where: { key } });
  return { ok: true, revokedOnDrive, ...(warning ? { warning } : {}) };
}

export async function disconnectGoogleAccount(): Promise<void> {
  const map = await getBackupSettingsMap();
  const tokenToRevoke =
    map[BACKUP_SETTING_KEYS.GDRIVE_REFRESH_TOKEN]?.trim() ||
    map[BACKUP_SETTING_KEYS.GDRIVE_ACCESS_TOKEN]?.trim();

  if (tokenToRevoke) {
    try {
      await fetch(`${GOOGLE_REVOKE_ENDPOINT}?token=${encodeURIComponent(tokenToRevoke)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
    } catch {
      // Proceed with local unlink even if offline
    }
  }

  await deleteBackupSettings([
    BACKUP_SETTING_KEYS.GDRIVE_ACCESS_TOKEN,
    BACKUP_SETTING_KEYS.GDRIVE_REFRESH_TOKEN,
    BACKUP_SETTING_KEYS.GDRIVE_TOKEN_EXPIRY,
    BACKUP_SETTING_KEYS.GDRIVE_EMAIL,
    BACKUP_SETTING_KEYS.GDRIVE_FOLDER_ID,
    BACKUP_SETTING_KEYS.GDRIVE_OAUTH_STATE,
    BACKUP_SETTING_KEYS.GDRIVE_SCRIPT_URL,
    BACKUP_SETTING_KEYS.GDRIVE_MODE,
    BACKUP_SETTING_KEYS.LAST_DRIVE_ERROR,
  ]);
}
