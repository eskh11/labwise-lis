import { NextResponse } from 'next/server';
import { requireAuthenticatedSession } from '@/lib/auth';
import {
  autoUploadOrderReportToDrive,
  getReportDriveLastError,
  isReportDriveUploadInFlight,
} from '@/lib/autoReportDrive';
import {
  getPatientReportDriveStatus,
  uploadPatientReportPdfToGoogleDrive,
} from '@/lib/googleDriveBackup';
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
  } catch (error: any) {
    console.error('GET /api/reports/[orderId]/share-drive error:', error);
    return NextResponse.json(
      { error: error?.message || 'تعذر التحقق من حالة Google Drive' },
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
      select: { id: true, orderNumber: true },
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
      const urlPort = new URL(request.url).port;
      const httpsProxyPort = process.env.HTTPS_PORT || '3443';
      const targetPort =
        urlPort && urlPort !== httpsProxyPort ? urlPort : process.env.PORT || '3000';
      const autoResult = await autoUploadOrderReportToDrive(order.id, targetPort);
      if (!autoResult.ok) {
        return NextResponse.json(
          { error: autoResult.error || 'تعذر التوليد والرفع التلقائي' },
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
    const rawName =
      uploadedFile instanceof File && uploadedFile.name
        ? uploadedFile.name
        : `El-Obour-Lab-${order.orderNumber}.pdf`;
    const safeFilename = rawName.endsWith('.pdf') ? rawName : `${rawName}.pdf`;

    const result = await uploadPatientReportPdfToGoogleDrive({
      orderId: order.id,
      orderNumber: order.orderNumber,
      filename: safeFilename,
      pdfBuffer: buffer,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error: any) {
    console.error('POST /api/reports/[orderId]/share-drive error:', error);
    return NextResponse.json(
      { error: error?.message || 'تعذر رفع ملف التقرير إلى Google Drive' },
      { status: 500 }
    );
  }
}
