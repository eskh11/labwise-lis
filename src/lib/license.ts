import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';

export const PRODUCT_ID = 'labwise';
export const LICENSE_FORMAT = 'labwise-license-v1';

const PUBLIC_KEY_PEM = [
  '-----BEGIN PUBLIC KEY-----',
  'MCowBQYDK2VwAyEARGvl2LrQmxnblr1kvINLxz2jc4NmB0twq+0DLT7xss8=',
  '-----END PUBLIC KEY-----',
].join('\n');

const HARDWARE_PLACEHOLDERS = new Set([
  '',
  '0',
  'none',
  'null',
  'n/a',
  'na',
  'unknown',
  'not applicable',
  'not specified',
  'default string',
  'to be filled by o.e.m.',
  'to be filled by oem',
  'system serial number',
  'base board serial number',
  'chassis serial number',
  'asset tag',
  '123456789',
  '0123456789',
  '00000000-0000-0000-0000-000000000000',
  'ffffffff-ffff-ffff-ffff-ffffffffffff',
]);

export type LicenseFailureReason =
  | 'missing'
  | 'corrupt'
  | 'invalid_signature'
  | 'invalid_payload'
  | 'machine_mismatch'
  | 'expired';

export interface LicenseStatus {
  valid: boolean;
  reason: 'ok' | LicenseFailureReason;
  message: string;
  machineId: string;
  licensePath: string;
  lab?: string | null;
  issuedAt?: string | null;
  expiresAt?: string | null;
}

interface LicensePayload {
  v: number;
  product: string;
  machineId: string;
  lab?: string;
  issuedAt?: string;
  expiresAt?: string | null;
}

interface CachedDocState {
  cacheKey: string;
  ok: boolean;
  reason?: LicenseFailureReason;
  message?: string;
  payload?: LicensePayload;
}

const globalForLicense = globalThis as unknown as {
  __labwiseMachineId?: string;
  __labwiseLicenseDoc?: CachedDocState;
};

function normalizeHwValue(value: unknown): string {
  const cleaned = String(value || '').trim().replace(/\s+/g, ' ');
  if (!cleaned) return '';
  if (HARDWARE_PLACEHOLDERS.has(cleaned.toLowerCase())) return '';
  if (/^[0f\-:\s]+$/i.test(cleaned)) return '';
  return cleaned.toUpperCase();
}

function readWindowsHardwareRaw(): Record<string, string> {
  const psScript = [
    "$ErrorActionPreference='SilentlyContinue'",
    "$uuid=''; $bb=''; $bios=''; $cpu=''; $mguid=''",
    'try { $uuid = (Get-CimInstance -ClassName Win32_ComputerSystemProduct | Select-Object -First 1 -ExpandProperty UUID) } catch {}',
    'try { $bb = (Get-CimInstance -ClassName Win32_BaseBoard | Select-Object -First 1 -ExpandProperty SerialNumber) } catch {}',
    'try { $bios = (Get-CimInstance -ClassName Win32_BIOS | Select-Object -First 1 -ExpandProperty SerialNumber) } catch {}',
    'try { $cpu = (Get-CimInstance -ClassName Win32_Processor | Select-Object -First 1 -ExpandProperty ProcessorId) } catch {}',
    "try { $mguid = (Get-ItemProperty -Path 'HKLM:\\SOFTWARE\\Microsoft\\Cryptography' -Name MachineGuid).MachineGuid } catch {}",
    '@{ uuid=[string]$uuid; bb=[string]$bb; bios=[string]$bios; cpu=[string]$cpu; mguid=[string]$mguid } | ConvertTo-Json -Compress',
  ].join('; ');

  const stdout = execFileSync(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', psScript],
    { encoding: 'utf8', windowsHide: true, timeout: 15000 }
  );

  const raw = stdout.trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, string>;
}

export function getMachineId(): string {
  if (globalForLicense.__labwiseMachineId) {
    return globalForLicense.__labwiseMachineId;
  }

  const parts: string[] = [];
  if (process.platform === 'win32') {
    try {
      const hw = readWindowsHardwareRaw();
      const uuid = normalizeHwValue(hw.uuid);
      const bb = normalizeHwValue(hw.bb);
      const bios = normalizeHwValue(hw.bios);
      const cpu = normalizeHwValue(hw.cpu);
      const mguid = normalizeHwValue(hw.mguid);

      if (uuid) parts.push(`uuid:${uuid}`);
      if (bb) parts.push(`bb:${bb}`);
      if (bios) parts.push(`bios:${bios}`);
      if (cpu) parts.push(`cpu:${cpu}`);
      const hasBoardIdentity = Boolean(uuid || bb || bios);
      if (!hasBoardIdentity && mguid) {
        parts.push(`mguid:${mguid}`);
      }
    } catch {
      // Fallback handled below
    }
  }

  if (parts.length === 0) {
    parts.push(`host:${os.hostname().toUpperCase()}|${process.platform}|${process.arch}`);
  }

  const hashHex = crypto
    .createHash('sha256')
    .update(`LabWise-HW-v1|${parts.join('|')}`, 'utf8')
    .digest('hex')
    .toUpperCase()
    .slice(0, 24);

  const formatted = `LW-${(hashHex.match(/.{1,4}/g) || []).join('-')}`;
  globalForLicense.__labwiseMachineId = formatted;
  return formatted;
}

export function getLicenseFilePath(): string {
  const overridePath = (process.env.LABWISE_LICENSE_PATH || '').trim();
  if (overridePath) {
    return path.resolve(overridePath);
  }
  return path.join(process.cwd(), 'license.lic');
}

