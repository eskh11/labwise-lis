import React from 'react';
import prisma from '@/lib/prisma';
import { requireAuthenticatedPage } from '@/lib/auth';
import ReportWorkspaceClient from '@/components/ReportWorkspaceClient';
import {
  buildReportCategoryGroups,
  summarizeOrderPrintState,
} from '@/lib/reportHelpers';
import { filterVerifiedCultureResults } from '@/lib/reportAppearance';

export const dynamic = 'force-dynamic';

export default async function OrderReportPage({
  params,
  searchParams,
}: {
  params: { orderId: string };
  searchParams?: {
    __pdf_token?: string;
    blank?: string;
    tests?: string;
    autoprint?: string;
    combined?: string;
    unprinted?: string;
    culture?: string;
    onlyCulture?: string;
    from?: string;
  };
}) {
  await requireAuthenticatedPage({
    pdfOrderId: params.orderId,
    pdfToken: searchParams?.__pdf_token ?? null,
  });

  const order = await prisma.order.findUnique({
    where: { id: params.orderId },
    include: {
      patient: true,
      referralDoctor: true,
      orderTests: {
        include: {
          testDefinition: true,
          category: {
            include: {
              tests: {
                include: {
                  referenceRanges: true,
                },
              },
            },
          },
        },
      },
      testResults: {
        include: {
          testDefinition: true,
        },
      },
      cultureResults: {
        orderBy: { createdAt: 'asc' },
      },
      microscopyImages: {
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  const settings = await prisma.labSetting.findMany();
  const settingsMap: Record<string, string> = {};
  settings.forEach((s) => (settingsMap[s.key] = s.value));

  const showCriticalInReport = settingsMap['show_critical_in_report'] === 'true';
  const showQrCodeInReport = settingsMap['show_qr_code_in_report'] === 'true';
  const showArabicInReport = settingsMap['show_arabic_in_report'] !== 'false';

  if (!order) {
    return <div className="text-center py-20 text-slate-500">Order not found</div>;
  }

  // RealLab Patient History In Our Lab (up to last 10 prior visits for same patient)
  const historyOrders = await prisma.order.findMany({
    where: {
      patientId: order.patientId,
      id: { not: order.id },
      createdAt: { lte: order.createdAt },
    },
    orderBy: { createdAt: 'desc' },
    take: 10,
    select: {
      id: true,
      orderNumber: true,
      createdAt: true,
      testResults: {
        select: {
          testDefinitionId: true,
          resultValue: true,
          testDefinition: {
            select: {
              id: true,
              code: true,
              name: true,
            },
          },
        },
      },
    },
  });

  const allCategories = buildReportCategoryGroups(order.orderTests);
  const selectedTestIds = searchParams?.tests
    ? searchParams.tests
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  const selectedSet = new Set(selectedTestIds);
  const onlyCulture = searchParams?.onlyCulture === '1';
  const categories = onlyCulture
    ? []
    : selectedSet.size > 0
    ? allCategories
        .map((g) => ({
          ...g,
          tests: g.tests.filter((t) => selectedSet.has(t.id)),
        }))
        .filter((g) => g.tests.length > 0)
    : allCategories;

  const verifiedCultureResults = filterVerifiedCultureResults(order.cultureResults);
  const hiddenUnverifiedCultureCount =
    (order.cultureResults?.length || 0) - verifiedCultureResults.length;

  const hasSelectedCulture =
    onlyCulture ||
    searchParams?.culture === '1' ||
    (searchParams?.culture !== '0' &&
      (selectedSet.size === 0 || categories.some((g) => g.category.code === 'CULTURE')));

  const scopedOrder = {
    ...order,
    cultureResults: hasSelectedCulture ? verifiedCultureResults : [],
  };

  const blankMode = searchParams?.blank === '1' || searchParams?.blank === 'true';
  const autoPrint = searchParams?.autoprint === '1' || searchParams?.autoprint === 'true';
  const printState = summarizeOrderPrintState(order);

  return (
    <ReportWorkspaceClient
      initialOrder={JSON.parse(JSON.stringify(scopedOrder))}
      categories={JSON.parse(JSON.stringify(categories))}
      settingsMap={settingsMap}
      showCriticalInReport={showCriticalInReport}
      showQrCodeInReport={showQrCodeInReport}
      showArabicInReport={showArabicInReport}
      printState={printState}
      historyOrders={JSON.parse(JSON.stringify(historyOrders))}
      isPdfRenderMode={Boolean(searchParams?.__pdf_token)}
      blankMode={blankMode}
      autoPrint={autoPrint}
      fromSource={searchParams?.from || ''}
      isSelectivePrint={selectedSet.size > 0 || onlyCulture || searchParams?.culture === '0'}
      hiddenUnverifiedCultureCount={hasSelectedCulture ? hiddenUnverifiedCultureCount : 0}
    />
  );
}
