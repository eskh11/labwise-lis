'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { springBouncy, springSmooth } from '@/components/ui/Motion';
import {
  Camera,
  Check,
  FileText,
  FlaskConical,
  Flashlight,
  Lightbulb,
  Lock,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Tag,
  User,
  X,
  ZoomIn,
} from 'lucide-react';

export interface ScanLookupResponse {
  found: boolean;
  matchType?: 'order_qr' | 'order_barcode' | 'patient';
  scannedCode?: string;
  tubeSuffix?: string | null;
  matchedOrder?: {
    id: string;
    orderNumber: string;
    status: string;
    priority?: string;
    createdAt: string;
    testCount?: number;
  } | null;
  patient?: {
    id: string;
    patientCode: string;
    name: string;
    nameAr?: string | null;
    gender: string;
    ageYears?: number | null;
    insuranceNumber?: string | null;
    phone?: string | null;
    _count?: { orders: number };
    orders?: Array<{ id: string; orderNumber: string; status: string; createdAt: string }>;
  } | null;
  isNationalId?: boolean;
  decoded?: any;
  query?: string;
}

interface MobileCameraScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  /**
   * If provided, parent handles the decoded text + resolved API record directly
   * (e.g. filtering workstation queue or populating patient lookup bar).
   * If omitted, displays a touch-friendly quick-action sheet inside the modal.
   */
  onDetected?: (decodedText: string, resolved: ScanLookupResponse | null) => void;
}

function playScanBeep() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1046, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.14);
  } catch {
    // Ignore audio restriction cleanly
  }
}

