'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ClipboardList, Download, Printer, QrCode, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { springSmooth } from '@/components/ui/Motion';
import {
  buildPatientFollowUpBarcode,
  generateCode128Svg,
  getCode128BarLayout,
} from '@/lib/barcode128';
import { getPatientAgeDisplayEn, isPatientChild } from '@/lib/ageHelper';

export interface FollowUpCardPatient {
  id: string;
  patientCode: string;
  name: string;
  nameAr?: string | null;
  ageYears?: number | null;
  ageValue?: number | null;
  ageUnit?: string | null;
  gender: string;
  createdAt?: string;
}

interface FollowUpCardModalProps {
  patient: FollowUpCardPatient | null;
  onClose: () => void;
}

function formatArabicDisplayTitle(patient: FollowUpCardPatient): string {
  const raw = patient.nameAr?.trim() || patient.name?.trim() || 'مريض';
  if (
    raw.startsWith('السيد') ||
    raw.startsWith('السيدة') ||
    raw.startsWith('الطفل') ||
    raw.startsWith('الطفلة')
  ) {
    return raw;
  }
  const isFemale = patient.gender === 'female';
  const isChild = isPatientChild(patient, 12);
  const prefix = isFemale
    ? isChild
      ? 'الطفلة / '
      : 'السيدة / '
    : isChild
    ? 'الطفل / '
    : 'السيد / ';
  return `${prefix}${raw}`;
}