function readAndVerifyDocument(licensePath: string): CachedDocState {
  const stat = fs.statSync(licensePath);
  const cacheKey = `${licensePath}|${stat.mtimeMs}|${stat.size}`;
  if (globalForLicense.__labwiseLicenseDoc?.cacheKey === cacheKey) {
    return globalForLicense.__labwiseLicenseDoc;
  }

  const rawText = fs.readFileSync(licensePath, 'utf8').replace(/^\uFEFF/, '');
  let doc: { format?: unknown; payload?: unknown; signature?: unknown };
  try {
    doc = JSON.parse(rawText);
  } catch {
    const res: CachedDocState = {
      cacheKey,
      ok: false,
      reason: 'corrupt',
      message: 'ملف الترخيص تالف أو غير صالح (Corrupted license JSON)',
    };
    globalForLicense.__labwiseLicenseDoc = res;
    return res;
  }

  if (
    !doc ||
    doc.format !== LICENSE_FORMAT ||
    typeof doc.payload !== 'string' ||
    typeof doc.signature !== 'string'
  ) {
    const res: CachedDocState = {
      cacheKey,
      ok: false,
      reason: 'corrupt',
      message: 'تنسيق ملف الترخيص غير صالح (Invalid license format)',
    };
    globalForLicense.__labwiseLicenseDoc = res;
    return res;
  }

  let signatureValid = false;
  try {
    signatureValid = crypto.verify(
      null,
      Buffer.from(doc.payload, 'utf8'),
      PUBLIC_KEY_PEM,
      Buffer.from(doc.signature, 'base64')
    );
  } catch {
    signatureValid = false;
  }

  if (!signatureValid) {
    const res: CachedDocState = {
      cacheKey,
      ok: false,
      reason: 'invalid_signature',
      message: 'التوقيع الرقمي لملف الترخيص غير صالح أو تم التلاعب به (Invalid Ed25519 signature)',
    };
    globalForLicense.__labwiseLicenseDoc = res;
    return res;
  }

  let payload: LicensePayload;
  try {
    payload = JSON.parse(doc.payload) as LicensePayload;
  } catch {
    const res: CachedDocState = {
      cacheKey,
      ok: false,
      reason: 'corrupt',
      message: 'بيانات الترخيص الداخلية تالفة (Invalid license payload)',
    };
    globalForLicense.__labwiseLicenseDoc = res;
    return res;
  }

  if (
    !payload ||
    payload.v !== 1 ||
    payload.product !== PRODUCT_ID ||
    typeof payload.machineId !== 'string'
  ) {
    const res: CachedDocState = {
      cacheKey,
      ok: false,
      reason: 'invalid_payload',
      message: 'بيانات الترخيص لا تخص هذا النظام (Invalid license metadata)',
    };
    globalForLicense.__labwiseLicenseDoc = res;
    return res;
  }

  const res: CachedDocState = { cacheKey, ok: true, payload };
  globalForLicense.__labwiseLicenseDoc = res;
  return res;
}

export function verifyLicense(): LicenseStatus {
  const machineId = getMachineId();
  const licensePath = getLicenseFilePath();

  if (!fs.existsSync(licensePath)) {
    return {
      valid: false,
      reason: 'missing',
      message: 'ملف الترخيص (license.lic) غير موجود — هذا الجهاز غير مفعّل',
      machineId,
      licensePath,
    };
  }

  let docState: CachedDocState;
  try {
    docState = readAndVerifyDocument(licensePath);
  } catch {
    return {
      valid: false,
      reason: 'corrupt',
      message: 'تعذر قراءة ملف الترخيص (license.lic)',
      machineId,
      licensePath,
    };
  }

  if (!docState.ok || !docState.payload) {
    return {
      valid: false,
      reason: docState.reason || 'corrupt',
      message: docState.message || 'ملف الترخيص غير صالح',
      machineId,
      licensePath,
    };
  }

  const { payload } = docState;
  const licensedMachineId = String(payload.machineId).trim().toUpperCase();
  if (licensedMachineId !== machineId) {
    return {
      valid: false,
      reason: 'machine_mismatch',
      message: 'الترخيص غير مطابق لبصمة هذا الجهاز — تم منع التشغيل (Machine ID mismatch)',
      machineId,
      licensePath,
      lab: typeof payload.lab === 'string' ? payload.lab : null,
    };
  }

  if (payload.expiresAt !== null && payload.expiresAt !== undefined && payload.expiresAt !== '') {
    const expiresMs = Date.parse(String(payload.expiresAt));
    if (Number.isNaN(expiresMs)) {
      return {
        valid: false,
        reason: 'invalid_payload',
        message: 'تاريخ انتهاء الترخيص غير صالح',
        machineId,
        licensePath,
      };
    }
    if (Date.now() > expiresMs) {
      return {
        valid: false,
        reason: 'expired',
        message: 'انتهت صلاحية الترخيص — يرجى التواصل مع المطور للتجديد',
        machineId,
        licensePath,
        lab: typeof payload.lab === 'string' ? payload.lab : null,
        expiresAt: String(payload.expiresAt),
      };
    }
  }

  return {
    valid: true,
    reason: 'ok',
    message: 'الترخيص صالح ومربوط بهذا الجهاز',
    machineId,
    licensePath,
    lab: typeof payload.lab === 'string' ? payload.lab : null,
    issuedAt: typeof payload.issuedAt === 'string' ? payload.issuedAt : null,
    expiresAt: payload.expiresAt ? String(payload.expiresAt) : null,
  };
}
