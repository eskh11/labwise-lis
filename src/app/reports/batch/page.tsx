import React from 'react';
import prisma from '@/lib/prisma';
import Link from 'next/link';
import BatchPrintClient from './BatchPrintClient';
import ReportDocumentShell from '@/components/ReportDocumentShell';
import { buildReportCategoryGroups } from '@/lib/reportHelpers';

export const dynamic = 'force-dynamic';

export default async function BatchReportPage({
  searchParams,
}: {
  searchParams: { orderIds?: string };
}) {
  const idsParam = searchParams.orderIds || '';
  const orderIds = idsParam
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (orderIds.length === 0) {
    return (
      <div className="text-center py-24 space-y-4">
        <div className="text-4xl">📄</div>
        <h2 className="text-xl font-bold text-slate-800">لم يتم تحديد أي حالات للطباعة الجماعية</h2>
        <p className="text-xs text-slate-500">
          يرجى تحديد حالة واحدة أو أكثر من صفحة الورك ستيشن ثم الضغط على &quot;طباعة التقارير المحددة&quot;.
        </p>
        <Link
          href="/workstation"
          className="inline-block px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-lg shadow transition"
        >
          الذهاب للورك ستيشن →
        </Link>
      </div>
    );
  }

  const orders = await prisma.order.findMany({
    where: { id: { in: orderIds } },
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
      cultureResults: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  const settings = await prisma.labSetting.findMany();
  const settingsMap: Record<string, string> = {};
  settings.forEach((s) => (settingsMap[s.key] = s.value));

  const showCriticalInReport = settingsMap['show_critical_in_report'] === 'true';
  const showQrCodeInReport = settingsMap['show_qr_code_in_report'] === 'true';
  const showArabicInReport = settingsMap['show_arabic_in_report'] !== 'false';

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-20 md:pb-16">
      {/* Top Action Bar (Hidden in Print) */}
      <div className="no-print bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 md:sticky md:top-4 z-40">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-slate-800 flex flex-wrap items-center gap-2">
            <span>🖨️</span>
            <span>الطباعة الجماعية للتقارير (Batch Print)</span>
            <span className="bg-teal-100 text-teal-800 text-xs px-2.5 py-0.5 rounded-full font-bold whitespace-nowrap shrink-0">
              {orders.length} تقارير طبية
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            كل تقرير مريض يبدأ من صفحة A4 مستقلة، وإذا امتد لأكثر من صفحة تتكرر بيانات المريض تلقائياً أعلى كل صفحة.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
          <Link
            href="/workstation"
            className="min-h-[44px] sm:min-h-[38px] px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-lg shadow transition flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <span>←</span>
            <span>رجوع للورك ستيشن</span>
          </Link>
          <BatchPrintClient count={orders.length} />
        </div>
      </div>

      {/* Embedded CSS for clean multi-order + multi-page printing */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
          @media print {
            body { background: white !important; }
            .no-print { display: none !important; }
            .print-report-item {
              page-break-after: always !important;
              break-after: page !important;
              box-shadow: none !important;
              border: none !important;
              margin: 0 !important;
              padding: 0 5mm !important;
              background: #ffffff !important;
            }
            .print-report-item:last-child {
              page-break-after: auto !important;
              break-after: auto !important;
            }
          }
        `,
        }}
      />

      {/* Render Each Order with Repeating Multi-Page Patient Header */}
      <div className="space-y-8">
        {orders.map((order) => {
          const categories = buildReportCategoryGroups(order.orderTests);
          return (
            <ReportDocumentShell
              key={order.id}
              order={order}
              categories={categories}
              settingsMap={settingsMap}
              showCriticalInReport={showCriticalInReport}
              showQrCodeInReport={showQrCodeInReport}
              showArabicInReport={showArabicInReport}
              wrapperClassName="print-report-item bg-white p-5 sm:p-8 md:p-12 rounded-2xl border border-slate-200 shadow-xl text-slate-900"
              skipEmptyTests={false}
              showOrderStatus={true}
              bannerStyle="accent-pill"
              footerVariant="verified-batch"
            />
          );
        })}
      </div>
    </div>
  );
}
