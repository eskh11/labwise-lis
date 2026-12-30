import { execFile } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { promisify } from 'util';
import prisma from '@/lib/prisma';
import {
  BACKUP_SETTING_KEYS,
  getBackupSettingsMap,
  saveBufferToLocalMirror,
} from '@/lib/backupService';
import { buildSafeReportPdfFilename } from '@/lib/reportFilename';
import { createInternalPdfTokenEdge } from '@/lib/authEdge';
import {
  getPatientReportDriveStatus,
  uploadPatientReportPdfToGoogleDrive,
} from '@/lib/googleDriveBackup';

const execFileAsync = promisify(execFile);

const REPORT_SHARE_ERROR_PREFIX = 'report_drive_error_';

const globalForAutoReport = globalThis as unknown as {
  __labwiseReportDriveLocks?: Map<string, Promise<any>>;
};

function getLocksMap(): Map<string, Promise<any>> {
  if (!globalForAutoReport.__labwiseReportDriveLocks) {
    globalForAutoReport.__labwiseReportDriveLocks = new Map();
  }
  return globalForAutoReport.__labwiseReportDriveLocks;
}

export function isReportDriveUploadInFlight(orderId: string): boolean {
  return getLocksMap().has(orderId);
}

export async function getReportDriveLastError(orderId: string): Promise<string | null> {
  if (!orderId) return null;
  const row = await prisma.labSetting.findUnique({
    where: { key: `${REPORT_SHARE_ERROR_PREFIX}${orderId}` },
  });
  return row?.value?.trim() || null;
}

async function setReportDriveLastError(orderId: string, msg: string): Promise<void> {
  await prisma.labSetting.upsert({
    where: { key: `${REPORT_SHARE_ERROR_PREFIX}${orderId}` },
    update: { value: msg, category: 'report_share' },
    create: {
      key: `${REPORT_SHARE_ERROR_PREFIX}${orderId}`,
      value: msg,
      category: 'report_share',
    },
  });
}

export function findHeadlessBrowserExecutable(): string | null {
  const candidates = [
    process.env.LABWISE_CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean) as string[];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

export async function renderOrderReportPdfBuffer(
  orderId: string,
  port = process.env.PORT || '3000'
): Promise<Buffer> {
  const browserBin = findHeadlessBrowserExecutable();
  if (!browserBin) {
    throw new Error('لم يتم العثور على متصفح Chrome أو Edge لتوليد ملف PDF تلقائياً');
  }

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'labwise-report-pdf-'));
  const userDataDir = path.join(tmpRoot, 'profile');
  const outPdfPath = path.join(tmpRoot, 'report.pdf');
  const pdfToken = await createInternalPdfTokenEdge(orderId);
  const reportUrl = `http://127.0.0.1:${port}/reports/${encodeURIComponent(orderId)}?__pdf_token=${encodeURIComponent(pdfToken)}`;

  try {
    const browserArgs = [
      '--headless=new',
      '--disable-gpu',
      ...(process.platform === 'linux' && typeof process.getuid === 'function' && process.getuid() === 0
        ? ['--no-sandbox']
        : []),
      `--user-data-dir=${userDataDir}`,
      '--virtual-time-budget=6000',
      '--no-pdf-header-footer',
      `--print-to-pdf=${outPdfPath}`,
      reportUrl,
    ];
    await execFileAsync(browserBin, browserArgs, { timeout: 30000 });

    if (!fs.existsSync(outPdfPath)) {
      throw new Error('تعذر توليد ملف PDF من صفحة التقرير');
    }
    const buf = fs.readFileSync(outPdfPath);
    if (buf.length < 100 || buf.subarray(0, 4).toString('ascii') !== '%PDF') {
      throw new Error('ملف PDF الناتج غير صالح');
    }
    return buf;
  } finally {
    try {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    } catch {
      // ignore temp cleanup errors
    }
  }
}

export async function autoUploadOrderReportToDrive(
  orderId: string,
  port = process.env.PORT || '3000'
): Promise<{
  ok: boolean;
  skipped?: boolean;
  webViewLink?: string;
  fileId?: string;
  filename?: string;
  error?: string;
}> {
  const locks = getLocksMap();
  const existingTask = locks.get(orderId);
  if (existingTask) {
    return existingTask;
  }

  const task = (async () => {
    try {
      const [status, backupMap] = await Promise.all([
        getPatientReportDriveStatus(orderId),
        getBackupSettingsMap(),
      ]);
      const mirrorDir = backupMap[BACKUP_SETTING_KEYS.LOCAL_MIRROR_DIR]?.trim() || '';
      const hasMirror = Boolean(mirrorDir && path.isAbsolute(mirrorDir));

      if (!status.googleConnected && !hasMirror) {
        return { ok: false, skipped: true, error: 'Google Drive not connected' };
      }

      const order = await prisma.order.findUnique({
        where: { id: orderId },
        select: {
          id: true,
          orderNumber: true,
          patient: { select: { name: true } },
        },
      });
      if (!order) {
        throw new Error('الطلب غير موجود');
      }

      const pdfBuffer = await renderOrderReportPdfBuffer(orderId, port);
      const filename = buildSafeReportPdfFilename(
        order.orderNumber,
        order.patient?.name || 'Patient'
      );

      if (hasMirror) {
        await saveBufferToLocalMirror('LabWise Patient Reports', filename, pdfBuffer);
      }

      if (!status.googleConnected) {
        return { ok: true, skipped: true, filename };
      }

      const uploaded = await uploadPatientReportPdfToGoogleDrive({
        orderId: order.id,
        orderNumber: order.orderNumber,
        filename,
        pdfBuffer,
      });

      await setReportDriveLastError(orderId, '');
      return {
        ok: true,
        webViewLink: uploaded.webViewLink,
        fileId: uploaded.fileId,
        filename: uploaded.filename,
      };
    } catch (err: any) {
      const msg = err?.message || 'تعذر الرفع التلقائي للتقرير على Google Drive';
      await setReportDriveLastError(orderId, msg).catch(() => {});
      return { ok: false, error: msg };
    } finally {
      locks.delete(orderId);
    }
  })();

  locks.set(orderId, task);
  return task;
}

export function triggerBackgroundAutoUploadReport(
  orderId: string,
  port = process.env.PORT || '3000'
): void {
  void autoUploadOrderReportToDrive(orderId, port);
}
