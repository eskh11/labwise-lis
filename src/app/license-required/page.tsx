import React from 'react';
import { redirect } from 'next/navigation';
import { KeyRound, RefreshCw, ShieldAlert } from 'lucide-react';
import { verifyLicense } from '@/lib/license';

export const dynamic = 'force-dynamic';

export default function LicenseRequiredPage() {
  const status = verifyLicense();
  if (status.valid) {
    redirect('/');
  }

  return (
    <div
      dir="rtl"
      className="min-h-dvh bg-[#F4F4F4] flex flex-col items-center justify-center py-8 px-4 text-[#0F0F0F] font-arabic"
    >
      <div className="w-full max-w-[640px] bg-white rounded-[28px] border border-[#EEEEEE] shadow-vora-card overflow-hidden">
        <div className="bg-[#DC2626] text-white p-6 sm:p-8 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-6 h-6" strokeWidth={2} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold leading-snug">
              النظام غير مرخّص لهذا الجهاز
            </h1>
            <p dir="ltr" className="text-xs sm:text-sm text-white/85 text-right mt-0.5">
              LabWise LIS — Hardware License Verification Failed
            </p>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-5">
          <div className="p-4 rounded-2xl bg-[#FFEBEB] border border-[#FECACA] text-[#B91C1C] text-sm font-semibold">
            {status.message}
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#404040]">
              <KeyRound className="w-4 h-4 text-[#2953E8]" />
              <span>بصمة هذا الجهاز (Machine ID)</span>
            </div>
            <div
              dir="ltr"
              className="w-full select-all text-center font-mono text-base sm:text-lg font-bold tracking-wider bg-[#F8FAFC] border border-[#CBD5E1] rounded-2xl py-4 px-4 text-[#0F172A]"
            >
              {status.machineId}
            </div>
          </div>

          <div className="space-y-2 text-xs sm:text-sm text-[#4B5563] leading-relaxed bg-[#F9FAFB] border border-[#EEEEEE] rounded-2xl p-4">
            <p className="font-semibold text-[#111827]">خطوات التفعيل:</p>
            <ol className="list-decimal list-inside space-y-1.5">
              <li>أرسل رمز بصمة الجهاز (Machine ID) أعلاه إلى مطوّر النظام.</li>
              <li>
                ضع ملف الترخيص الموقّع (<span dir="ltr" className="font-mono font-semibold">license.lic</span>)
                داخل مجلد البرنامج (<span dir="ltr" className="font-mono">labwise\license.lic</span>).
              </li>
              <li>اضغط زر إعادة التحقق بالأسفل أو أعد تشغيل النظام.</li>
            </ol>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <a
              href="/license-required"
              className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-[18px] bg-[#2953E8] hover:bg-[#1F43C3] text-white font-semibold text-sm transition"
            >
              <RefreshCw className="w-4 h-4" />
              <span>إعادة التحقق من الترخيص</span>
            </a>
          </div>

          <div dir="ltr" className="text-[11px] text-[#9CA3AF] text-center font-mono pt-1">
            Reason: {status.reason}
          </div>
        </div>
      </div>
    </div>
  );
}
