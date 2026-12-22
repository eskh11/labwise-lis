'use strict';

const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const PRODUCT_ID = 'labwise';
const LICENSE_FORMAT = 'labwise-license-v1';
const DEFAULT_ROOT_DIR = path.resolve(__dirname, '..');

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

let cachedMachineId = null;
let cachedDocState = null;

function normalizeHwValue(value) {
  const cleaned = String(value || '').trim().replace(/\s+/g, ' ');
  if (!cleaned) return '';
  if (HARDWARE_PLACEHOLDERS.has(cleaned.toLowerCase())) return '';
  if (/^[0f\-:\s]+$/i.test(cleaned)) return '';
  return cleaned.toUpperCase();
}

function readWindowsHardwareRaw() {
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
  return JSON.parse(raw);
}

function getMachineId() {
  if (cachedMachineId) return cachedMachineId;

  const parts = [];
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

  cachedMachineId = `LW-${hashHex.match(/.{1,4}/g).join('-')}`;
  return cachedMachineId;
}

function getLicenseFilePath(rootDir = DEFAULT_ROOT_DIR) {
  const overridePath = (process.env.LABWISE_LICENSE_PATH || '').trim();
  if (overridePath) {
    return path.resolve(overridePath);
  }
  return path.join(rootDir, 'license.lic');
}

function verifyLicenseFileContents(licensePath) {
  const stat = fs.statSync(licensePath);
  const cacheKey = `${licensePath}|${stat.mtimeMs}|${stat.size}`;
  if (cachedDocState && cachedDocState.cacheKey === cacheKey) {
    return cachedDocState;
  }

  const rawText = fs.readFileSync(licensePath, 'utf8').replace(/^\uFEFF/, '');
  let doc;
  try {
    doc = JSON.parse(rawText);
  } catch {
    const res = { cacheKey, ok: false, reason: 'corrupt', message: 'ملف الترخيص تالف أو غير صالح (Corrupted license JSON)' };
    cachedDocState = res;
    return res;
  }

  if (
    !doc ||
    doc.format !== LICENSE_FORMAT ||
    typeof doc.payload !== 'string' ||
    typeof doc.signature !== 'string'
  ) {
    const res = { cacheKey, ok: false, reason: 'corrupt', message: 'تنسيق ملف الترخيص غير صالح (Invalid license format)' };
    cachedDocState = res;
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
    const res = {
      cacheKey,
      ok: false,
      reason: 'invalid_signature',
      message: 'التوقيع الرقمي لملف الترخيص غير صالح أو تم التلاعب به (Invalid Ed25519 signature)',
    };
    cachedDocState = res;
    return res;
  }

  let payload;
  try {
    payload = JSON.parse(doc.payload);
  } catch {
    const res = { cacheKey, ok: false, reason: 'corrupt', message: 'بيانات الترخيص الداخلية تالفة (Invalid license payload)' };
    cachedDocState = res;
    return res;
  }

  if (!payload || payload.v !== 1 || payload.product !== PRODUCT_ID || typeof payload.machineId !== 'string') {
    const res = {
      cacheKey,
      ok: false,
      reason: 'invalid_payload',
      message: 'بيانات الترخيص لا تخص هذا النظام (Invalid license metadata)',
    };
    cachedDocState = res;
    return res;
  }

  const res = { cacheKey, ok: true, payload };
  cachedDocState = res;
  return res;
}

function verifyLicense(options = {}) {
  const machineId = getMachineId();
  const licensePath = getLicenseFilePath(options.rootDir || DEFAULT_ROOT_DIR);

  if (!fs.existsSync(licensePath)) {
    return {
      valid: false,
      reason: 'missing',
      message: 'ملف الترخيص (license.lic) غير موجود — هذا الجهاز غير مفعّل',
      machineId,
      licensePath,
    };
  }

  let docState;
  try {
    docState = verifyLicenseFileContents(licensePath);
  } catch {
    return {
      valid: false,
      reason: 'corrupt',
      message: 'تعذر قراءة ملف الترخيص (license.lic)',
      machineId,
      licensePath,
    };
  }

  if (!docState.ok) {
    return {
      valid: false,
      reason: docState.reason,
      message: docState.message,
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

function formatLicenseErrorBox(result) {
  return [
    '=========================================================================',
    '  [LICENSE LOCKED] LabWise LIS is NOT licensed for this computer!',
    '  هذا النظام محمي ومربوط ببصمة الجهاز المصرّح له فقط.',
    '-------------------------------------------------------------------------',
    `  Reason       : ${result.reason}`,
    `  Details      : ${result.message}`,
    `  Machine ID   : ${result.machineId}`,
    `  Expected File: ${result.licensePath}`,
    '-------------------------------------------------------------------------',
    '  Send the Machine ID above to the system owner to receive a signed',
    '  license.lic file, then place it at the Expected File path above.',
    '=========================================================================',
  ].join('\n');
}

module.exports = {
  PRODUCT_ID,
  LICENSE_FORMAT,
  PUBLIC_KEY_PEM,
  getMachineId,
  getLicenseFilePath,
  verifyLicense,
  formatLicenseErrorBox,
};
