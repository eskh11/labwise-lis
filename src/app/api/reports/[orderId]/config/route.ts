import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuthenticatedSession, requireRoleSession } from '@/lib/auth';

export async function GET(
  _request: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { orderId } = await context.params;
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, reportConfigJson: true },
    });
    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }
    let config = {};
    try {
      config = order.reportConfigJson ? JSON.parse(order.reportConfigJson) : {};
    } catch {}
    return NextResponse.json(config);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  const auth = await requireRoleSession(['doctor', 'technician']);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { orderId } = await context.params;
    const body = await request.json();
    const updated = await prisma.order.update({
      where: { id: orderId },
      data: {
        reportConfigJson: JSON.stringify(body || {}),
      },
      select: { id: true, reportConfigJson: true },
    });
    return NextResponse.json(updated);
  } catch (error: any) {
    console.error('PATCH report config error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
