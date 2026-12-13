import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireRoleSession } from '@/lib/auth';
import { type AnalyzerProtocol } from '@/lib/analyzerParsers';
import { ingestRawAnalyzerText } from '@/lib/analyzerProcessor';

export async function POST(
  request: Request,
  { params }: { params: { logId: string } }
) {
  const auth = await requireRoleSession(['doctor', 'technician']);
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const { orderId } = await request.json();
    if (!orderId) {
      return NextResponse.json({ error: 'orderId is required' }, { status: 400 });
    }

    const log = await prisma.analyzerLog.findUnique({
      where: { id: params.logId },
    });
    if (!log) {
      return NextResponse.json({ error: 'Analyzer log entry not found' }, { status: 404 });
    }

    const res = await ingestRawAnalyzerText({
      deviceId: log.deviceId,
      analyzerName: log.analyzerName,
      preferredProtocol: (log.protocol || 'auto') as AnalyzerProtocol,
      rawPayload: log.rawData,
      targetOrderId: orderId,
      autoSave: true,
    });

    if (res.success && res.logId !== log.id) {
      // Remove superseded unmatched entry so logs stay clean
      await prisma.analyzerLog.delete({ where: { id: log.id } }).catch(() => {});
    }

    return NextResponse.json(res);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