export default function FollowUpCardModal({ patient, onClose }: FollowUpCardModalProps) {
  const [mounted, setMounted] = useState(false);
  const [widthMm, setWidthMm] = useState(40);
  const [heightMm, setHeightMm] = useState(25);
  const [printMode, setPrintMode] = useState<'thermal' | 'a4'>('thermal');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const raw =
        localStorage.getItem('labwise_barcode_dimensions_v6') ||
        localStorage.getItem('labwise_barcode_dimensions_v5');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.width >= 30 && parsed.width <= 120) setWidthMm(parsed.width);
        if (parsed.height >= 20 && parsed.height <= 100) setHeightMm(parsed.height);
      }
    } catch {
      // ignore localStorage read issues
    }
  }, []);

  if (!patient) return null;

  const followUpCode = buildPatientFollowUpBarcode(patient.patientCode);
  const barcodeSvg = generateCode128Svg(followUpCode, 46, 1, {
    fillContainer: true,
    quietZoneModules: 10,
  });

  const displayNameAr = formatArabicDisplayTitle(patient);
  const genderLabel = patient.gender === 'female' ? 'Female' : 'Male';
  const ageLabel = getPatientAgeDisplayEn(patient);
  const demographics = `${genderLabel} - ${ageLabel}`;
  const dateObj = patient.createdAt ? new Date(patient.createdAt) : new Date();
  const dateText = dateObj.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timeText = dateObj.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  const handlePrintSticker = () => {
    const styleId = 'labwise-followup-card-print-style';
    document.getElementById(styleId)?.remove();

    const style = document.createElement('style');
    style.id = styleId;
    style.textContent =
      printMode === 'thermal'
        ? `
      @media print {
        @page { size: ${widthMm}mm ${heightMm}mm !important; margin: 0 !important; }
        body.print-followup-card-active > *:not(.followup-card-print-layer) { display: none !important; }
        body.print-followup-card-active .followup-card-print-layer {
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          width: ${widthMm}mm !important;
          height: ${heightMm}mm !important;
          padding: 1.5mm 2.5mm !important;
          margin: 0 !important;
          background: #ffffff !important;
          box-sizing: border-box !important;
        }
      }
    `
        : `
      @media print {
        @page { size: A4 portrait !important; margin: 12mm !important; }
        body.print-followup-card-active > *:not(.followup-card-print-layer) { display: none !important; }
        body.print-followup-card-active .followup-card-print-layer {
          display: flex !important;
          align-items: flex-start !important;
          justify-content: flex-start !important;
          padding: 6mm !important;
          background: #ffffff !important;
        }
        body.print-followup-card-active .followup-card-sticker {
          width: ${widthMm}mm !important;
          height: ${heightMm}mm !important;
          padding: 1.5mm 2.5mm !important;
          border: 1.2pt solid #dc2626 !important;
          border-radius: 1.5mm !important;
          box-sizing: border-box !important;
        }
      }
    `;

    document.head.appendChild(style);
    document.body.classList.add('print-followup-card-active');

    const cleanup = () => {
      document.body.classList.remove('print-followup-card-active');
      document.getElementById(styleId)?.remove();
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => {
      window.print();
      setTimeout(cleanup, 1200);
    }, 60);
  };

  const handleDownloadPdf = async () => {
    const { jsPDF } = await import('jspdf');
    const orient = widthMm >= heightMm ? 'landscape' : 'portrait';
    const doc = new jsPDF({
      orientation: orient,
      unit: 'mm',
      format: [widthMm, heightMm],
      compress: false,
    });
    const side = 2.5;
    const usableW = Math.max(20, widthMm - side * 2);

    doc.setDrawColor(220, 38, 38);
    doc.setLineWidth(0.35);
    doc.roundedRect(0.8, 0.8, widthMm - 1.6, heightMm - 1.6, 1.2, 1.2, 'S');

    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.text((patient.name || patient.patientCode).slice(0, 28), widthMm / 2, 4.2, {
      align: 'center',
    });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.5);
    doc.text(`${demographics}  |  ${patient.patientCode}`, widthMm / 2, 6.8, {
      align: 'center',
    });

    const layout = getCode128BarLayout(followUpCode, 1, 10);
    const barY = 8.0;
    const barH = Math.max(7.5, heightMm - 14.5);
    if (layout) {
      const scaleX = usableW / layout.totalWidth;
      doc.setFillColor(0, 0, 0);
      for (const bar of layout.bars) {
        doc.rect(side + bar.x * scaleX, barY, bar.width * scaleX, barH, 'F');
      }
    }

    doc.setFont('courier', 'bold');
    doc.setFontSize(6.8);
    doc.text(followUpCode, widthMm / 2, barY + barH + 2.6, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(4.7);
    doc.text(`${dateText} ${timeText}`, widthMm / 2, barY + barH + 4.7, { align: 'center' });

    doc.save(`LabID-${patient.patientCode}-${followUpCode}.pdf`);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(followUpCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const stickerMarkup = (isPreview: boolean) => (
    <div
      dir="ltr"
      className={`followup-card-sticker bg-white text-black flex flex-col justify-between box-border overflow-hidden ${
        isPreview
          ? 'border-2 border-rose-500 rounded-lg shadow-md px-2.5 py-2'
          : 'w-full h-full border border-rose-600 rounded-[1.5mm]'
      }`}
      style={
        isPreview
          ? {
              width: `${widthMm * 1.75}mm`,
              height: `${heightMm * 1.75}mm`,
            }
          : undefined
      }
    >
      <div className="text-center leading-tight" dir="rtl">
        <div
          className={`font-black text-black truncate ${
            isPreview ? 'text-[14px]' : 'text-[8.5px]'
          }`}
          style={{ fontFamily: 'Tahoma, "Segoe UI", Arial, sans-serif' }}
        >
          {displayNameAr}
        </div>
      </div>

      <div
        className={`flex items-center justify-between font-bold text-slate-900 leading-none ${
          isPreview ? 'text-[10.5px] px-1' : 'text-[6.2px] px-0.5'
        }`}
      >
        <span>{demographics}</span>
        <span className="font-mono text-rose-700">{patient.patientCode}</span>
      </div>

      <div
        className={`w-full flex items-center justify-center bg-white overflow-hidden ${
          isPreview ? 'h-[52px] my-0.5' : 'flex-1 min-h-[26px] my-[1px]'
        }`}
      >
        <div
          className="w-full h-full flex items-center justify-center"
          dangerouslySetInnerHTML={{ __html: barcodeSvg }}
        />
      </div>

      <div className="text-center leading-none space-y-[1px]">
        <div
          className={`font-mono font-black tracking-wider text-black ${
            isPreview ? 'text-[12px]' : 'text-[7px]'
          }`}
        >
          {followUpCode}
        </div>
        <div
          className={`font-sans text-slate-700 font-semibold ${
            isPreview ? 'text-[9px]' : 'text-[5.2px]'
          }`}
        >
          {dateText} &nbsp; {timeText}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {mounted &&
        createPortal(
          <AnimatePresence>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
              }}
              className="fixed inset-0 z-[99999] bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 no-print"
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                initial={{ opacity: 0, scale: 0.94, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 12 }}
                transition={springSmooth}
                dir="rtl"
                className="glass-popover-solid rounded-3xl max-w-lg w-full p-5 sm:p-6 space-y-4 text-slate-800 shadow-2xl"
              >
                <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                      <QrCode className="w-5 h-5" strokeWidth={2} />
                    </span>
                    <div>
                      <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                        Lab ID Barcode — كارت متابعة المريض
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        يُلصق على كارت المعمل لمتابعة التاريخ المرضي وسرعة البحث بالاسكان في الزيارات القادمة
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-8 h-8 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Live Sticker Preview */}
                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 flex flex-col items-center justify-center gap-3">
                  {stickerMarkup(true)}
                  <div className="flex flex-wrap items-center justify-center gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-slate-200 rounded-full font-mono font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>تم النسخ: {followUpCode}</span>
                        </>
                      ) : (
                        <>
                          <ClipboardList className="w-3.5 h-3.5 text-slate-400" />
                          <span>رقم المتابعة: {followUpCode}</span>
                        </>
                      )}
                    </button>
                    <span className="px-2.5 py-1 bg-rose-50 border border-rose-200 text-rose-700 rounded-full font-mono font-bold">
                      كود السجل: {patient.patientCode}
                    </span>
                  </div>
                </div>

                {/* Sticker Size & Mode Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-50 p-3 rounded-2xl border border-slate-200/80">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-slate-600">المقاس:</span>
                    {[
                      { w: 38, h: 25, label: '38×25 مم (RealLab)' },
                      { w: 40, h: 25, label: '40×25 مم' },
                      { w: 50, h: 25, label: '50×25 مم' },
                    ].map((s) => (
                      <button
                        key={s.label}
                        type="button"
                        onClick={() => {
                          setWidthMm(s.w);
                          setHeightMm(s.h);
                        }}
                        className={`px-2.5 py-1 rounded-full font-bold transition cursor-pointer ${
                          widthMm === s.w && heightMm === s.h
                            ? 'bg-rose-600 text-white'
                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1 bg-white p-0.5 rounded-full border border-slate-200">
                    {(['thermal', 'a4'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPrintMode(m)}
                        className={`px-2.5 py-1 rounded-full font-bold cursor-pointer ${
                          printMode === m ? 'bg-slate-800 text-white' : 'text-slate-600'
                        }`}
                      >
                        {m === 'thermal' ? 'حراري' : 'A4'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Print & PDF Buttons */}
                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-200">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    onClick={handleDownloadPdf}
                    className="min-h-[40px] px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>PDF حراري</span>
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    onClick={handlePrintSticker}
                    className="ds-btn-primary min-h-[40px] px-5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>طباعة كارت المتابعة (Lab ID)</span>
                  </motion.button>
                </div>
              </motion.div>
            </motion.div>
          </AnimatePresence>,
          document.body
        )}

      {/* Hidden dedicated print target mounted directly in body via portal */}
      {mounted &&
        createPortal(
          <div className="followup-card-print-layer hidden">{stickerMarkup(false)}</div>,
          document.body
        )}
    </>
  );
}
