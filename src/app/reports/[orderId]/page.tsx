import React from 'react';
import prisma from '@/lib/prisma';
import Link from 'next/link';
import { Tag } from 'lucide-react';
import { requireAuthenticatedPage } from '@/lib/auth';
import ReportPrintClient from './ReportPrintClient';
import WhatsAppShareModal from '@/components/WhatsAppShareModal';
import ReportDocumentShell from '@/components/ReportDocumentShell';
import {
  buildReportCategoryGroups,
  summarizeOrderPrintState,
} from '@/lib/reportHelpers';

export const dynamic = 'force-dynamic';

export default async function OrderReportPage({
  params,
  searchParams,
}: {
  params: { orderId: string };
  searchParams?: { __pdf_token?: string };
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
      cultureResults: true,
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

  const categories = buildReportCategoryGroups(order.orderTests);
  const printState = summarizeOrderPrintState(order);

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-20 md:pb-16">
      {/* Action Bar (Hidden on print) */}
      <div className="no-print glass-panel p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-light-glass flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/workstation/${order.id}`}
            className="min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 text-xs font-bold rounded-pill shadow-2xs transition inline-flex items-center whitespace-nowrap shrink-0"
          >
            ← Back to Workstation
          </Link>
          <span className="text-xs text-slate-500 font-mono whitespace-nowrap">Order: {order.orderNumber}</span>
        </div>

        <div className="flex flex-wrap items-center justify-start lg:justify-end gap-2 w-full lg:w-auto">
          <WhatsAppShareModal
            patientName={order.patient.name}
            patientNameAr={order.patient.nameAr}
            patientPhone={order.patient.phone}
            orderNumber={order.orderNumber}
            orderId={order.id}
            orderDate={order.createdAt.toISOString()}
            testNames={Array.from(
              new Set(order.orderTests.map((ot: any) => ot.testDefinition?.name || ot.category.name))
            )}
          />
          <ReportPrintClient
            orderId={order.id}
            orderNumber={order.orderNumber}
            patientName={order.patient.name}
            initialPrintState={printState}
          />
          <Link
            href={`/barcode/${order.id}`}
            className="min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-pill shadow-xs transition inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Tag className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span>Barcode</span>
          </Link>
        </div>
      </div>

      {/* Official Medical Lab Report Page (A4 Paper Print Ready with Repeating Multi-Page Patient Info) */}
      <ReportDocumentShell
        order={order}
        categories={categories}
        settingsMap={settingsMap}
        showCriticalInReport={showCriticalInReport}
        showQrCodeInReport={showQrCodeInReport}
        showArabicInReport={showArabicInReport}
        wrapperClassName="print-page bg-white p-5 sm:p-8 md:p-12 rounded-2xl border border-slate-200 shadow-xl text-slate-900"
        skipEmptyTests={true}
        showOrderStatus={false}
        bannerStyle="underline"
        footerVariant="consultant-line"
      />
    </div>
  );
}
