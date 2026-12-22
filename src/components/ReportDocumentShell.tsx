import React from 'react';
import ReportHeaderSection from '@/components/ReportHeaderSection';
import {
  ReportCategoryRows,
  ReportCultureRows,
} from '@/components/ReportResultsSections';
import ReportVerificationFooter from '@/components/ReportVerificationFooter';
import ReportHistoryTable, { type HistoryOrderRecord } from '@/components/ReportHistoryTable';
import ReportMicroscopyImageSection from '@/components/ReportMicroscopyImageSection';
import type { ReportCategoryGroup } from '@/lib/reportHelpers';
import {
  parseOrderReportConfig,
  resolveEffectiveHiddenTestCodes,
  resolveReportAppearance,
  type OrderReportConfig,
} from '@/lib/reportAppearance';

interface ReportDocumentShellProps {
  order: any;
  categories: ReportCategoryGroup[];
  settingsMap: Record<string, string>;
  showCriticalInReport: boolean;
  showQrCodeInReport: boolean;
  showArabicInReport: boolean;
  wrapperClassName?: string;
  skipEmptyTests?: boolean;
  blankMode?: boolean;
  showOrderStatus?: boolean;
  bannerStyle?: 'underline' | 'accent-pill';
  footerVariant?: 'consultant-line' | 'verified-batch';
  historyOrders?: HistoryOrderRecord[];
  overrideOrderConfig?: OrderReportConfig;
}

export default function ReportDocumentShell({
  order,
  categories,
  settingsMap,
  showCriticalInReport,
  showQrCodeInReport,
  showArabicInReport,
  wrapperClassName = 'print-page bg-white p-6 sm:p-8 md:p-10 rounded-2xl border border-slate-200 shadow-xl text-slate-900',
  skipEmptyTests = true,
  blankMode = false,
  showOrderStatus = false,
  bannerStyle = 'underline',
  footerVariant = 'consultant-line',
  historyOrders = [],
  overrideOrderConfig,
}: ReportDocumentShellProps) {
  const patientArabic = order.patient.nameAr?.trim();
  const patientEnglish = order.patient.name?.trim();
  const orderConfig = overrideOrderConfig ?? parseOrderReportConfig(order.reportConfigJson);
  const appearance = resolveReportAppearance(settingsMap, orderConfig);
  const effectiveHiddenTestCodes = resolveEffectiveHiddenTestCodes(settingsMap, orderConfig);

  const effectiveOrder = blankMode
    ? { ...order, testResults: [], cultureResults: [] }
    : order;
  const allCurrentTests = categories.flatMap((g) => g.tests || []);
  const microscopyReports = blankMode ? [] : order.microscopyImages || [];

  return (
    <div className={wrapperClassName}>
      <table className="report-print-wrapper w-full max-w-full border-collapse block sm:table print:table print:table-fixed">
        {/* Repeats automatically at the top of every printed page for the same patient */}
        <thead className="report-repeating-header block sm:table-header-group print:table-header-group">
          <tr className="block sm:table-row print:table-row">
            <td className="block sm:table-cell print:table-cell p-0 pb-3 print:pb-2 align-top">
              <div data-pdf-header="true" className="bg-white">
                <ReportHeaderSection
                  order={order}
                  settingsMap={settingsMap}
                  showOrderStatus={showOrderStatus}
                  appearance={appearance}
                />
              </div>
            </td>
          </tr>
        </thead>

        {/* Compact patient identifier repeated at bottom of every printed page */}
        <tfoot className="report-repeating-footer hidden print:table-footer-group">
          <tr>
            <td className="p-0 pt-1.5 align-bottom">
              <div className="border-t border-slate-200 pt-1 flex flex-wrap justify-between items-center gap-2 text-[9px] text-slate-500">
                <span className="font-bold text-slate-800 font-arabic min-w-0 truncate">
                  {patientArabic || patientEnglish}
                  {patientArabic && patientEnglish ? (
                    <span className="font-sans font-normal text-slate-500 mr-1 ml-1">
                      ({patientEnglish})
                    </span>
                  ) : null}
                </span>
                <span className="font-mono whitespace-nowrap">
                  ID: {order.patient.patientCode} • Order: {order.orderNumber}
                </span>
                <span className="font-arabic">
                  {settingsMap['lab_name_ar'] || 'معمل مستشفي العبور للتحاليل الطبية'}
                </span>
              </div>
            </td>
          </tr>
        </tfoot>

        <tbody data-pdf-body="true" className="block sm:table-row-group print:table-row-group">
          <ReportCategoryRows
            order={effectiveOrder}
            categories={categories}
            showCriticalInReport={showCriticalInReport}
            showArabicInReport={showArabicInReport}
            skipEmptyTests={blankMode ? false : skipEmptyTests}
            blankMode={blankMode}
            bannerStyle={bannerStyle}
            appearance={appearance}
            orderConfig={orderConfig}
            effectiveHiddenTestCodes={effectiveHiddenTestCodes}
          />

          <ReportCultureRows
            cultureResults={effectiveOrder.cultureResults || []}
            highlightStyle={appearance.highlightStyle}
            showCommercialNames={appearance.showCommercialNames}
          />

          {!blankMode && orderConfig?.customReportComment?.trim() && (
            <tr className="block sm:table-row print:table-row">
              <td className="block sm:table-cell print:table-cell p-0 pt-2 align-top">
                <div
                  data-pdf-atom="true"
                  className="report-row-keep border border-slate-300 bg-slate-50/80 print:bg-white rounded px-3 py-2 text-[12px] text-slate-900"
                >
                  <strong className="font-bold text-slate-950 mr-1.5">Comment / ملاحظة:</strong>
                  <span className="whitespace-pre-line">{orderConfig.customReportComment.trim()}</span>
                </div>
              </td>
            </tr>
          )}

          {!blankMode && microscopyReports.length > 0 && (
            <tr className="block sm:table-row print:table-row">
              <td className="block sm:table-cell print:table-cell p-0 pt-3 align-top">
                <ReportMicroscopyImageSection reports={microscopyReports} />
              </td>
            </tr>
          )}

          {!blankMode && appearance.showPatientHistory && historyOrders.length > 0 && (
            <tr className="block sm:table-row print:table-row">
              <td className="block sm:table-cell print:table-cell p-0 pt-2 align-top">
                <ReportHistoryTable
                  currentTests={allCurrentTests}
                  historyOrders={historyOrders}
                />
              </td>
            </tr>
          )}

          <tr className="report-footer-keep block sm:table-row print:table-row">
            <td className="block sm:table-cell print:table-cell p-0 pt-2 align-top">
              <div data-pdf-footer="true" className="bg-white">
                <ReportVerificationFooter
                  orderId={order.id}
                  orderNumber={order.orderNumber}
                  showQrCode={showQrCodeInReport}
                  footerNotes={settingsMap['report_footer_notes']}
                  labDirector={settingsMap['lab_director']}
                  variant={footerVariant}
                  showDoctorSignature={appearance.showDoctorSignature}
                  signatureThanks={appearance.signatureThanks}
                  preprintedPaper={appearance.preprintedPaper}
                />
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
