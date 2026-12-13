import { NextResponse } from 'next/server';
import { requireAuthenticatedSession } from '@/lib/auth';
import { setOrdersPrintStatus } from '@/lib/reportPrintStatus';

export async function POST(request: Request) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const body = await request.json().catch(() => ({}));
    const orderIds: string[] = Array.isArray(body?.orderIds)
      ? body.orderIds.filter(
          (id: unknown): id is string => typeof id === 'string' && id.trim().length > 0
        )
      : [];

    if (orderIds.length === 0) {
      return NextResponse.json(
        { error: 'orderIds array is required' },
        { status: 400 }
      );
    }

    const actorName = auth.session.fullName || auth.session.username || null;
    const printed = typeof body?.printed === 'boolean' ? body.printed : true;

    const orders = await setOrdersPrintStatus(orderIds, {
      printed,
      actorName,
      source: 'batch',
    });

    return NextResponse.json({
      success: true,
      updatedCount: orders.length,
      orders,
    });
  } catch (err: any) {
    console.error('Failed to update batch print status:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to update batch print status' },
      { status: 500 }
    );
  }
}
