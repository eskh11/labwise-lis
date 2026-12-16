import React from 'react';
import { extractDailyOrderNumber } from '@/lib/reportHelpers';
import { generateCode128Svg } from '@/lib/barcode128';
import { getPatientAgeDisplayEn } from '@/lib/ageHelper';
import type { ReportAppearanceOptions } from '@/lib/reportAppearance';

interface ReportHeaderSectionProps {
  order: any;
  settingsMap: Record<string, string>;
  showOrderStatus?: boolean;
  appearance?: Partial<ReportAppearanceOptions>;
}

function formatRealLabDateTime(d: Date): string {
  const datePart = d
    .toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    .replace(/ /g, '-');
  const timePart = d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart} ${timePart}`;
}

export default function ReportHeaderSection({
  order,
  settingsMap,
  showOrderStatus = false,
  appearance,
}: ReportHeaderSectionProps) {
  const patient = order.patient;
  const dailyNum = extractDailyOrderNumber(order.orderNumber);
  const createdAt = new Date(order.createdAt);
  const printedAt = new Date();

  const requestDateText = formatRealLabDateTime(createdAt);
  const printedDateText = formatRealLabDateTime(printedAt);

  const preprintedPaper = Boolean(appearance?.preprintedPaper);
  const preprintedTopMm = appearance?.preprintedTopMm ?? 26;
  const headerSwapped = Boolean(appearance?.headerSwapped);
  const showDepartment = appearance?.showDepartment !== false;
  const showInsurance = appearance?.showInsurance !== false;

  const barcodeCode = String(patient.patientCode || order.orderNumber || '000001');
  const barcodeSvg = generateCode128Svg(barcodeCode, 28, 1, {
    fillContainer: true,
    quietZoneModules: 6,
  });

  const departmentDisplay =
    patient.department?.trim() ||
    order.referralDoctor?.nameAr?.trim() ||
    order.referralDoctor?.name?.trim() ||
    'عيادة العبور';

  const patientNameDisplay = patient.nameAr?.trim() || patient.name?.trim() || '—';
  const ageDisplay = getPatientAgeDisplayEn(patient);
  const ageGenderText = `${ageDisplay} / ${
    patient.gender === 'female' ? 'Female' : 'Male'
  }`;

  // Block A: Patient Name, Age/Sex, Department (replaces Referred By per user request)
  const patientInfoColumn = (
    <div className="space-y-1 min-w-0">
      <div className="grid grid-cols-12 items-center gap-1.5 bg-white">
        <span className="col-span-4 text-[12.5px] print:text-[12px] font-bold text-slate-900 whitespace-nowrap bg-white">
          Patient Name
        </span>
        <div className="col-span-8 border border-slate-500 print:border-slate-700 bg-white px-2.5 py-1 rounded-none text-center min-h-[28px] flex items-center justify-center gap-1.5">
          <strong className="text-sm sm:text-[15px] print:text-[14px] font-extrabold text-slate-950 font-arabic leading-tight truncate bg-white">
            {patientNameDisplay}
          </strong>
        </div>
      </div>

      <div className="grid grid-cols-12 items-center gap-1.5 bg-white">
        <span className="col-span-4 text-[12.5px] print:text-[12px] font-bold text-slate-900 whitespace-nowrap bg-white">
          Age / Sex
        </span>
        <div className="col-span-8 border border-slate-500 print:border-slate-700 bg-white px-2.5 py-1 rounded-none text-center min-h-[26px] flex items-center justify-center gap-2">
          <span className="text-[12.5px] print:text-[12px] font-bold text-slate-900">
            {ageGenderText}
          </span>
          {patient.bloodGroup ? (
            <span className="text-[10px] font-bold text-slate-900 border border-slate-400 bg-white px-1.5">
              {patient.bloodGroup}
            </span>
          ) : null}
        </div>
      </div>

      {showDepartment && (
        <div className="grid grid-cols-12 items-center gap-1.5 bg-white">
          <span className="col-span-4 text-[12.5px] print:text-[12px] font-bold text-slate-900 whitespace-nowrap bg-white">
            القسم / Dept.
          </span>
          <div className="col-span-8 border border-slate-500 print:border-slate-700 bg-white px-2.5 py-1 rounded-none text-center min-h-[26px] flex items-center justify-center">
            <span className="text-[12.5px] print:text-[12px] font-bold text-slate-900 font-arabic truncate">
              {departmentDisplay}
            </span>
          </div>
        </div>
      )}
    </div>
  );

  // Block B: Patient ID + Barcode + Insurance No. beside barcode, Request Date, Printed In
  const orderBarcodeColumn = (
    <div className="space-y-1 min-w-0 bg-white">
      <div className="grid grid-cols-12 items-center gap-1.5 bg-white">
        <div className="col-span-4 text-[12.5px] print:text-[12px] font-bold text-slate-900 leading-tight bg-white">
          <div>Patient ID.</div>
          {showInsurance && patient.insuranceNumber ? (
            <div className="text-[10.5px] font-bold text-slate-800 print:text-slate-900 font-mono truncate">
              تأمين: {patient.insuranceNumber}
            </div>
          ) : (
            <div className="text-[10.5px] font-mono text-slate-800 print:text-slate-900 font-extrabold">
              #{dailyNum}
            </div>
          )}
        </div>
        <div className="col-span-8 flex items-center gap-1.5 min-w-0 bg-white">
          <div className="flex-1 min-w-0 flex flex-col items-center bg-white">
            <div
              className="w-full h-[26px] overflow-hidden bg-white [&>svg]:w-full [&>svg]:h-full"
              dangerouslySetInnerHTML={{ __html: barcodeSvg }}
            />
            <span className="text-[10.5px] font-mono font-bold text-slate-900 leading-none tracking-wider bg-white">
              {barcodeCode} • #{dailyNum}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 items-center gap-1.5 bg-white">
        <span className="col-span-4 text-[12.5px] print:text-[12px] font-bold text-slate-900 whitespace-nowrap bg-white">
          Request Date
        </span>
        <div className="col-span-8 border border-slate-500 print:border-slate-700 bg-white px-2.5 py-1 rounded-none text-center min-h-[26px] flex items-center justify-center">
          <span className="text-[11.5px] print:text-[11px] font-bold font-mono text-slate-900">
            {requestDateText}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-12 items-center gap-1.5 bg-white">
        <span className="col-span-4 text-[12.5px] print:text-[12px] font-bold text-slate-900 whitespace-nowrap bg-white">
          {showOrderStatus ? 'Order / Status' : 'Printed In'}
        </span>
        <div className="col-span-8 border border-slate-500 print:border-slate-700 bg-white px-2.5 py-1 rounded-none text-center min-h-[26px] flex items-center justify-center gap-1.5">
          {showOrderStatus ? (
            <span className="text-[11.5px] font-bold text-emerald-700">
              {order.orderNumber} ({String(order.status || '').toUpperCase()})
            </span>
          ) : (
            <span className="text-[11.5px] print:text-[11px] font-bold font-mono text-slate-900">
              {printedDateText}
            </span>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-2.5 print:space-y-2 bg-white" dir="ltr">
      {/* Lab Masthead OR reserved spacing for Pre-printed Header Paper */}
      {preprintedPaper ? (
        <div
          style={{ height: `${preprintedTopMm}mm` }}
          className="print:block flex items-center justify-center bg-white border border-dashed border-slate-200 rounded print:border-none print:bg-white"
        >
          <span className="no-print text-[10px] text-slate-400">
            مساحة الترويسة المطبوعة ({preprintedTopMm}mm — ورق معمل مطبوع مسبقاً)
          </span>
        </div>
      ) : (
        <div className="report-pdf-masthead bg-white border-b-2 border-slate-900 pb-2.5 print:pb-2 flex flex-col sm:flex-row print:flex-row justify-between items-center gap-2.5">
          <div className="min-w-0 flex-1 text-left">
            <h2 className="text-sm sm:text-base print:text-sm font-black tracking-wide text-slate-900 uppercase">
              {settingsMap['lab_name_en'] || 'El-Obour Hospital Laboratory'}
            </h2>
            <p className="text-[10px] print:text-[9.5px] text-slate-700 print:text-slate-900 font-semibold">
              For Medical Clinical Pathology &amp; Automated Laboratories
            </p>
            <p className="text-[10px] print:text-[9px] text-slate-600 print:text-slate-800 font-mono">
              {settingsMap['lab_phone'] || ''}
              {settingsMap['lab_address'] ? ` • ${settingsMap['lab_address']}` : ''}
            </p>
          </div>

          <div className="min-w-0 flex-1 text-right">
            <h1 className="text-lg sm:text-xl print:text-lg font-black text-slate-900 font-arabic leading-snug">
              {settingsMap['lab_name_ar'] || 'معمل مستشفي العبور للتحاليل الطبية'}
            </h1>
            <div className="text-[11px] print:text-[10px] font-bold text-slate-800 print:text-slate-900 font-arabic">
              {settingsMap['lab_director'] || 'د/ استشاري التحاليل الطبية'}
            </div>
          </div>
        </div>
      )}

      {/* RealLab Dual-Box Patient Strip: Pure White Background with Double Horizontal Borders */}
      <div className="report-pdf-demographics border-y-[3px] border-double border-slate-700 print:border-slate-900 py-2 print:py-1.5 px-1 bg-white print:bg-white grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-x-6 gap-y-1.5">
        {headerSwapped ? (
          <>
            {orderBarcodeColumn}
            {patientInfoColumn}
          </>
        ) : (
          <>
            {patientInfoColumn}
            {orderBarcodeColumn}
          </>
        )}
      </div>
    </div>
  );
}
