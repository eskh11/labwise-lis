import { NextResponse } from 'next/server';
import { requireAuthenticatedSession, requireRoleSession } from '@/lib/auth';
import {
  autoUploadOrderReportToDrive,
  getReportDriveLastError,
  isReportDriveUploadInFlight,
} from '@/lib/autoReportDrive';
import {
  getPatientReportDriveStatus,
  revokePatientReportDriveShare,
  uploadPatientReportPdfToGoogleDrive,
} from '@/lib/googleDriveBackup';
import {
  buildSafeReportPdfFilename,
  sanitizeUploadedPdfFilename,
} from '@/lib/reportFilename';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const MAX_REPORT_PDF_BYTES = 25 * 1024 * 1024; // 25 MB

export async function GET(
  _request: Request,
  { params }: { params: { orderId: string } }
) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const [status, lastError] = await Promise.all([
      getPatientReportDriveStatus(params.orderId),
      getReportDriveLastError(params.orderId),
    ]);
    return NextResponse.json({
      ...status,
      inProgress: isReportDriveUploadInFlight(params.orderId),
      lastError,
    });
  } catch (error) {
    console.error('GET /api/reports/[orderId]/share-drive error:', error);
    return NextResponse.json(
      { error: 'تعذر التحقق من حالة Google Drive' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  { params }: { params: { orderId: string } }
) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const order = await prisma.order.findUnique({
      where: { id: params.orderId },
      select: { id: true, orderNumber: true, patient: { select: { name: true } } },
    });
    if (!order) {
      return NextResponse.json({ error: 'الطلب غير موجود' }, { status: 404 });
    }

    const driveStatus = await getPatientReportDriveStatus(order.id);
    if (!driveStatus.googleConnected) {
      return NextResponse.json(
        {
          error:
            'حساب Google Drive غير مرتبط بعد. يرجى ربط الحساب من الإعدادات ← النسخ الاحتياطي وGoogle Drive أولاً.',
          needsGoogleAuth: true,
        },
        { status: 400 }
      );
    }

    const contentType = request.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const targetPort = process.env.PORT || '3000';
      const autoResult = await autoUploadOrderReportToDrive(order.id, targetPort);
      if (!autoResult.ok) {
        return NextResponse.json(
          { error: 'تعذر التوليد والرفع التلقائي للتقرير' },
          { status: 500 }
        );
      }
      return NextResponse.json({
        ok: true,
        fileId: autoResult.fileId,
        filename: autoResult.filename,
        webViewLink: autoResult.webViewLink,
        uploadedAt: new Date().toISOString(),
      });
    }

    const formData = await request.formData();
    const uploadedFile = formData.get('file');
    if (!(uploadedFile instanceof Blob)) {
      return NextResponse.json(
        { error: 'ملف التقرير PDF مفقود في الطلب' },
        { status: 400 }
      );
    }

    if (uploadedFile.size <= 0 || uploadedFile.size > MAX_REPORT_PDF_BYTES) {
      return NextResponse.json(
        { error: 'حجم ملف التقرير غير صالح للرفع' },
        { status: 400 }
      );
    }

    const arrayBuffer = await uploadedFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    if (buffer.length < 4 || buffer.subarray(0, 4).toString('ascii') !== '%PDF') {
      return NextResponse.json(
        { error: 'الملف المرفوع ليس ملف PDF صالحاً' },
        { status: 400 }
      );
    }

    const fallbackFilename = buildSafeReportPdfFilename(
      order.orderNumber,
      order.patient?.name || 'Patient'
    );
    const rawName =
      uploadedFile instanceof File && uploadedFile.name
        ? uploadedFile.name
        : fallbackFilename;
    const safeFilename = sanitizeUploadedPdfFilename(rawName, fallbackFilename);

    const result = await uploadPatientReportPdfToGoogleDrive({
      orderId: order.id,
      orderNumber: order.orderNumber,
      filename: safeFilename,
      pdfBuffer: buffer,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error('POST /api/reports/[orderId]/share-drive error:', error);
    return NextResponse.json(
      { error: 'تعذر رفع ملف التقرير إلى Google Drive' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: { orderId: string } }
) {
  const auth = await requireRoleSession(['doctor', 'technician']);
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const res = await revokePatientReportDriveShare(params.orderId);
    return NextResponse.json(res);
  } catch (error) {
    console.error('DELETE /api/reports/[orderId]/share-drive error:', error);
    return NextResponse.json(
      { error: 'تعذر إلغاء مشاركة رابط التقرير' },
      { status: 500 }
    );
  }
}