export default function MobileCameraScannerModal({
  isOpen,
  onClose,
  title = 'مسح الباركود أو QR بالكاميرا',
  subtitle = 'وجّه كاميرا الموبايل نحو ملصق الأنبوبة (40×25) أو كود QR التقرير',
  onDetected,
}: MobileCameraScannerModalProps) {
  const reactId = useId().replace(/[:]/g, '-');
  const readerElementId = `labwise-cam-reader-${reactId}`;
  const fileReaderElementId = `labwise-file-reader-${reactId}`;

  const [mounted, setMounted] = useState(false);
  const [startingCamera, setStartingCamera] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isInsecureOrigin, setIsInsecureOrigin] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [zoomRange, setZoomRange] = useState<{ min: number; max: number } | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [photoScanning, setPhotoScanning] = useState(false);

  const [resolving, setResolving] = useState(false);
  const [lastScannedText, setLastScannedText] = useState<string | null>(null);
  const [resolvedResult, setResolvedResult] = useState<ScanLookupResponse | null>(null);

  const scannerRef = useRef<any>(null);
  const isRunningRef = useRef(false);
  const handledLockRef = useRef(false);
  const nativeDetectorTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const stopCamera = useCallback(async () => {
    if (nativeDetectorTimerRef.current) {
      clearInterval(nativeDetectorTimerRef.current);
      nativeDetectorTimerRef.current = null;
    }

    const instance = scannerRef.current;
    if (!instance) {
      isRunningRef.current = false;
      setCameraActive(false);
      setTorchSupported(false);
      setTorchEnabled(false);
      setZoomRange(null);
      return;
    }

    try {
      if (isRunningRef.current) {
        await instance.stop();
      }
    } catch {
      // Stop errors on fast unmount can be ignored safely
    }

    try {
      instance.clear();
    } catch {
      // Ignore DOM clear errors
    }

    scannerRef.current = null;
    isRunningRef.current = false;
    setCameraActive(false);
    setTorchSupported(false);
    setTorchEnabled(false);
    setZoomRange(null);
  }, []);

  const handleDecodedValue = useCallback(
    async (decodedText: string) => {
      if (handledLockRef.current) return;
      handledLockRef.current = true;

      playScanBeep();
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(75);
      }

      setLastScannedText(decodedText);
      await stopCamera();

      setResolving(true);
      let resolved: ScanLookupResponse | null = null;
      try {
        const res = await fetch(`/api/patients/lookup?query=${encodeURIComponent(decodedText)}`);
        if (res.ok) {
          resolved = await res.json();
        }
      } catch (err) {
        console.error('Barcode lookup error:', err);
      } finally {
        setResolving(false);
        setResolvedResult(resolved);
      }

      if (onDetected) {
        onDetected(decodedText, resolved);
      }
    },
    [onDetected, stopCamera]
  );

  const startCamera = useCallback(async () => {
    if (typeof window === 'undefined') return;

    handledLockRef.current = false;
    setCameraError(null);
    setLastScannedText(null);
    setResolvedResult(null);

    const secure =
      window.isSecureContext ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';

    setIsInsecureOrigin(!secure);

    if (!secure || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'متصفح الموبايل يمنع تشغيل الكاميرا المباشرة على رابط HTTP غير مشفر. استخدم "التقاط صورة" بالأسفل أو افتح رابط HTTPS (:3443).'
      );
      return;
    }

    setStartingCamera(true);
    await stopCamera();

    try {
      const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import('html5-qrcode');
      const containerEl = document.getElementById(readerElementId);
      if (!containerEl) {
        setStartingCamera(false);
        return;
      }

      const scanner = new Html5Qrcode(readerElementId, {
        verbose: false,
        formatsToSupport: [
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.QR_CODE,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.UPC_A,
          Html5QrcodeSupportedFormats.ITF,
          Html5QrcodeSupportedFormats.CODABAR,
        ],
        experimentalFeatures: {
          useBarCodeDetectorIfSupported: true,
        },
      });
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 15,
          disableFlip: true,
          qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
            const boxWidth = Math.min(360, Math.max(220, Math.floor(viewfinderWidth * 0.9)));
            const boxHeight = Math.min(200, Math.max(120, Math.floor(viewfinderHeight * 0.6)));
            return { width: boxWidth, height: boxHeight };
          },
          videoConstraints: {
            facingMode: 'environment',
            width: { min: 1280, ideal: 1920 },
            height: { min: 720, ideal: 1080 },
          },
        },
        (decodedText: string) => {
          void handleDecodedValue(decodedText);
        },
        () => {
          // Frame without barcode match — normal during scanning
        }
      );

      isRunningRef.current = true;
      setCameraActive(true);

      // Apply continuous autofocus, default 2x zoom for small 40x25mm labels, and check torch
      try {
        const caps = scanner.getRunningTrackCapabilities?.() as Record<string, any> | undefined;
        if (caps) {
          if ('torch' in caps && caps.torch) {
            setTorchSupported(true);
          }

          const trackConstraints: Record<string, any> = {};
          if (Array.isArray(caps.focusMode) && caps.focusMode.includes('continuous')) {
            trackConstraints.focusMode = 'continuous';
          }

          if (
            caps.zoom &&
            typeof caps.zoom.min === 'number' &&
            typeof caps.zoom.max === 'number' &&
            caps.zoom.max > caps.zoom.min
          ) {
            const minZoom = caps.zoom.min;
            const maxZoom = caps.zoom.max;
            const initialZoom = Math.min(maxZoom, Math.max(minZoom, 2));
            setZoomRange({ min: minZoom, max: maxZoom });
            setZoomLevel(initialZoom);
            trackConstraints.zoom = initialZoom;
          }

          if (Object.keys(trackConstraints).length > 0) {
            await scanner.applyVideoConstraints({
              advanced: [trackConstraints],
            } as unknown as MediaTrackConstraints);
          }
        }
      } catch {
        // Advanced track controls not supported on this device — continue safely
      }

      // Parallel full-resolution native BarcodeDetector scan on the raw <video> stream
      // so small 40x25mm Code-128 barcodes scan at 1080p without CSS box downsampling
      if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
        try {
          const BarcodeDetectorCtor = (window as any).BarcodeDetector;
          const nativeDetector = new BarcodeDetectorCtor({
            formats: ['code_128', 'qr_code', 'code_39', 'ean_13', 'ean_8', 'upc_a', 'itf', 'codabar'],
          });

          nativeDetectorTimerRef.current = setInterval(async () => {
            if (handledLockRef.current || !isRunningRef.current) return;
            const videoEl = document.querySelector(`#${readerElementId} video`) as HTMLVideoElement | null;
            if (!videoEl || videoEl.readyState < 2 || videoEl.videoWidth === 0) return;

            try {
              const results = await nativeDetector.detect(videoEl);
              const firstMatch = Array.isArray(results)
                ? results.find((r: any) => typeof r?.rawValue === 'string' && r.rawValue.trim().length > 0)
                : null;
              if (firstMatch?.rawValue) {
                void handleDecodedValue(firstMatch.rawValue.trim());
              }
            } catch {
              // Ignore transient frame decode failures
            }
          }, 140);
        } catch {
          // Native BarcodeDetector format initialization unsupported — Html5Qrcode continues cleanly
        }
      }
    } catch (err: any) {
      const msg = String(err?.message || err || '');
      if (/NotAllowedError|Permission/i.test(msg)) {
        setCameraError('تم رفض إذن الكاميرا في المتصفح. اسمح بالوصول للكاميرا أو استخدم التقاط صورة بالكاميرا بالأسفل.');
      } else if (/NotFoundError|DevicesNotFound/i.test(msg)) {
        setCameraError('لم يتم العثور على كاميرا متاحة على هذا الجهاز.');
      } else {
        setCameraError('تعذر تشغيل البث المباشر للكاميرا. يمكنك استخدام "التقاط صورة" بالأسفل لقراءة الباركود فوراً.');
      }
      await stopCamera();
    } finally {
      setStartingCamera(false);
    }
  }, [handleDecodedValue, readerElementId, stopCamera]);

  useEffect(() => {
    if (!isOpen) {
      void stopCamera();
      setLastScannedText(null);
      setResolvedResult(null);
      setCameraError(null);
      return;
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('labwise:close-mobile-nav'));
    }

    const timer = setTimeout(() => {
      void startCamera();
    }, 180);

    return () => {
      clearTimeout(timer);
      void stopCamera();
    };
  }, [isOpen, startCamera, stopCamera]);

  const handleToggleTorch = async () => {
    const scanner = scannerRef.current;
    if (!scanner || !isRunningRef.current) return;
    const next = !torchEnabled;
    try {
      await scanner.applyVideoConstraints({
        advanced: [{ torch: next }],
      } as unknown as MediaTrackConstraints);
      setTorchEnabled(next);
    } catch {
      setTorchSupported(false);
    }
  };

  const handleZoomChange = async (targetZoom: number) => {
    const scanner = scannerRef.current;
    if (!scanner || !isRunningRef.current || !zoomRange) return;
    const clamped = Math.min(zoomRange.max, Math.max(zoomRange.min, targetZoom));
    try {
      await scanner.applyVideoConstraints({
        advanced: [{ zoom: clamped }],
      } as unknown as MediaTrackConstraints);
      setZoomLevel(clamped);
    } catch {
      // Ignore unsupported zoom transition
    }
  };

  // Works even over plain HTTP on phones/tablets via native camera snapshot
  const handlePhotoScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setPhotoScanning(true);
    setCameraError(null);
    await stopCamera();

    try {
      // Try full-resolution native BarcodeDetector first when supported
      if (typeof window !== 'undefined' && 'BarcodeDetector' in window && typeof createImageBitmap === 'function') {
        try {
          const bitmap = await createImageBitmap(file);
          const detector = new (window as any).BarcodeDetector({
            formats: ['code_128', 'qr_code', 'code_39', 'ean_13', 'ean_8', 'upc_a', 'itf', 'codabar'],
          });
          const nativeResults = await detector.detect(bitmap);
          bitmap.close?.();
          const match = Array.isArray(nativeResults)
            ? nativeResults.find((r: any) => typeof r?.rawValue === 'string' && r.rawValue.trim().length > 0)
            : null;
          if (match?.rawValue) {
            handledLockRef.current = false;
            await handleDecodedValue(match.rawValue.trim());
            return;
          }
        } catch {
          // Fall back cleanly to Html5Qrcode.scanFile below
        }
      }

      const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import('html5-qrcode');
      const fileScanner = new Html5Qrcode(fileReaderElementId, {
        verbose: false,
        formatsToSupport: [
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.QR_CODE,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.UPC_A,
        ],
        experimentalFeatures: {
          useBarCodeDetectorIfSupported: true,
        },
      });
      const decodedText = await fileScanner.scanFile(file, false);
      try {
        fileScanner.clear();
      } catch {
        // Ignore clear errors
      }
      handledLockRef.current = false;
      await handleDecodedValue(decodedText);
    } catch {
      setCameraError(
        'لم يتم التعرف على باركود واضح في الصورة. قرّب الكاميرا قليلاً واضبط الإضاءة ثم حاول مجدداً.'
      );
    } finally {
      setPhotoScanning(false);
    }
  };

  const httpsSwitchUrl =
    typeof window !== 'undefined'
      ? `https://${window.location.hostname}:3443${window.location.pathname}${window.location.search}`
      : '#';

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-[100000] bg-slate-950/60 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <motion.div
            dir="rtl"
            initial={{ opacity: 0, y: 36, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 36, scale: 0.98 }}
            transition={springSmooth}
            className="glass-popover-solid w-full sm:max-w-lg rounded-t-[30px] sm:rounded-[28px] p-4 sm:p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 text-slate-800 max-h-[92dvh] overflow-y-auto shadow-2xl border border-white/80"
          >
            {/* Mobile Drag Handle */}
            <div className="w-12 h-1.5 bg-slate-300/80 rounded-full mx-auto sm:hidden" />

            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl brand-blue-pill text-white flex items-center justify-center text-xl shadow-brand-blue shrink-0">
                  <Camera className="w-5 h-5" strokeWidth={2} />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base text-slate-900 leading-snug">
                    {title}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">{subtitle}</p>
                </div>
              </div>
              <motion.button
                type="button"
                aria-label="Close"
                whileTap={{ scale: 0.9 }}
                transition={springBouncy}
                onClick={onClose}
                className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-base flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={2.2} />
              </motion.button>
            </div>

            {/* Live Scanner Viewport OR Scan Result */}
            {!lastScannedText ? (
              <div className="space-y-3">
                <div className="relative w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 min-h-[240px] flex items-center justify-center">
                  <div id={readerElementId} className="w-full" />
                  <div id={fileReaderElementId} className="hidden" />

                  {startingCamera && (
                    <div className="absolute inset-0 bg-slate-950/80 flex flex-col items-center justify-center text-white gap-2 text-xs font-semibold">
                      <span className="w-7 h-7 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
                      <span>جاري تشغيل الكاميرا الخلفية...</span>
                    </div>
                  )}

                  {!cameraActive && !startingCamera && (
                    <div className="p-5 text-center space-y-3 text-slate-200 max-w-sm">
                      <div className="flex justify-center">
                        <Smartphone className="w-8 h-8 text-blue-300" strokeWidth={1.75} />
                      </div>
                      <p className="text-xs leading-relaxed text-slate-300">
                        {cameraError || 'اضغط بالأسفل للتصوير بالكاميرا أو تفعيل البث المباشر'}
                      </p>
                      {isInsecureOrigin && typeof window !== 'undefined' && (
                        <div className="space-y-2 pt-1">
                          <a
                            href={httpsSwitchUrl}
                            className="inline-flex items-center justify-center gap-2 w-full min-h-[44px] px-4 py-2.5 rounded-full brand-blue-pill text-white keep-white font-bold text-xs shadow-brand-blue"
                          >
                            <Lock className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                            <span>فتح البث المباشر عبر HTTPS (:3443)</span>
                          </a>
                          <a
                            href="/api/mobile-cert"
                            className="inline-flex items-center justify-center gap-2 w-full min-h-[40px] px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-slate-100 border border-white/20 font-semibold text-[11px]"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                            <span>تحميل شهادة الأمان للأندرويد (.crt)</span>
                          </a>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Zoom Presets Bar when Camera Supports Hardware Zoom (helps tiny 40x25 stickers) */}
                {cameraActive && zoomRange && (
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-100/90 border border-slate-200 rounded-2xl px-3 py-2">
                    <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                      <ZoomIn className="w-3.5 h-3.5 shrink-0 text-slate-500" strokeWidth={2} />
                      <span>تقريب العدسة (للملصقات الصغيرة):</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3]
                        .filter((preset) => preset >= zoomRange.min && preset <= zoomRange.max)
                        .map((preset) => {
                          const isActive = Math.abs(zoomLevel - preset) < 0.25;
                          return (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => void handleZoomChange(preset)}
                              className={`min-h-[40px] px-3 rounded-full text-xs font-mono font-bold transition-colors cursor-pointer whitespace-nowrap ${
                                isActive
                                  ? 'brand-blue-pill text-white keep-white shadow-xs'
                                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              {preset}x
                            </button>
                          );
                        })}
                    </div>
                  </div>
                )}

                {/* Touch-Friendly Controls (min-h-[44px]) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={photoScanning}
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white keep-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    <Camera className="w-4 h-4 shrink-0" strokeWidth={2} />
                    <span>{photoScanning ? 'جاري قراءة الصورة...' : 'التقاط صورة بالكاميرا'}</span>
                  </button>

                  {torchSupported ? (
                    <button
                      type="button"
                      onClick={handleToggleTorch}
                      className={`min-h-[46px] px-4 py-2.5 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 border cursor-pointer transition-colors whitespace-nowrap ${
                        torchEnabled
                          ? 'bg-amber-400 text-slate-950 border-amber-500'
                          : 'bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      <Flashlight className="w-4 h-4 shrink-0" strokeWidth={2} />
                      <span>{torchEnabled ? 'إطفاء الفلاش' : 'تشغيل الفلاش'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void startCamera()}
                      disabled={startingCamera}
                      className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw className="w-4 h-4 shrink-0" strokeWidth={2} />
                      <span>إعادة تشغيل الكاميرا</span>
                    </button>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoScan}
                  className="hidden"
                />

                {isInsecureOrigin && (
                  <p className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200/80 rounded-2xl p-3 leading-relaxed">
                    <Lightbulb className="w-3.5 h-3.5 inline-block ml-1 text-amber-500 align-text-bottom" strokeWidth={2} />
                    <strong>ملاحظة للموبايل:</strong> زر <strong>التقاط صورة بالكاميرا</strong> يعمل حتى على{' '}
                    <span className="font-mono">http://</span> العادي. ولتشغيل المسح الفوري المستمر بدون توقف، شغّل{' '}
                    <span className="font-mono text-slate-700">npm run dev:https</span> وافتح المنفذ{' '}
                    <span className="font-mono text-slate-700">3443</span> (أو فعّل الرابط في{' '}
                    <span className="font-mono text-slate-700">chrome://flags</span>).
                  </p>
                )}
              </div>
            ) : (
              /* Scanned Result Touch Card */
              <div className="space-y-3 bg-slate-50/90 border border-slate-200 rounded-2xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-100 px-3 py-1 rounded-full whitespace-nowrap shrink-0">
                    <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
                    <span>تمت القراءة بنجاح</span>
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-700 truncate max-w-[60%]" dir="ltr">
                    {lastScannedText}
                  </span>
                </div>

                {resolving ? (
                  <div className="py-6 text-center text-xs text-slate-500 font-semibold">
                    جاري البحث عن المريض أو العينة في النظام...
                  </div>
                ) : resolvedResult?.found && resolvedResult.patient ? (
                  <div className="space-y-3">
                    <div className="bg-white rounded-2xl p-3.5 border border-slate-200/90 space-y-1">
                      <div className="font-extrabold text-sm text-slate-900">
                        {resolvedResult.patient.nameAr || resolvedResult.patient.name}
                      </div>
                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 font-mono">
                        <span>{resolvedResult.patient.patientCode}</span>
                        {resolvedResult.matchedOrder && (
                          <span className="text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded-full">
                            {resolvedResult.matchedOrder.orderNumber}
                            {resolvedResult.tubeSuffix ? ` (${resolvedResult.tubeSuffix})` : ''}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {resolvedResult.matchedOrder && (
                        <>
                          <Link
                            href={`/workstation/${resolvedResult.matchedOrder.id}`}
                            onClick={onClose}
                            className="min-h-[46px] px-4 py-2.5 rounded-2xl brand-blue-pill text-white keep-white font-bold text-xs flex items-center justify-center gap-2 shadow-brand-blue"
                          >
                            <FlaskConical className="w-4 h-4 shrink-0" strokeWidth={2} />
                            <span>إدخال النتائج</span>
                          </Link>
                          <Link
                            href={`/reports/${resolvedResult.matchedOrder.id}`}
                            onClick={onClose}
                            className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white keep-white font-bold text-xs flex items-center justify-center gap-2"
                          >
                            <FileText className="w-4 h-4 shrink-0" strokeWidth={2} />
                            <span>فتح التقرير</span>
                          </Link>
                          <Link
                            href={`/barcode/${resolvedResult.matchedOrder.id}`}
                            onClick={onClose}
                            className="min-h-[44px] px-4 py-2 rounded-2xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 font-bold text-xs flex items-center justify-center gap-2"
                          >
                            <Tag className="w-4 h-4 shrink-0 text-slate-600" strokeWidth={2} />
                            <span>ملصقات الباركود</span>
                          </Link>
                        </>
                      )}
                      <Link
                        href={`/patients/${resolvedResult.patient.id}`}
                        onClick={onClose}
                        className="min-h-[44px] px-4 py-2 rounded-2xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 font-bold text-xs flex items-center justify-center gap-2"
                      >
                        <User className="w-4 h-4 shrink-0 text-slate-600" strokeWidth={2} />
                        <span>ملف المريض</span>
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-xs text-amber-900">
                    لم يتم العثور على سجل مطابق للكود <strong className="font-mono">{lastScannedText}</strong> في قاعدة البيانات.
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => void startCamera()}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white keep-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Camera className="w-4 h-4 shrink-0" strokeWidth={2} />
                  <span>مسح باركود أو QR آخر</span>
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
