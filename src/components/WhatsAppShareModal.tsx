'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  Clock,
  Cloud,
  Download,
  MessageCircle,
  Share2,
  X,
  Zap,
} from 'lucide-react';
import { MotionModal, springBouncy } from '@/components/ui/Motion';
import {
  buildSafeReportPdfFilename,
  generateReportPdfBlob,
  triggerBlobDownload,
} from '@/lib/reportPdfClient';

interface Props {
  patientName: string;
  patientNameAr?: string | null;
  patientPhone?: string | null;
  orderNumber: string;
  orderId: string;
  orderDate?: string;
  testNames?: string[];
}

interface DriveShareInfo {
  fileId: string;
  webViewLink: string;
  filename: string;
  uploadedAt?: string;
  permissionWarning?: string | null;
}

export default function WhatsAppShareModal({
  patientName,
  patientNameAr = null,
  patientPhone = '',
  orderNumber,
  orderId,
  orderDate,
  testNames = [],
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [phone, setPhone] = useState(patientPhone || '');
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [googleConnected, setGoogleConnected] = useState<boolean | null>(null);
  const [googleEmail, setGoogleEmail] = useState<string | null>(null);
  const [driveShare, setDriveShare] = useState<DriveShareInfo | null>(null);
  const [autoUploadingInBg, setAutoUploadingInBg] = useState(false);

  const [uploadingDrive, setUploadingDrive] = useState(false);
  const [autoSending, setAutoSending] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [sharingNative, setSharingNative] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const formattedDate = orderDate
    ? new Date(orderDate).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : new Date().toLocaleDateString('en-GB');

  const displayName = (patientNameAr || patientName || 'المريض').trim();

  const buildDefaultMessage = useCallback(
    (driveLink?: string | null) => {
      const testsLine =
        testNames.length > 0 ? `\n🧪 الفحوصات: ${testNames.slice(0, 4).join(' • ')}` : '';

      const deliverySection = driveLink
        ? `\n\n📄 يمكنكم فتح وتحميل التقرير الطبي (PDF) مباشرة من الرابط التالي:\n${driveLink}`
        : `\n\n📎 مرفق لسيادتكم ملف التقرير الطبي (PDF).`;

      return `مرحباً أستاذ/ة ${displayName}،\n\nيسعدنا إبلاغكم بأن نتائج التحاليل الطبية الخاصة بكم في معمل مستشفى العبور أصبحت جاهزة ومعتمدة رسمياً.\n\n📋 رقم الطلب: ${orderNumber}\n📅 تاريخ الفحص: ${formattedDate}${testsLine}${deliverySection}\n\nمع تمنياتنا لكم بدوام الصحة والعافية.\nمعمل مستشفى العبور للتحاليل الطبية`;
    },
    [displayName, formattedDate, orderNumber, testNames]
  );

  const [messageDraft, setMessageDraft] = useState<string>(() => buildDefaultMessage(null));
  const [customEdited, setCustomEdited] = useState(false);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        const probe = new File(['%PDF'], 'probe.pdf', { type: 'application/pdf' });
        if (navigator.canShare?.({ files: [probe] })) {
          setCanNativeShare(true);
        }
      } catch {
        setCanNativeShare(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!customEdited) {
      setMessageDraft(buildDefaultMessage(driveShare?.webViewLink || null));
    }
  }, [buildDefaultMessage, customEdited, driveShare]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKey);

    let active = true;
    const pollStatus = async () => {
      try {
        const res = await fetch(`/api/reports/${encodeURIComponent(orderId)}/share-drive`, {
          cache: 'no-store',
        });
        const data = await res.json();
        if (!active || !res.ok) return;
        setGoogleConnected(Boolean(data.googleConnected));
        setGoogleEmail(data.email || null);
        setAutoUploadingInBg(Boolean(data.inProgress));
        if (data.cachedShare?.webViewLink) {
          setDriveShare(data.cachedShare);
        }
      } catch {
        if (active) setGoogleConnected(false);
      }
    };

    void pollStatus();

    return () => {
      active = false;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, orderId]);

  const formatEgyptianPhone = (p: string) => {
    let clean = p.replace(/[\s\-\(\)]/g, '');
    if (clean.startsWith('01')) {
      clean = '2' + clean;
    } else if (clean.startsWith('+201')) {
      clean = clean.replace('+', '');
    }
    return clean;
  };

  const buildWhatsAppUrl = (text: string) => {
    const targetPhone = formatEgyptianPhone(phone);
    const encoded = encodeURIComponent(text);
    return targetPhone
      ? `https://wa.me/${targetPhone}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
  };

  const getPreferredReportPdf = async (): Promise<{ blob: Blob; filename: string } | null> => {
    const fallbackFilename = buildSafeReportPdfFilename(orderNumber, patientName);
    try {
      const res = await fetch(`/api/reports/${encodeURIComponent(orderId)}/pdf`, {
        cache: 'no-store',
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/pdf')) {
        const blob = await res.blob();
        return { blob, filename: fallbackFilename };
      }
    } catch {
      // Fall back to client-side html2canvas export
    }
    const generated = await generateReportPdfBlob({ orderNumber, patientName });
    return generated ? { blob: generated.blob, filename: generated.filename } : null;
  };

  const uploadPdfToDrive = async (): Promise<DriveShareInfo> => {
    let res = await fetch(`/api/reports/${encodeURIComponent(orderId)}/share-drive`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ autoRender: true }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => null);
      // Only fall back to client PDF upload if headless browser is unavailable (and Google Drive is connected)
      if (!errData?.needsGoogleAuth) {
        const generated = await generateReportPdfBlob({ orderNumber, patientName });
        if (generated) {
          const formData = new FormData();
          formData.append(
            'file',
            new File([generated.blob], generated.filename, { type: 'application/pdf' })
          );
          res = await fetch(`/api/reports/${encodeURIComponent(orderId)}/share-drive`, {
            method: 'POST',
            body: formData,
          });
        } else {
          throw new Error(errData?.error || 'فشل رفع التقرير إلى Google Drive');
        }
      } else {
        throw new Error(errData?.error || 'حساب Google Drive غير مرتبط بعد.');
      }
    }

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || 'فشل رفع التقرير إلى Google Drive');
    }

    const uploadedInfo: DriveShareInfo = {
      fileId: data.fileId,
      webViewLink: data.webViewLink,
      filename: data.filename,
      uploadedAt: data.uploadedAt,
      permissionWarning: data.permissionWarning || null,
    };
    setDriveShare(uploadedInfo);
    setCustomEdited(false);
    return uploadedInfo;
  };

  const handleUploadPdfToDrive = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setUploadingDrive(true);
    try {
      const uploadedInfo = await uploadPdfToDrive();
      setMessageDraft(buildDefaultMessage(uploadedInfo.webViewLink));
      setSuccessMsg(
        uploadedInfo.permissionWarning
          ? `تم رفع الـ PDF على Google Drive (${uploadedInfo.permissionWarning})`
          : 'تم رفع ملف التقرير PDF على Google Drive وإدراج رابط التحميل المباشر في الرسالة!'
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'حدث خطأ أثناء رفع التقرير إلى Google Drive');
    } finally {
      setUploadingDrive(false);
    }
  };

  // Single-click automation: uploads to Google Drive (if needed) and immediately opens WhatsApp with the live link
  const handleOneClickUploadAndSendWhatsApp = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (driveShare?.webViewLink) {
      const finalMsg = customEdited
        ? messageDraft
        : buildDefaultMessage(driveShare.webViewLink);
      window.open(buildWhatsAppUrl(finalMsg), '_blank', 'noopener,noreferrer');
      return;
    }

    // Open target tab synchronously on click so browser popup blockers never block async redirect
    const waWindow = window.open('about:blank', '_blank');
    if (waWindow) {
      try {
        waWindow.document.write(
          '<!doctype html><html dir="rtl"><body style="font-family:sans-serif;display:flex;align-items:center;justify-content:center;gap:10px;height:100vh;color:#0f172a;background:#f8fafc;"><span style="width:18px;height:18px;border:2px solid #2563eb;border-top-color:transparent;border-radius:9999px;display:inline-block;animation:s 0.8s linear infinite;"></span><span>جاري تجهيز ورفع ملف التقرير PDF على Google Drive وفتح واتساب تلقائياً...</span><style>@keyframes s{to{transform:rotate(360deg)}}</style></body></html>'
        );
      } catch {
        // ignore cross-origin restrictions if any
      }
    }

    setAutoSending(true);
    try {
      const uploadedInfo = await uploadPdfToDrive();
      const readyMessage = buildDefaultMessage(uploadedInfo.webViewLink);
      setMessageDraft(readyMessage);
      const waUrl = buildWhatsAppUrl(readyMessage);

      if (waWindow && !waWindow.closed) {
        waWindow.location.href = waUrl;
      } else {
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      }
      setSuccessMsg('تم رفع التقرير تلقائياً على Google Drive وفتح واتساب برابط الملف!');
    } catch (err: any) {
      if (waWindow && !waWindow.closed) {
        waWindow.close();
      }
      setErrorMsg(err?.message || 'تعذر الرفع التلقائي على Google Drive');
    } finally {
      setAutoSending(false);
    }
  };

  const handleDownloadPdfForAttach = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setDownloadingPdf(true);
    try {
      const generated = await getPreferredReportPdf();
      if (!generated) {
        throw new Error('تعذر توليد ملف التقرير PDF');
      }
      triggerBlobDownload(generated.blob, generated.filename);
      setSuccessMsg(
        `تم تنزيل "${generated.filename}" — افتح واتساب وأرفق الملف مباشرة في المحادثة.`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'تعذر تنزيل ملف PDF');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleNativeSharePdf = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setSharingNative(true);
    try {
      const generated = await getPreferredReportPdf();
      if (!generated) {
        throw new Error('تعذر توليد ملف PDF');
      }
      const pdfFile = new File([generated.blob], generated.filename, {
        type: 'application/pdf',
      });
      await navigator.share({
        title: `LabWise Report - ${displayName}`,
        text: messageDraft,
        files: [pdfFile],
      });
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setErrorMsg(err?.message || 'تعذر مشاركة ملف PDF من هذا المتصفح');
      }
    } finally {
      setSharingNative(false);
    }
  };

  const handleSendWhatsApp = () => {
    window.open(buildWhatsAppUrl(messageDraft), '_blank', 'noopener,noreferrer');
  };

  const handleCopyMessage = async () => {
    await navigator.clipboard.writeText(messageDraft);
    setCopiedMsg(true);
    setTimeout(() => setCopiedMsg(false), 2500);
  };

  const handleCopyDriveLink = async () => {
    if (!driveShare?.webViewLink) return;
    await navigator.clipboard.writeText(driveShare.webViewLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  return (
    <>
      <motion.button
        type="button"
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.95 }}
        transition={springBouncy}
        onClick={() => {
          setErrorMsg(null);
          setSuccessMsg(null);
          setIsOpen(true);
        }}
        className="min-h-[42px] sm:min-h-[36px] px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-pill shadow transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
      >
        <MessageCircle className="w-4 h-4 shrink-0" strokeWidth={2} />
        <span>Send WhatsApp</span>
      </motion.button>

      <MotionModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        className="glass-popover-solid rounded-2xl sm:rounded-3xl max-w-xl w-full overflow-hidden"
      >
        <div>
          {/* Modal Header */}
          <div className="bg-emerald-700 text-white p-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <MessageCircle className="w-5 h-5 shrink-0" strokeWidth={2} />
              <div className="min-w-0">
                <h3 className="font-bold text-sm sm:text-base keep-white">Send PDF Report via WhatsApp</h3>
                <p className="text-[11px] sm:text-xs text-emerald-100 font-arabic keep-white">
                  رفع تلقائي للتقرير PDF على Google Drive وإرسال رابطه عبر واتساب
                </p>
              </div>
            </div>
            <motion.button
              type="button"
              aria-label="Close"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => setIsOpen(false)}
              className="w-10 h-10 rounded-full hover:bg-white/10 text-emerald-100 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={2.2} />
            </motion.button>
          </div>

          <div className="p-4 sm:p-6 space-y-4 text-sm" dir="rtl">
            {/* Patient Info Strip */}
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 flex flex-wrap justify-between items-center gap-2 text-xs">
              <div className="min-w-0">
                <span className="text-slate-400 block">اسم المريض:</span>
                <strong className="text-slate-900 text-sm font-arabic break-words">{displayName}</strong>
              </div>
              <div className="text-left shrink-0" dir="ltr">
                <span className="text-slate-400 block">Order Number:</span>
                <strong className="font-mono text-teal-700 font-bold">{orderNumber}</strong>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 font-medium flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" strokeWidth={2} />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" strokeWidth={2.5} />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Step 1: Google Drive PDF Upload Box */}
            <div className="p-3.5 rounded-xl border border-sky-200 bg-sky-50/70 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Cloud className="w-4 h-4 text-sky-600 shrink-0" strokeWidth={2} />
                  <span>رابط Google Drive للتقرير (يعمل للمريض من أي مكان)</span>
                </div>
                {googleConnected === true ? (
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full truncate max-w-full" dir="ltr">
                    {googleEmail || 'Google Drive Linked'}
                  </span>
                ) : googleConnected === false ? (
                  <Link
                    href="/settings?tab=backup"
                    className="inline-flex items-center min-h-[32px] text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full underline whitespace-nowrap"
                  >
                    اربط حساب Google من الإعدادات ←
                  </Link>
                ) : null}
              </div>

              {autoUploadingInBg && !driveShare?.webViewLink && (
                <div className="text-[11px] font-semibold text-sky-700 bg-white border border-sky-200 rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                  <span>جاري الرفع التلقائي من عملية الحفظ الأخيرة...</span>
                </div>
              )}

              {driveShare?.webViewLink ? (
                <div className="bg-white border border-emerald-200 rounded-lg p-2.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-emerald-700 inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
                      <span>رابط الـ PDF جاهز ومضاف للرسالة:</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyDriveLink}
                      className="min-h-[36px] text-[11px] font-semibold px-3 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1"
                    >
                      {copiedLink && <Check className="w-3 h-3 text-emerald-600 shrink-0" strokeWidth={2.5} />}
                      <span>{copiedLink ? 'تم نسخ الرابط' : 'نسخ الرابط'}</span>
                    </button>
                  </div>
                  <a
                    href={driveShare.webViewLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    dir="ltr"
                    className="block text-[11px] font-mono text-sky-700 underline truncate"
                  >
                    {driveShare.webViewLink}
                  </a>
                </div>
              ) : (
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  عند حفظ النتائج أو بالضغط على زر الإرسال التلقائي، يتم رفع التقرير PDF على مجلد <strong>LabWise Patient Reports</strong> في Google Drive وإدراج الرابط مباشرة للمريض.
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={uploadingDrive || autoSending || googleConnected === false}
                  onClick={handleUploadPdfToDrive}
                  className="w-full sm:w-auto sm:flex-1 min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Cloud className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                  <span>
                    {uploadingDrive
                      ? 'جاري تجهيز ورفع الـ PDF...'
                      : driveShare?.webViewLink
                      ? 'تحديث الملف على Google Drive'
                      : 'رفع الـ PDF على Drive فقط'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={handleDownloadPdfForAttach}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  title="تنزيل ملف PDF لإرفاقه يدوياً في واتساب ويب"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                  <span>{downloadingPdf ? 'جاري التحميل...' : 'تنزيل PDF لإرفاقه'}</span>
                </button>

                {canNativeShare && (
                  <button
                    type="button"
                    disabled={sharingNative}
                    onClick={handleNativeSharePdf}
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                    <span>{sharingNative ? 'جاري المشاركة...' : 'مشاركة PDF مباشرة'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Recipient Phone Number */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                رقم واتساب المريض (Recipient WhatsApp Number)
              </label>
              <input
                type="text"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 01012345678"
                className="w-full min-h-[44px] px-3 py-2 border rounded-xl text-base sm:text-sm font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            {/* Message Preview */}
            <div>
              <div className="flex justify-between items-center gap-2 mb-1">
                <label className="text-xs font-semibold text-slate-700">
                  معاينة نص الرسالة (قابل للتعديل)
                </label>
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="min-h-[36px] px-2 text-xs text-emerald-600 hover:underline font-semibold cursor-pointer whitespace-nowrap inline-flex items-center gap-1"
                >
                  {copiedMsg && <Check className="w-3 h-3 shrink-0" strokeWidth={2.5} />}
                  <span>{copiedMsg ? 'تم نسخ الرسالة' : 'نسخ النص'}</span>
                </button>
              </div>
              <textarea
                rows={7}
                value={messageDraft}
                onChange={(e) => {
                  setCustomEdited(true);
                  setMessageDraft(e.target.value);
                }}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-xs text-slate-800 leading-relaxed font-sans focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.95 }}
                transition={springBouncy}
                onClick={() => setIsOpen(false)}
                className="min-h-[44px] sm:min-h-[38px] px-4 py-2 border border-slate-200 rounded-pill text-slate-600 hover:bg-slate-50 text-xs font-medium cursor-pointer whitespace-nowrap"
              >
                إغلاق
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.95 }}
                transition={springBouncy}
                onClick={handleSendWhatsApp}
                className="min-h-[44px] sm:min-h-[38px] px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-pill text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                فتح واتساب بالنص الحالي
              </motion.button>
              <motion.button
                type="button"
                disabled={autoSending || uploadingDrive || googleConnected === false}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.95 }}
                transition={springBouncy}
                onClick={handleOneClickUploadAndSendWhatsApp}
                className="min-h-[44px] sm:min-h-[38px] px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-pill text-xs font-bold shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Zap className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                <span>
                  {autoSending
                    ? 'جاري الرفع وفتح واتساب...'
                    : driveShare?.webViewLink
                    ? 'إرسال الرابط على واتساب الآن'
                    : 'رفع PDF لـ Drive وفتح واتساب تلقائياً'}
                </span>
              </motion.button>
            </div>
          </div>
        </div>
      </MotionModal>
    </>
  );
}
