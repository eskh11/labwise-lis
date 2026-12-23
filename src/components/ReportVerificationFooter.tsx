import React from 'react';
import QRCodeDisplay from '@/components/QRCodeDisplay';

interface ReportVerificationFooterProps {
  orderId: string;
  orderNumber: string;
  showQrCode?: boolean;
  footerNotes?: string;
  labDirector?: string;
  variant?: 'consultant-line' | 'verified-batch';
  showDoctorSignature?: boolean;
  signatureThanks?: string;
  preprintedPaper?: boolean;
  showFooterNotice?: boolean;
}

export default function ReportVerificationFooter({
  orderId,
  orderNumber,
  showQrCode = false,
  footerNotes,
  labDirector,
  variant = 'consultant-line',
  showDoctorSignature = true,
  signatureThanks = 'Thanks',
  preprintedPaper = false,
  showFooterNotice = true,
}: ReportVerificationFooterProps) {
  const directorDisplay = labDirector || 'Dr. Consultant Pathologist';

  const signatureBlock = !showDoctorSignature ? null : variant === 'verified-batch' ? (
    <div className="flex flex-col items-center sm:items-end print:items-end text-center sm:text-right print:text-right space-y-0.5">
      <div className="text-slate-500 text-xs font-bold">Doctor&apos;s signature:</div>
      <div className="font-bold italic text-slate-900 text-[15px]">{directorDisplay}</div>
      {signatureThanks ? (
        <div className="text-xs font-bold text-slate-700">{signatureThanks}</div>
      ) : null}
    </div>
  ) : (
    <div className="flex flex-col items-center sm:items-end print:items-end text-center sm:text-right print:text-right space-y-0.5">
      <div className="text-xs font-bold text-slate-800">Doctor&apos;s signature:</div>
      <div className="font-bold italic text-slate-900 text-[15px] font-serif">{directorDisplay}</div>
      {signatureThanks ? (
        <div className="text-xs font-bold text-slate-700">{signatureThanks}</div>
      ) : null}
    </div>
  );

  if (preprintedPaper) {
    return (
      <div className="pt-4 flex flex-wrap justify-between items-end gap-4 text-xs">
        {showQrCode ? (
          <div className="inline-flex items-center gap-2 bg-slate-50 print:bg-white border border-slate-200 px-2 py-1.5 rounded-lg">
            <QRCodeDisplay text={`http://localhost:3000/reports/${orderId}`} size={42} />
            <span className="font-mono text-[9px] text-slate-600">{orderNumber}</span>
          </div>
        ) : (
          <div />
        )}
        {signatureBlock}
      </div>
    );
  }

  return (
    <div className="pt-4">
      {/* Upper signature & QR row (ends cleanly at Doctor's signature / Thanks) */}
      <div
        className={`grid grid-cols-1 ${
          showQrCode
            ? 'sm:grid-cols-3 print:grid-cols-3 items-center'
            : showFooterNotice
            ? 'sm:grid-cols-2 print:grid-cols-2 items-end'
            : 'sm:grid-cols-1 print:grid-cols-1 items-end'
        } gap-4 text-xs`}
      >
        {showFooterNotice ? (
          <div className="space-y-0.5 text-left">
            <div className="text-[10px] text-slate-500 font-semibold">Laboratory Notice:</div>
            <p className="text-[10px] text-slate-400 leading-snug">
              {footerNotes ||
                'All tests performed with automated calibrated analyzers. Clinical correlation is recommended.'}
            </p>
          </div>
        ) : showQrCode ? (
          <div />
        ) : null}

        {showQrCode && (
          <div className="flex justify-center">
            <div className="inline-flex items-center gap-2.5 bg-slate-50 print:bg-white border border-slate-200 px-2.5 py-1.5 rounded-xl print:border-slate-300">
              <QRCodeDisplay text={`http://localhost:3000/reports/${orderId}`} size={44} />
              <div className="text-[10px] text-slate-600 leading-tight text-left">
                <strong className="text-slate-900 block font-bold">DIGITAL VERIFICATION</strong>
                <span className="font-arabic text-teal-800 font-semibold block">
                  امسح للتحقق من النتيجة
                </span>
                <span className="font-mono text-slate-500 text-[9px] block">
                  Order: {orderNumber}
                </span>
              </div>
            </div>
          </div>
        )}

        {signatureBlock}
      </div>
    </div>
  );
}
