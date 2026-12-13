import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuthenticatedSession } from '@/lib/auth';
import { renderOrderReportPdfBuffer } from '@/lib/autoReportDrive';
import { buildSafeReportPdfFilename } from '@/lib/reportFilename';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: { orderId: string } }
) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const order = await prisma.order.findUnique({
      where: { id: params.orderId },
      select: {
        id: true,
        orderNumber: true,
        patient: { select: { name: true } },
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'الطلب غير موجود' }, { status: 404 });
    }

    const urlPort = new URL(request.url).port;
    const httpsProxyPort = process.env.HTTPS_PORT || '3443';
    const targetPort =
      urlPort && urlPort !== httpsProxyPort ? urlPort : process.env.PORT || '3000';

    const pdfBuffer = await renderOrderReportPdfBuffer(order.id, targetPort);
    const filename = buildSafeReportPdfFilename(
      order.orderNumber,
      order.patient?.name || 'Patient'
    );

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error: any) {
    console.error('GET /api/reports/[orderId]/pdf error:', error);
    return NextResponse.json(
      { error: error?.message || 'تعذر توليد ملف PDF من الخادم' },
      { status: 500 }
    );
  }
}
