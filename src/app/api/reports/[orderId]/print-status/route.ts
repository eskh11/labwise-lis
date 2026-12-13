import { NextResponse } from 'next/server';
import { requireAuthenticatedSession } from '@/lib/auth';
import {
  getOrderPrintStatusSummary,
  setOrdersPrintStatus,
} from '@/lib/reportPrintStatus';

export async function GET(
  _request: Request,
  { params }: { params: { orderId: string } }
) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const summary = await getOrderPrintStatusSummary(params.orderId);
    if (!summary) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }
    return NextResponse.json({ order: summary });
  } catch (err: any) {
    console.error('Failed to read report print status:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to read print status' },
      { status: 500 }
    );
  }
}

async function handleUpdatePrintStatus(
  request: Request,
  orderId: string,
  defaultPrinted: boolean
) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const body = await request.json().catch(() => ({}));
    const actorName = auth.session.fullName || auth.session.username || null;

    let printed =
      typeof body?.printed === 'boolean' ? body.printed : defaultPrinted;

    if (typeof body?.printed !== 'boolean' && body?.toggle === true) {
      const current = await getOrderPrintStatusSummary(orderId);
      if (!current) {
        return NextResponse.json({ error: 'Order not found' }, { status: 404 });
      }
      printed = !current.isPrinted;
    }

    const source =
      body?.source === 'print' ||
      body?.source === 'pdf' ||
      body?.source === 'batch' ||
      body?.source === 'manual'
        ? body.source
        : defaultPrinted
        ? 'print'
        : 'manual';

    const updated = await setOrdersPrintStatus([orderId], {
      printed,
      actorName,
      source,
    });

    if (updated.length === 0) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      order: updated[0],
    });
  } catch (err: any) {
    console.error('Failed to update report print status:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to update print status' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  { params }: { params: { orderId: string } }
) {
  return handleUpdatePrintStatus(request, params.orderId, true);
}

export async function PATCH(
  request: Request,
  { params }: { params: { orderId: string } }
) {
  return handleUpdatePrintStatus(request, params.orderId, true);
}
