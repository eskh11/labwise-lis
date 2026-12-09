import React from 'react';
import { extractDailyOrderNumber } from '@/lib/reportHelpers';

interface ReportHeaderSectionProps {
  order: any;
  settingsMap: Record<string, string>;
  showOrderStatus?: boolean;
}

export default function ReportHeaderSection({
  order,
  settingsMap,
  showOrderStatus = false,
}: ReportHeaderSectionProps) {
  const patient = order.patient;
  const dailyNum = extractDailyOrderNumber(order.orderNumber);
  const createdAt = new Date(order.createdAt);
  const formattedDate = showOrderStatus
    ? createdAt.toLocaleDateString('en-GB')
    : createdAt.toLocaleDateString();
  const formattedTime = createdAt.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="space-y-4 print:space-y-2.5">
      {/* Lab Masthead (Note: intentionally div, not <header>, so globals.css print rule never hides it) */}
      <div className="report-pdf-masthead border-b-2 border-slate-900 pb-3 print:pb-2 flex flex-col sm:flex-row print:flex-row justify-between items-start gap-2.5 sm:gap-4 print:gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl sm:text-2xl print:text-xl font-black text-slate-900 font-arabic leading-snug">
            {settingsMap['lab_name_ar'] || 'معمل مستشفي العبور للتحاليل الطبية'}
          </h1>
          <h2 className="text-xs sm:text-sm print:text-xs font-bold tracking-wider text-teal-800 uppercase mt-0.5">
            {settingsMap['lab_name_en'] || 'El-Obour Hospital Laboratory'}
          </h2>
          <p className="text-[11px] print:text-[10px] text-slate-500 mt-0.5">
            Automated Clinical Pathology • Microbiology • Endocrinology • Blood Bank
          </p>
        </div>

        <div className="report-pdf-masthead-meta text-left sm:text-right print:text-right text-xs print:text-[11px] text-slate-500 space-y-0.5 min-w-0 sm:shrink-0 print:shrink print:max-w-[40%]">
          <div className="font-bold text-slate-800">
            {settingsMap['lab_director'] || 'Dr. Consultant Pathologist'}
          </div>
          <div>{settingsMap['lab_address'] || 'El-Obour City, Cairo, Egypt'}</div>
          <div className="font-mono">{settingsMap['lab_phone'] || '+20 100 000 0000'}</div>
        </div>
      </div>

      {/* Patient Demographics Box */}
      <div className="report-pdf-demographics border border-slate-300 rounded-lg p-3 print:p-2 bg-slate-50/70 grid grid-cols-1 min-[440px]:grid-cols-2 sm:grid-cols-4 print:grid-cols-4 gap-3 print:gap-2 text-xs print:text-[11px]">
        <div className="text-left min-w-0 break-words">
          <span className="text-slate-500 block text-[11px]">
            اسم المريض / Patient Name:
          </span>
          {patient.nameAr ? (
            <>
              <strong className="text-base sm:text-lg font-extrabold text-slate-950 font-arabic leading-snug block mt-0.5 text-left">
                {patient.nameAr}
              </strong>
              <span className="text-[11px] font-medium text-slate-500 block mt-0.5">
                {patient.name}
              </span>
            </>
          ) : (
            <strong className="text-base font-extrabold text-slate-950 block mt-0.5">
              {patient.name}
            </strong>
          )}
          {patient.department && (
            <span className="text-teal-800 font-semibold block text-[11px] mt-0.5">
              القسم: {patient.department}
            </span>
          )}
        </div>

        <div className="min-w-0 break-words">
          <span className="text-slate-500 block text-[11px]">Patient ID / Age / Sex:</span>
          <strong className="text-slate-800 block mt-0.5">
            {patient.patientCode} • {patient.ageYears ? `${patient.ageYears} Y` : '—'} •{' '}
            <span className="capitalize">{patient.gender}</span>
          </strong>
          <span className="block text-red-700 font-bold mt-0.5">
            Blood: {patient.bloodGroup || '—'}
          </span>
          {patient.insuranceNumber && (
            <span className="text-amber-800 block text-[11px] mt-0.5">
              <span>تأمين:</span>{' '}
              <span className="font-mono font-semibold">{patient.insuranceNumber}</span>
            </span>
          )}
        </div>

        <div className="min-w-0 break-words">
          <span className="text-slate-500 block text-[11px]">Order # & Date:</span>
          <strong className="text-teal-800 flex flex-wrap items-center gap-1.5 mt-0.5 leading-normal">
            <span className="report-pdf-badge inline-flex items-center justify-center bg-teal-600 text-white px-2 py-0.5 leading-tight rounded text-[11px] font-black font-sans">
              #{dailyNum}
            </span>
            <span className="font-mono leading-tight">{order.orderNumber}</span>
          </strong>
          <span className="text-slate-600 block mt-0.5">
            {formattedDate} {formattedTime}
          </span>
          {showOrderStatus && (
            <span className="text-[11px] text-slate-400 font-mono block uppercase">
              Priority: {order.priority}
            </span>
          )}
        </div>

        <div className="min-w-0 break-words">
          <span className="text-slate-500 block text-[11px]">
            {showOrderStatus ? 'Referring Doctor:' : 'Referring Doctor / Clinic:'}
          </span>
          <strong className="text-slate-800 block mt-0.5">
            {order.referralDoctor
              ? order.referralDoctor.name
              : showOrderStatus
              ? 'Internal Hospital Ward'
              : patient.department || 'Self-Referral'}
          </strong>
          {showOrderStatus ? (
            <span className="text-emerald-700 font-bold block mt-0.5">
              ● Status: {String(order.status || '').toUpperCase()}
            </span>
          ) : (
            <span className="text-slate-500 text-[11px] block mt-0.5">
              Specimen: Collected
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
