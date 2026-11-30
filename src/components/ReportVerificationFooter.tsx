import React from 'react';
import QRCodeDisplay from '@/components/QRCodeDisplay';

interface ReportVerificationFooterProps {
  orderId: string;
  orderNumber: string;
  showQrCode?: boolean;
  footerNotes?: string;
  labDirector?: string;
  variant?: 'consultant-line' | 'verified-batch';
}

export default function ReportVerificationFooter({
  orderId,
  orderNumber,
  showQrCode = false,
  footerNotes,
  labDirector,
  variant = 'consultant-line',
}: ReportVerificationFooterProps) {
  const signatureBlock =
    variant === 'verified-batch' ? (
      <div className="flex flex-col items-center sm:items-end print:items-end text-center sm:text-right print:text-right space-y-1">
        <div className="text-slate-400 text-[10px]">Verified By / تم الاعتماد بواسطة</div>
        <div className="font-bold text-slate-800 text-sm">
          {labDirector || 'Dr. Consultant Pathologist'}
        </div>
        <div className="text-[10px] text-teal-800 font-semibold">
          Clinical Pathology Consultant
        </div>
      </div>
    ) : (
      <div className="flex flex-col items-center sm:items-end print:items-end text-center sm:text-right print:text-right space-y-1">
        <div className="w-40 border-b border-slate-400 h-7" />
        <div className="font-bold text-slate-800">Consultant Pathologist</div>
        <div className="text-[11px] text-slate-500">معمل مستشفي العبور</div>
      </div>
    );

  return (
    <div
      className={`pt-6 border-t border-slate-200 grid grid-cols-1 ${
        showQrCode ? 'sm:grid-cols-3 print:grid-cols-3 items-center' : 'sm:grid-cols-2 print:grid-cols-2 items-end'
      } gap-6 text-xs`}
    >
      {/* Left Column: Laboratory Notice */}
      <div className="space-y-1 text-left">
        <div className="text-[11px] text-slate-500 font-semibold">Laboratory Notice:</div>
        <p className="text-[11px] text-slate-400 leading-snug">
          {footerNotes ||
            'All tests performed with fully automated calibrated analyzers (Cobas, Sysmex, GEM, Tosoh). Clinical correlation recommended.'}
        </p>
      </div>

      {/* Optional Center Column: Digital Verification QR (disabled while local) */}
      {showQrCode && (
        <div className="flex justify-center">
          <div className="inline-flex items-center gap-2.5 bg-slate-50 border border-slate-200 px-2.5 py-2 rounded-xl print:border-slate-300">
            <QRCodeDisplay
              text={`http://localhost:3000/reports/${orderId}`}
              size={48}
            />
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

      {/* Right Column: Consultant Pathologist Signature */}
      {signatureBlock}
    </div>
  );
}
