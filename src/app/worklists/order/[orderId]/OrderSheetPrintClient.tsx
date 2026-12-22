'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import SmartBackButton from '@/components/SmartBackButton';
import { motion } from 'framer-motion';
import { ClipboardList, FileText, Mail, Printer, Tag } from 'lucide-react';
import type { PrintableWorkItem } from '@/lib/reallabWorklists';

interface OrderMeta {
  orderId: string;
  orderNumber: string;
  scanCode: string;
  barcodeSvg: string;
  patientId: string;
  patientCode: string;
  patientDisplayName: string;
  patientArabicTitleName: string;
  patientNameEn: string;
  ageGenderStr: string;
  phone: string;
  department: string;
  referredBy: string;
  insuranceNumber: string;
  enablePricing: boolean;
  dateStr: string;
  timeStr: string;
  totalAmount: number;
  paidAmount: number;
  chargeAmount: number;
}

interface LabInfo {
  nameAr: string;
  nameEn: string;
  director: string;
  address: string;
  phone: string;
  email: string;
}

export default function OrderSheetPrintClient({
  initialView,
  orderMeta,
  items,
  labInfo,
}: {
  initialView: 'both' | 'job-order' | 'envelope';
  orderMeta: OrderMeta;
  items: PrintableWorkItem[];
  labInfo: LabInfo;
}) {
  const [viewMode, setViewMode] = useState<'both' | 'job-order' | 'envelope'>(initialView);
  const [envelopePaper, setEnvelopePaper] = useState<'a4-card' | 'dl-envelope'>('a4-card');

  // RealLab Envelope customization toggles (pre-printed vs blank paper + field visibility)
  const [showEnvHeaderFooter, setShowEnvHeaderFooter] = useState(true);
  const [showEnvName, setShowEnvName] = useState(true);
  const [showEnvReferral, setShowEnvReferral] = useState(true);
  const [showEnvBarcode, setShowEnvBarcode] = useState(true);
  const [showEnvDate, setShowEnvDate] = useState(true);

  useEffect(() => {
    const styleId = 'labwise-order-sheet-print-override';
    document.getElementById(styleId)?.remove();

    if (viewMode === 'envelope' && envelopePaper === 'dl-envelope') {
      const style = document.createElement('style');
      style.id = styleId;
      style.textContent = `
        @media print {
          @page { size: 220mm 110mm landscape !important; margin: 4mm !important; }
        }
      `;
      document.head.appendChild(style);
    }
    return () => {
      document.getElementById(styleId)?.remove();
    };
  }, [viewMode, envelopePaper]);

  const showJobOrder = viewMode === 'both' || viewMode === 'job-order';
  const showEnvelope = viewMode === 'both' || viewMode === 'envelope';

  return (
    <div className="max-w-7xl mx-auto space-y-5 sm:space-y-6 pb-24 print:p-0 print:m-0 print:max-w-none print:space-y-4">
      {/* Control Studio (No-Print) matching LabWise Apple-Glass Aesthetic */}
      <div dir="rtl" className="no-print space-y-4">
        <div className="relative overflow-hidden glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-light-glass flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="absolute -top-20 -left-20 w-60 h-60 bg-blue-400/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                أمر الشغل وظرف المريض
              </h1>
              <span className="bg-blue-50 text-blue-700 border border-blue-200 text-xs px-2.5 py-0.5 rounded-full font-bold whitespace-nowrap">
                {orderMeta.orderNumber}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 font-medium">
              {orderMeta.patientArabicTitleName} — كود المريض:{' '}
              <span className="font-mono font-bold text-slate-800">{orderMeta.patientCode}</span>
            </p>
          </div>

          <div className="relative z-10 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full md:w-auto shrink-0">
            <SmartBackButton
              fallbackHref={`/workstation/${orderMeta.orderId}`}
              cultureOrderId={orderMeta.orderId}
              patientId={orderMeta.patientId}
              className="min-h-[40px] px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 text-xs font-bold rounded-pill shadow-2xs inline-flex items-center justify-center gap-1.5"
            >
              <span>← رجوع</span>
            </SmartBackButton>
            <Link
              href={`/barcode/${orderMeta.orderId}`}
              className="min-h-[40px] px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 text-xs font-bold rounded-pill shadow-2xs inline-flex items-center justify-center gap-1.5"
            >
              <Tag className="w-3.5 h-3.5 text-slate-600" />
              <span>الباركود</span>
            </Link>
            <Link
              href={`/reports/${orderMeta.orderId}`}
              className="min-h-[40px] px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 text-xs font-bold rounded-pill shadow-2xs inline-flex items-center justify-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5 text-slate-600" />
              <span>التقرير</span>
            </Link>
            <Link
              href="/worklists"
              className="min-h-[40px] px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 text-xs font-bold rounded-pill shadow-2xs inline-flex items-center justify-center gap-1.5"
            >
              <ClipboardList className="w-3.5 h-3.5 text-blue-600" />
              <span>أوراق عمل اليوم</span>
            </Link>
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.14 }}
              onClick={() => window.print()}
              className="col-span-2 sm:col-span-1 ds-btn-primary min-h-[44px] sm:min-h-[42px] px-5 py-2.5 font-bold text-xs sm:text-sm rounded-pill inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة الآن</span>
            </motion.button>
          </div>
        </div>

        {/* View Tabs & Envelope Settings */}
        <div className="glass-panel rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 shadow-light-glass flex flex-col lg:flex-row lg:flex-wrap lg:items-center lg:justify-between gap-3">
          <div className="flex flex-col sm:inline-flex sm:flex-row sm:flex-wrap items-stretch sm:items-center bg-slate-100/90 p-1 rounded-2xl sm:rounded-pill border border-slate-200/90 gap-1 w-full sm:w-auto">
            {[
              { id: 'both' as const, label: 'أمر الشغل + الظرف معاً', Icon: ClipboardList },
              { id: 'job-order' as const, label: 'أمر الشغل فقط', Icon: ClipboardList },
              { id: 'envelope' as const, label: 'ظرف المريض فقط', Icon: Mail },
            ].map((tab) => {
              const Icon = tab.Icon;
              const active = viewMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setViewMode(tab.id)}
                  className={`min-h-[40px] sm:min-h-[34px] px-3.5 py-2 sm:py-1.5 rounded-xl sm:rounded-pill text-xs font-bold inline-flex items-center justify-center sm:justify-start gap-1.5 transition cursor-pointer ${
                    active
                      ? 'brand-blue-pill text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {showEnvelope && (
            <div className="flex flex-wrap items-center gap-2 text-xs bg-white/85 px-3 py-2 rounded-2xl border border-slate-200/90">
              <span className="font-extrabold text-slate-700">خيارات الظرف:</span>
              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-pill bg-slate-50 border border-slate-200/70 cursor-pointer hover:bg-slate-100">
                <input
                  type="checkbox"
                  checked={showEnvHeaderFooter}
                  onChange={(e) => setShowEnvHeaderFooter(e.target.checked)}
                />
                <span>الترويسة</span>
              </label>
              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-pill bg-slate-50 border border-slate-200/70 cursor-pointer hover:bg-slate-100">
                <input
                  type="checkbox"
                  checked={showEnvName}
                  onChange={(e) => setShowEnvName(e.target.checked)}
                />
                <span>الاسم</span>
              </label>
              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-pill bg-slate-50 border border-slate-200/70 cursor-pointer hover:bg-slate-100">
                <input
                  type="checkbox"
                  checked={showEnvReferral}
                  onChange={(e) => setShowEnvReferral(e.target.checked)}
                />
                <span>القسم</span>
              </label>
              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-pill bg-slate-50 border border-slate-200/70 cursor-pointer hover:bg-slate-100">
                <input
                  type="checkbox"
                  checked={showEnvBarcode}
                  onChange={(e) => setShowEnvBarcode(e.target.checked)}
                />
                <span>الباركود</span>
              </label>
              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-pill bg-slate-50 border border-slate-200/70 cursor-pointer hover:bg-slate-100">
                <input
                  type="checkbox"
                  checked={showEnvDate}
                  onChange={(e) => setShowEnvDate(e.target.checked)}
                />
                <span>التاريخ</span>
              </label>

              {viewMode === 'envelope' && (
                <select
                  value={envelopePaper}
                  onChange={(e) => setEnvelopePaper(e.target.value as 'a4-card' | 'dl-envelope')}
                  className="px-2.5 py-1 bg-white border border-slate-300 rounded-pill text-xs font-bold"
                >
                  <option value="a4-card">ورقة A4</option>
                  <option value="dl-envelope">مقاس ظرف DL (220×110mm)</option>
                </select>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Centered Paper Preview Wrapper */}
      <div className="max-w-[900px] mx-auto space-y-5 print:max-w-none print:space-y-4">
      {/* ================================================================= */}
      {/* 1. REAL-LAB JOB ORDER (أمر شغل)                                   */}
      {/* ================================================================= */}
      {showJobOrder && (
        <section
          dir="ltr"
          className="bg-white border border-slate-800 print:border print:border-slate-800 rounded-2xl print:rounded-none p-5 sm:p-6 print:p-4 text-black shadow-light-glass print:shadow-none break-inside-avoid"
        >
          {/* Top Row: ID + Barcode (Left) & Lab Header Arabic (Right) */}
          <div className="flex flex-col-reverse sm:flex-row print:flex-row items-stretch sm:items-start print:items-start justify-between gap-3 sm:gap-4 pb-3 border-b border-slate-200 sm:border-b-0 print:border-b-0">
            <div className="flex items-center justify-center sm:justify-start print:justify-start gap-2.5 sm:gap-3 min-w-0 sm:min-w-[230px] print:min-w-[230px]">
              <span className="font-bold text-xs text-slate-900 shrink-0">ID</span>
              <div className="w-full max-w-[180px] sm:w-[170px] flex flex-col items-center">
                <div
                  className="w-full h-[34px] overflow-hidden"
                  dangerouslySetInnerHTML={{ __html: orderMeta.barcodeSvg }}
                />
                <div className="font-mono font-bold text-[10px] tracking-wider leading-none mt-0.5 text-center">
                  {orderMeta.scanCode}{' '}
                  <span className="text-[9px] text-slate-600">({orderMeta.orderNumber})</span>
                </div>
              </div>
            </div>

            <div className="text-center sm:text-right print:text-right flex-1 min-w-0" dir="rtl">
              <div className="font-black text-base sm:text-lg text-black font-arabic leading-tight">
                {labInfo.nameAr}
              </div>
              <div className="text-xs font-bold text-slate-700 mt-0.5">
                أمر شغل <bdi dir="ltr">(Job Order)</bdi> — كود المريض:{' '}
                <span className="font-mono">{orderMeta.patientCode}</span>
              </div>
            </div>
          </div>

          {/* RealLab Boxed Demographics & Financials Grid (responsive stack on phones, exact 12-col on print/desktop) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 print:grid-cols-12 gap-x-3 gap-y-2 sm:gap-y-1.5 text-[11px] mt-2 sm:mt-1 mb-3">
            {/* Row 1 */}
            <div className="md:col-span-5 print:col-span-5 flex items-center gap-2 min-w-0">
              <span className="font-bold w-[72px] shrink-0">Pat. Name</span>
              <div
                dir="rtl"
                className="flex-1 min-w-0 border border-slate-300 bg-slate-50/40 px-2 py-1 sm:py-0.5 text-center font-bold font-arabic truncate"
              >
                {orderMeta.patientDisplayName}
              </div>
            </div>
            <div className="md:col-span-4 print:col-span-4 flex items-center gap-2 min-w-0">
              <span className="font-bold w-[72px] md:w-[58px] print:w-[58px] shrink-0">Age / Sex</span>
              <div className="flex-1 min-w-0 border border-slate-300 bg-slate-50/40 px-2 py-1 sm:py-0.5 text-center font-bold truncate">
                {orderMeta.ageGenderStr}
              </div>
            </div>
            <div className="md:col-span-3 print:col-span-3 flex items-center gap-2 min-w-0">
              <span className="font-bold w-[72px] md:w-[62px] print:w-[62px] shrink-0">Telephone</span>
              <div className="flex-1 min-w-0 border border-slate-300 bg-slate-50/40 px-2 py-1 sm:py-0.5 text-center font-mono min-h-[24px] sm:min-h-[22px] truncate">
                {orderMeta.phone}
              </div>
            </div>

            {/* Row 2 */}
            <div className="md:col-span-5 print:col-span-5 flex items-center gap-2 min-w-0">
              <span className="font-bold w-[72px] shrink-0">Department</span>
              <div
                dir="rtl"
                className="flex-1 min-w-0 border border-slate-300 bg-slate-50/40 px-2 py-1 sm:py-0.5 text-center font-bold font-arabic truncate"
              >
                {orderMeta.department || orderMeta.referredBy}
              </div>
            </div>
            <div className="md:col-span-4 print:col-span-4 flex items-center gap-2 min-w-0">
              <span className="font-bold w-[72px] md:w-[58px] print:w-[58px] shrink-0">Date</span>
              <div className="flex-1 min-w-0 border border-slate-300 bg-slate-50/40 px-2 py-1 sm:py-0.5 text-center font-bold truncate">
                {orderMeta.dateStr}
              </div>
            </div>
            <div className="md:col-span-3 print:col-span-3 flex items-center gap-2 min-w-0">
              <span className="font-bold w-[72px] md:w-[62px] print:w-[62px] shrink-0">Time</span>
              <div className="flex-1 min-w-0 border border-slate-300 bg-slate-50/40 px-2 py-1 sm:py-0.5 text-center font-bold truncate">
                {orderMeta.timeStr}
              </div>
            </div>

            {/* Row 3 */}
            {orderMeta.enablePricing ? (
              <>
                <div className="md:col-span-5 print:col-span-5 flex items-center gap-2 min-w-0">
                  <span className="font-bold w-[72px] shrink-0">Total</span>
                  <div className="flex-1 min-w-0 border border-slate-300 bg-slate-50/40 px-2 py-1 sm:py-0.5 text-center font-bold font-mono">
                    {orderMeta.totalAmount}
                  </div>
                </div>
                <div className="md:col-span-4 print:col-span-4 flex items-center gap-2 min-w-0">
                  <span className="font-bold w-[72px] md:w-[58px] print:w-[58px] shrink-0">Paid</span>
                  <div className="flex-1 min-w-0 border border-slate-300 bg-slate-50/40 px-2 py-1 sm:py-0.5 text-center font-bold font-mono">
                    {orderMeta.paidAmount}
                  </div>
                </div>
                <div className="md:col-span-3 print:col-span-3 flex items-center gap-2 min-w-0">
                  <span className="font-bold w-[72px] md:w-[62px] print:w-[62px] shrink-0">Charge</span>
                  <div className="flex-1 min-w-0 border border-slate-300 bg-slate-50/40 px-2 py-1 sm:py-0.5 text-center font-bold font-mono">
                    {orderMeta.chargeAmount}
                  </div>
                </div>
                {orderMeta.insuranceNumber && (
                  <div className="sm:col-span-2 md:col-span-12 print:col-span-12 flex items-center gap-2 min-w-0">
                    <span className="font-bold w-[72px] shrink-0 font-arabic">الرقم التأميني</span>
                    <div className="flex-1 min-w-0 border border-slate-300 bg-slate-50/40 px-2 py-1 sm:py-0.5 text-center font-bold font-mono">
                      {orderMeta.insuranceNumber}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="md:col-span-5 print:col-span-5 flex items-center gap-2 min-w-0">
                  <span className="font-bold w-[72px] shrink-0 font-arabic">الرقم التأميني</span>
                  <div className="flex-1 min-w-0 border border-slate-300 bg-slate-50/40 px-2 py-1 sm:py-0.5 text-center font-bold font-mono">
                    {orderMeta.insuranceNumber || '—'}
                  </div>
                </div>
                <div className="md:col-span-7 print:col-span-7 flex items-center gap-2 min-w-0">
                  <span className="font-bold w-[72px] md:w-[58px] print:w-[58px] shrink-0">Order No.</span>
                  <div className="flex-1 min-w-0 border border-slate-300 bg-slate-50/40 px-2 py-1 sm:py-0.5 text-center font-bold font-mono truncate">
                    {orderMeta.orderNumber}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Tests Table (clean wide Result column for manual entry) */}
          <div className="overflow-x-auto print:overflow-visible">
          <table className="w-full min-w-[300px] border-collapse text-[11px]">
            <thead>
              <tr className="bg-slate-200/90 border-y border-slate-500 text-black font-bold">
                <th className="py-1.5 px-2.5 text-left w-[36%] border-r border-dashed border-slate-400">
                  Test Name
                </th>
                <th className="py-1.5 px-2.5 text-center w-[50%] border-r border-dashed border-slate-400">
                  Result
                </th>
                <th className="py-1.5 px-2 text-center w-[14%]">Sig.</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-b border-slate-300">
                  <td className="py-1.5 px-2.5 text-left font-medium border-r border-dashed border-slate-300">
                    {item.testName}
                  </td>
                  <td className="py-1.5 px-2.5 text-center font-mono font-bold border-r border-dashed border-slate-300">
                    {item.resultValue}
                  </td>
                  <td className="py-1.5 px-2 text-center" />
                </tr>
              ))}
            </tbody>
          </table>
          </div>

          {/* Signature Footer */}
          <div className="flex items-center justify-between pt-5 px-4 sm:px-8 print:px-8 text-xs font-bold text-black" dir="rtl">
            <span>مسئول العينات</span>
            <span>موظف الاستقبال</span>
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* 2. REAL-LAB PATIENT ENVELOPE (ظرف المريض)                         */}
      {/* ================================================================= */}
      {showEnvelope && (
        <section
          dir="ltr"
          className="bg-white border border-slate-800 print:border print:border-slate-800 rounded-2xl print:rounded-none p-5 sm:p-6 print:p-5 text-black shadow-light-glass print:shadow-none break-inside-avoid"
        >
          {/* Envelope Header */}
          {showEnvHeaderFooter ? (
            <div className="flex flex-col-reverse sm:flex-row print:flex-row items-stretch sm:items-center print:items-center justify-between gap-3 sm:gap-4 border-b-2 border-black pb-3 mb-5">
              <div className="text-center sm:text-left print:text-left min-w-0">
                <div className="text-xs font-bold text-slate-600">Clinical Laboratory</div>
                <div className="text-base sm:text-lg font-black text-black leading-tight uppercase">
                  {labInfo.nameEn}
                </div>
                <div className="text-[11px] font-semibold text-slate-600">
                  For Medical Clinical Laboratory
                </div>
              </div>
              <div className="text-center sm:text-right print:text-right min-w-0" dir="rtl">
                <div className="text-lg sm:text-xl font-black text-black font-arabic leading-tight">
                  {labInfo.nameAr}
                </div>
                {labInfo.director && (
                  <div className="text-xs font-bold text-slate-700 mt-0.5">{labInfo.director}</div>
                )}
              </div>
            </div>
          ) : (
            <div className="h-12" />
          )}

          {/* Envelope Center Data */}
          <div className="grid grid-cols-1 sm:grid-cols-12 print:grid-cols-12 items-center gap-4 py-3">
            {/* Left Side: Barcode & Date */}
            <div className="sm:col-span-5 print:col-span-5 space-y-3">
              {showEnvBarcode && (
                <div className="flex items-center justify-center sm:justify-start print:justify-start gap-2">
                  <div className="w-[155px] flex flex-col items-center">
                    <div
                      className="w-full h-[36px] overflow-hidden"
                      dangerouslySetInnerHTML={{ __html: orderMeta.barcodeSvg }}
                    />
                    <div className="font-mono font-bold text-[10px] tracking-wider leading-none mt-0.5">
                      {orderMeta.scanCode}
                    </div>
                  </div>
                  <span className="font-arabic font-bold text-xs shrink-0"><bdi dir="rtl">الكود:</bdi></span>
                </div>
              )}

              {showEnvDate && (
                <div className="flex items-center justify-center sm:justify-start print:justify-start gap-2 text-xs font-bold">
                  <span className="font-mono whitespace-nowrap">
                    {orderMeta.dateStr} {orderMeta.timeStr}
                  </span>
                  <span className="font-arabic shrink-0"><bdi dir="rtl">التاريخ:</bdi></span>
                </div>
              )}
            </div>

            {/* Right Side: Patient Arabic Name & Referral */}
            <div className="sm:col-span-7 print:col-span-7 text-right space-y-3 border-t sm:border-t-0 print:border-t-0 pt-3 sm:pt-0 print:pt-0 border-slate-200" dir="rtl">
              {showEnvName && (
                <div className="text-sm font-bold flex items-baseline gap-2">
                  <span className="font-arabic text-slate-700 w-16 sm:w-24 print:w-24 shrink-0">الاسم :</span>
                  <span className="font-arabic text-base font-black text-black leading-snug">
                    {orderMeta.patientArabicTitleName}
                  </span>
                </div>
              )}

              {showEnvReferral && (
                <div className="text-sm font-bold flex items-baseline gap-2">
                  <span className="font-arabic text-slate-700 w-16 sm:w-24 print:w-24 shrink-0">القسم :</span>
                  <span className="font-arabic text-sm font-bold text-black">
                    {orderMeta.department || orderMeta.referredBy}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Envelope Footer */}
          {showEnvHeaderFooter && (
            <div className="border-t-2 border-black pt-2 mt-5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-800">
              <div className="flex flex-wrap items-center gap-4">
                {labInfo.email && <span>E-mail: {labInfo.email}</span>}
                <span>Tel: {labInfo.phone}</span>
              </div>
              <div dir="rtl" className="font-arabic">
                {labInfo.address}
              </div>
            </div>
          )}
        </section>
      )}
      </div>
    </div>
  );
}
