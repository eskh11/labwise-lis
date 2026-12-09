import prisma from '@/lib/prisma';
import { hasEnteredResultValue, summarizeOrderPrintState } from '@/lib/reportHelpers';

export interface SetPrintStatusOptions {
  printed: boolean;
  actorName?: string | null;
  source?: 'print' | 'pdf' | 'manual' | 'batch';
}

export async function getOrderPrintStatusSummary(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      orderNumber: true,
      reportPrintedAt: true,
      reportPrintedBy: true,
      reportPrintCount: true,
      testResults: {
        select: {
          id: true,
          testDefinitionId: true,
          resultValue: true,
          printedAt: true,
          printedBy: true,
          printedValue: true,
        },
      },
    },
  });

  if (!order) return null;

  return {
    id: order.id,
    orderNumber: order.orderNumber,
    reportPrintedBy: order.reportPrintedBy,
    ...summarizeOrderPrintState(order),
    testResults: order.testResults.map((r) => ({
      id: r.id,
      testDefinitionId: r.testDefinitionId,
      resultValue: r.resultValue,
      printedAt: r.printedAt ? r.printedAt.toISOString() : null,
      printedBy: r.printedBy,
      printedValue: r.printedValue,
    })),
  };
}

export async function setOrdersPrintStatus(
  orderIds: string[],
  options: SetPrintStatusOptions
) {
  const uniqueIds = Array.from(
    new Set(orderIds.map((id) => String(id).trim()).filter(Boolean))
  );
  if (uniqueIds.length === 0) return [];

  const now = new Date();
  const actorName = options.actorName || null;
  const source = options.source || 'manual';

  const existingOrders = await prisma.order.findMany({
    where: { id: { in: uniqueIds } },
    select: {
      id: true,
      reportPrintedAt: true,
      reportPrintCount: true,
      testResults: {
        select: {
          id: true,
          resultValue: true,
          printedAt: true,
          printedValue: true,
        },
      },
    },
  });

  const ops: any[] = [];

  for (const order of existingOrders) {
    if (options.printed) {
      const resultsToMark = order.testResults.filter(
        (r) =>
          hasEnteredResultValue(r.resultValue) &&
          (!r.printedAt || r.printedValue !== r.resultValue)
      );

      for (const r of resultsToMark) {
        ops.push(
          prisma.testResult.update({
            where: { id: r.id },
            data: {
              printedAt: now,
              printedBy: actorName,
              printedValue: r.resultValue,
            },
          })
        );
      }

      const printedWithinDebounce =
        source !== 'manual' &&
        order.reportPrintedAt &&
        now.getTime() - order.reportPrintedAt.getTime() < 4000 &&
        resultsToMark.length === 0;

      if (!printedWithinDebounce) {
        ops.push(
          prisma.order.update({
            where: { id: order.id },
            data: {
              reportPrintedAt: now,
              reportPrintedBy: actorName,
              reportPrintCount: { increment: 1 },
            },
          })
        );
      }
    } else {
      ops.push(
        prisma.testResult.updateMany({
          where: { orderId: order.id },
          data: {
            printedAt: null,
            printedBy: null,
            printedValue: null,
          },
        }),
        prisma.order.update({
          where: { id: order.id },
          data: {
            reportPrintedAt: null,
            reportPrintedBy: null,
            reportPrintCount: 0,
          },
        })
      );
    }
  }

  if (ops.length > 0) {
    await prisma.$transaction(ops);
  }

  const summaries = await Promise.all(
    existingOrders.map((o) => getOrderPrintStatusSummary(o.id))
  );
  return summaries.filter(Boolean);
}
