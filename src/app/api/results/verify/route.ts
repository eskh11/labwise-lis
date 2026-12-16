import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireRoleSession } from '@/lib/auth';
import { parseOrderReportConfig } from '@/lib/reportAppearance';

export async function POST(request: Request) {
  const auth = await requireRoleSession(['doctor', 'technician']);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const {
      orderId,
      verified = true,
      testDefinitionIds,
      includeCulture = false,
    } = body || {};

    if (!orderId || typeof orderId !== 'string') {
      return NextResponse.json({ error: 'orderId is required' }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        status: true,
        reportConfigJson: true,
        cultureResults: { select: { id: true } },
      },
    });
    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const now = new Date();
    const targetIds =
      Array.isArray(testDefinitionIds) && testDefinitionIds.length > 0
        ? testDefinitionIds.map(String)
        : null;

    let updatedCount = 0;
    if (targetIds || !includeCulture) {
      const whereClause: any = { orderId };
      if (targetIds) {
        whereClause.testDefinitionId = { in: targetIds };
      }
      const updated = await prisma.testResult.updateMany({
        where: whereClause,
        data: verified
          ? { verifiedAt: now, verifiedById: auth.session.id }
          : { verifiedAt: null, verifiedById: null },
      });
      updatedCount = updated.count;
    }

    const parsedConfig = parseOrderReportConfig(order.reportConfigJson);
    const hasCultures = order.cultureResults.length > 0;
    const shouldToggleCulture = hasCultures && (Boolean(includeCulture) || !targetIds);
    const nextCultureVerified = shouldToggleCulture
      ? Boolean(verified)
      : Boolean(parsedConfig.cultureVerified);

    const nextConfigJson = shouldToggleCulture
      ? JSON.stringify({ ...parsedConfig, cultureVerified: nextCultureVerified })
      : undefined;

    const allResults = await prisma.testResult.findMany({
      where: { orderId },
      select: { id: true, testDefinitionId: true, resultValue: true, verifiedAt: true },
    });

    const enteredResults = allResults.filter(
      (r) => r.resultValue !== null && r.resultValue !== undefined && String(r.resultValue).trim() !== ''
    );
    const hasAnyRecord = enteredResults.length > 0 || hasCultures;
    const allEnteredVerified =
      enteredResults.length > 0
        ? enteredResults.every((r) => Boolean(r.verifiedAt))
        : true;
    const isCultureSatisfied = hasCultures ? nextCultureVerified : true;

    let nextOrderStatus = order.status;
    if (hasAnyRecord && allEnteredVerified && isCultureSatisfied) {
      nextOrderStatus = 'verified';
    } else if (order.status === 'verified') {
      nextOrderStatus = hasAnyRecord ? 'completed' : 'registered';
    }

    if (nextOrderStatus !== order.status || nextConfigJson !== undefined) {
      await prisma.order.update({
        where: { id: orderId },
        data: {
          ...(nextOrderStatus !== order.status ? { status: nextOrderStatus } : {}),
          ...(nextConfigJson !== undefined ? { reportConfigJson: nextConfigJson } : {}),
        },
      });
    }

    const verifiedTestDefinitionIds = enteredResults
      .filter((r) => Boolean(r.verifiedAt))
      .map((r) => String(r.testDefinitionId));

    return NextResponse.json({
      success: true,
      updatedCount: updatedCount + (shouldToggleCulture ? order.cultureResults.length : 0),
      verifiedCount: verifiedTestDefinitionIds.length,
      verifiedTestDefinitionIds,
      cultureVerified: nextCultureVerified,
      totalEntered: enteredResults.length,
      orderStatus: nextOrderStatus,
    });
  } catch (err: any) {
    console.error('Failed to update verification state:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to verify results' },
      { status: 500 }
    );
  }
}
