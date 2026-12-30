import React from 'react';
import prisma from '@/lib/prisma';
import Link from 'next/link';
import { FileText, Printer } from 'lucide-react';
import { requireAuthenticatedPage } from '@/lib/auth';
import BatchPrintClient from './BatchPrintClient';
import ReportDocumentShell from '@/components/ReportDocumentShell';
import {
  buildReportCategoryGroups,
  buildSeparateReportSheets,
  scopeOrderForSeparateSheet,
} from '@/lib/reportHelpers';
import {
  filterVerifiedCultureResults,
  parseOrderReportConfig,
} from '@/lib/reportAppearance';

export const dynamic = 'force-dynamic';

export default async function BatchReportPage({
  searchParams,
}: {
  searchParams: { orderIds?: string };
}) {
  await requireAuthenticatedPage();
  const idsParam = searchParams.orderIds || '';
  const orderIds = idsParam
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (orderIds.length === 0) {
    return (
      <div dir="rtl" className="text-center py-20 sm:py-24 px-4 space-y-4 font-arabic">
        <div className="inline-flex w-16 h-16 rounded-2xl bg-slate-100 text-slate-500 items-center justify-center mx-auto">
          <FileText className="w-8 h-8" strokeWidth={1.8} />
        </div>
        <h2 className="text-xl font-bold text-slate-800">لم يتم تحديد أي حالات للطباعة الجماعية</h2>
        <p className="text-xs sm:text-sm text-slate-500 leading-relaxed max-w-md mx-auto">
          يرجى تحديد حالة واحدة أو أكثر من صفحة الورك ستيشن ثم الضغط على &laquo;طباعة التقارير المحددة&raquo;.
        </p>
        <Link
          href="/workstation"
          className="inline-flex items-center justify-center min-h-[42px] px-5 py-2.5 brand-blue-pill text-white font-bold text-xs sm:text-sm rounded-full transition"
        >
          ← الذهاب للورك ستيشن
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
      microscopyImages: {
        orderBy: { createdAt: 'asc' },
      },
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
      <div className="no-print bg-white p-4 sm:p-5 rounded-[20px] border border-[#F0F0F0] shadow-vora-card flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 md:sticky md:top-4 z-40">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-[#0F0F0F] flex flex-wrap items-center gap-2">
            <Printer className="w-4 h-4 text-[#2953E8] shrink-0" strokeWidth={2} />
            <span>الطباعة الجماعية للتقارير (Batch Print)</span>
            <span className="bg-[#EEF2FF] text-[#2953E8] border border-[#2953E8]/20 text-xs px-2.5 py-0.5 rounded-full font-bold whitespace-nowrap shrink-0">
              {orders.length} تقارير طبية
            </span>
          </h2>
          <p className="text-xs text-[#595959] mt-0.5">
            كل تقرير مريض يبدأ من صفحة A4 مستقلة، وإذا امتد لأكثر من صفحة تتكرر بيانات المريض تلقائياً أعلى كل صفحة.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
          <Link
            href="/workstation"
            className="min-h-[42px] sm:min-h-[38px] px-4 py-2 bg-white hover:bg-[#EEF2FF] text-[#404040] hover:text-[#2953E8] border border-[#EAEAEA] font-bold text-xs rounded-full transition flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <span>←</span>
            <span>رجوع للورك ستيشن</span>
          </Link>
          <BatchPrintClient
            count={orders.length}
            orderIds={orders.map((o) => o.id)}
          />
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
        {orders.flatMap((rawOrder) => {
          const order = {
            ...rawOrder,
            cultureResults: filterVerifiedCultureResults(rawOrder.cultureResults),
          };
          const categories = buildReportCategoryGroups(order.orderTests);
          const orderConfig = parseOrderReportConfig(order.reportConfigJson);
          const sheets = buildSeparateReportSheets({
            order,
            categories,
            skipEmptyTests: true,
            settingsMap,
            orderConfig,
          });
          return sheets.map((sheet) => (
            <ReportDocumentShell
              key={`${order.id}-${sheet.key}`}
              order={scopeOrderForSeparateSheet(order, sheet, sheets.length)}
              categories={sheet.categories}
              settingsMap={settingsMap}
              showCriticalInReport={showCriticalInReport}
              showQrCodeInReport={showQrCodeInReport}
              showArabicInReport={showArabicInReport}
              wrapperClassName="print-report-item bg-white p-5 sm:p-8 md:p-12 rounded-[20px] border border-[#F0F0F0] shadow-vora-card text-slate-900"
              skipEmptyTests={true}
              showOrderStatus={true}
              bannerStyle="accent-pill"
              footerVariant="verified-batch"
            />
          ));
        })}
      </div>
    </div>
  );
}
