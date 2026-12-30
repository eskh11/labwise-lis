import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireRoleSession } from '@/lib/auth';
import {
  isCultureResultVerified,
  parseCultureReportOptions,
  parseOrderReportConfig,
} from '@/lib/reportAppearance';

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
      cultureResultId,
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
        cultureResults: {
          select: { id: true, reportOptionsJson: true },
        },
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
    const singleCultureId =
      typeof cultureResultId === 'string' && cultureResultId.trim()
        ? cultureResultId.trim()
        : null;

    if (singleCultureId && !order.cultureResults.some((c) => c.id === singleCultureId)) {
      return NextResponse.json(
        { error: 'Culture result not found for this order' },
        { status: 404 }
      );
    }

    let updatedCount = 0;
    if (!singleCultureId && (targetIds || !includeCulture)) {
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
    const shouldToggleCulture =
      hasCultures && (Boolean(singleCultureId) || Boolean(includeCulture) || !targetIds);

    let updatedCultureResults: Array<{ id: string; reportOptionsJson: string }> = [];
    let verifiedCultureIds: string[] = order.cultureResults
      .filter((c) => isCultureResultVerified(c))
      .map((c) => c.id);
    let nextCultureVerified =
      hasCultures && verifiedCultureIds.length === order.cultureResults.length;

    if (shouldToggleCulture) {
      const targets = singleCultureId
        ? order.cultureResults.filter((c) => c.id === singleCultureId)
        : order.cultureResults;
      const isVerifying = Boolean(verified);
      const stamp = isVerifying ? now.toISOString() : null;
      const byId = isVerifying ? auth.session.id : null;
      const byName = isVerifying
        ? (auth.session as any).name || (auth.session as any).username || null
        : null;

      updatedCultureResults = await Promise.all(
        targets.map(async (c) => {
          const existingOpts = parseCultureReportOptions(c.reportOptionsJson);
          const nextOptsJson = JSON.stringify({
            ...existingOpts,
            verified: isVerifying,
            verifiedAt: stamp,
            verifiedBy: byId,
            verifiedByName: byName,
          });
          await prisma.cultureResult.update({
            where: { id: c.id },
            data: { reportOptionsJson: nextOptsJson },
          });
          return { id: c.id, reportOptionsJson: nextOptsJson };
        })
      );

      const updatedMap = new Map(updatedCultureResults.map((u) => [u.id, u.reportOptionsJson]));
      verifiedCultureIds = order.cultureResults
        .filter((c) =>
          isCultureResultVerified({
            reportOptionsJson: updatedMap.get(c.id) ?? c.reportOptionsJson,
          })
        )
        .map((c) => c.id);
      nextCultureVerified = verifiedCultureIds.length === order.cultureResults.length;
    }

    const nextConfigJson =
      shouldToggleCulture || Boolean(parsedConfig.cultureVerified) !== nextCultureVerified
        ? JSON.stringify({ ...parsedConfig, cultureVerified: nextCultureVerified })
        : undefined;

    if (shouldToggleCulture) {
      const cultureCat = await prisma.testCategory.findUnique({
        where: { code: 'CULTURE' },
        select: { id: true },
      });
      if (cultureCat) {
        await prisma.orderTest.updateMany({
          where: {
            orderId,
            categoryId: cultureCat.id,
            ...(nextCultureVerified ? {} : { status: 'verified' }),
          },
          data: { status: nextCultureVerified ? 'verified' : 'completed' },
        });
      }
    }

    const allResults = await prisma.testResult.findMany({
      where: { orderId },
      select: { id: true, testDefinitionId: true, resultValue: true, verifiedAt: true },
    });

    const enteredResults = allResults.filter(
      (r) =>
        r.resultValue !== null &&
        r.resultValue !== undefined &&
        String(r.resultValue).trim() !== ''
    );
    const hasAnyRecord = enteredResults.length > 0 || hasCultures;
    const allEnteredVerified =
      enteredResults.length > 0
        ? enteredResults.every((r) => Boolean(r.verifiedAt))
        : true;
    const isCultureSatisfied = hasCultures ? nextCultureVerified : true;

    let nextOrderStatus = order.status;
    if (order.status !== 'delivered' && order.status !== 'cancelled') {
      if (hasAnyRecord && allEnteredVerified && isCultureSatisfied) {
        nextOrderStatus = 'verified';
      } else if (order.status === 'verified') {
        nextOrderStatus = hasAnyRecord ? 'completed' : 'registered';
      }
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
      updatedCount: updatedCount + updatedCultureResults.length,
      verifiedCount: verifiedTestDefinitionIds.length,
      verifiedTestDefinitionIds,
      cultureVerified: nextCultureVerified,
      verifiedCultureIds,
      updatedCultureResults,
      totalEntered: enteredResults.length,
      orderStatus: nextOrderStatus,
    });
  } catch (err) {
    console.error('Failed to update verification state:', err);
    return NextResponse.json(
      { error: 'Failed to verify results' },
      { status: 500 }
    );
  }
}
