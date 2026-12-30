'use client';

import React, { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import SmartBackButton from '@/components/SmartBackButton';
import { getCode128BarLayout } from '@/lib/barcode128';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import {
  springSmooth,
  StaggerGrid,
  StaggerItem,
} from '@/components/ui/Motion';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  FileText,
  FlaskConical,
  FolderOpen,
  Microscope,
  Printer,
  QrCode,
  Ruler,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Siren,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import FollowUpCardModal from '@/components/FollowUpCardModal';

export interface PreparedTubeLabel {
  id: string;
  tubeName: string;
  specimenType: string;
  capColor: string;
  capHex: string;
  tintClass: string;
  capNameAr: string;
  tests: string;
  testList: string[];
  analyzer: string;
  barcodeSuffix: string;
  barcodeValue: string;
  barcodeScanValue?: string;
  barcodeSvg: string;
  isFileSticker?: boolean;
}

export interface BarcodeOrderSummary {
  orderId: string;
  orderNumber: string;
  dailySeqNumber: number;
  fullArabicName: string;
  patientNameEn: string;
  patientId?: string;
  patientCode: string;
  patientGender?: string;
  patientAgeYears?: number | null;
  patientAgeValue?: number | null;
  patientAgeUnit?: string | null;
  patientCreatedAt?: string;
  followUpBarcode?: string;
  department: string | null;
  demographicsStr: string;
  formattedDateTime: string;
  insuranceDisplay: string;
  priority: string;
}

interface BarcodePrintClientProps {
  orderSummary: BarcodeOrderSummary;
  tubes: PreparedTubeLabel[];
  fileLabel?: PreparedTubeLabel;
  initialWidth?: number;
  initialHeight?: number;
  initialScale?: number;
  initialTopOffset?: number;
  initialSideMargin?: number;
  initialHorizontalOffset?: number;
}

const MM_TO_PX = 3.7795275591;

const PRESET_SIZES = [
  { label: '38 × 25 مم (RealLab)', w: 38, h: 25, s: 100, top: 2.0, side: 2.2, offset: 0 },
  { label: '40 × 25 مم (Safe Zone)', w: 40, h: 25, s: 100, top: 2.0, side: 2.5, offset: 0 },
  { label: '50 × 25 مم', w: 50, h: 25, s: 100, top: 2.0, side: 3.5, offset: 0 },
  { label: '50 × 30 مم', w: 50, h: 30, s: 100, top: 2.0, side: 3.0, offset: 0 },
  { label: '60 × 40 مم', w: 60, h: 40, s: 100, top: 3.0, side: 3.5, offset: 0 },
];

/** Mini 3D-inspired vacutainer tube icon colored by cap type */
function TubeIcon({ capHex }: { capHex: string }) {
  return (
    <div className="relative w-8 h-11 flex flex-col items-center justify-center flex-shrink-0 select-none">
      {/* Colored Rubber Cap */}
      <div
        className="w-6 h-3 rounded-t-md shadow-xs border border-black/15 relative z-10"
        style={{ backgroundColor: capHex }}
      >
        <div className="w-4 h-[2px] bg-white/40 rounded-full mx-auto mt-[2px]" />
      </div>
      {/* Glass Tube Body */}
      <div className="w-5 h-7 rounded-b-full bg-gradient-to-b from-white via-slate-50 to-slate-200/80 border border-slate-300/90 shadow-inner relative overflow-hidden">
        {/* Subtle label stripe inside tube */}
        <div className="mt-1.5 mx-[2px] h-3 bg-white/95 border border-slate-200/80 flex flex-col justify-center gap-[1.5px] px-[2px]">
          <div className="h-[1px] bg-slate-700 w-full" />
          <div className="h-[1px] bg-slate-700 w-3/4" />
          <div className="h-[1px] bg-slate-700 w-full" />
        </div>
        {/* Subtle liquid tint at bottom */}
        <div
          className="absolute bottom-0 inset-x-0 h-1.5 opacity-25"
          style={{ backgroundColor: capHex }}
        />
      </div>
    </div>
  );
}

interface StickerNameFit {
  fontSizePx: number;
  wrap: boolean;
}

interface StickerAdaptiveLayout {
  testFontPx: number;
  testLineHeight: number;
  barHeightPx: number;
}

function estimateWrappedLineCount(
  tokens: string[],
  fallbackText: string,
  innerWidthPx: number,
  fontPx: number
): number {
  const items =
    tokens && tokens.length > 0
      ? tokens
      : String(fallbackText || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
  if (items.length === 0) return 1;

  const charW = fontPx * 0.56;
  const maxLinePx = Math.max(40, innerWidthPx - 4);
  let lines = 1;
  let curPx = 0;

  for (let i = 0; i < items.length; i++) {
    const piece = i < items.length - 1 ? `${items[i]}, ` : items[i];
    const piecePx = piece.length * charW;
    if (piecePx > maxLinePx) {
      if (curPx > 0) {
        lines += 1;
        curPx = 0;
      }
      const span = Math.ceil(piecePx / maxLinePx);
      lines += span - 1;
      curPx = piecePx % maxLinePx || maxLinePx;
    } else if (curPx + piecePx > maxLinePx) {
      lines += 1;
      curPx = piecePx;
    } else {
      curPx += piecePx;
    }
  }
  return lines;
}

function getAdaptiveStickerLayout(
  testsText: string,
  testList: string[],
  widthMm: number,
  heightMm: number,
  topOffsetMm: number,
  sideMarginMm: number
): StickerAdaptiveLayout {
  const trimmed = (testsText || '').trim();
  const count = testList?.length || (trimmed ? trimmed.split(',').length : 0);
  const len = trimmed.length;

  const bottomMarginMm = Math.max(1.0, Math.min(1.5, topOffsetMm > 0 ? topOffsetMm * 0.65 : 1.2));
  const effectiveTopMm = Math.max(1.2, topOffsetMm);
  const innerWidthPx = Math.max(70, (widthMm - Math.max(0, sideMarginMm) * 2) * MM_TO_PX);
  const innerHeightPx = Math.max(58, (heightMm - effectiveTopMm - bottomMarginMm) * MM_TO_PX);
  // Reserve ~29px for top name + demographics + divider + bottom barcode ID row
  const bodyBudgetPx = Math.max(36, innerHeightPx - 29);

  const heightScale = Math.max(1, heightMm / 25);
  const widthBonus = widthMm >= 50 ? 0.6 : 0;

  let maxFontPx: number;
  if (count <= 1 && len <= 18) {
    maxFontPx = Math.min(14.0, 10.6 * heightScale + widthBonus);
  } else if (count <= 2 && len <= 30) {
    maxFontPx = Math.min(13.0, 9.6 * heightScale + widthBonus);
  } else if (count <= 4 && len <= 50) {
    maxFontPx = Math.min(12.0, 8.6 * heightScale + widthBonus);
  } else if (count <= 8 && len <= 85) {
    maxFontPx = Math.min(11.0, 7.9 * heightScale + widthBonus);
  } else {
    maxFontPx = Math.min(10.5, 7.3 * heightScale + widthBonus);
  }

  const minBarPx = heightMm >= 35 ? 28 : heightMm >= 30 ? 24 : 20;
  const maxBarPx = heightMm >= 35 ? 44 : heightMm >= 30 ? 35 : 30;

  for (let fontPx = maxFontPx; fontPx >= 4.3; fontPx -= 0.35) {
    const roundedFont = Math.round(fontPx * 10) / 10;
    const lines = estimateWrappedLineCount(testList, trimmed, innerWidthPx, roundedFont);
    const lineHeight = lines >= 4 ? 1.06 : 1.12;
    const testsHeightPx = lines * roundedFont * lineHeight;
    const remainingPx = bodyBudgetPx - testsHeightPx;
    const minGapPx = lines <= 2 ? 4 : 2;

    if (remainingPx - minGapPx >= minBarPx) {
      const desiredGapPx = lines <= 2 ? 5 : 2.5;
      const barHeightPx = Math.round(
        Math.min(maxBarPx, Math.max(minBarPx, remainingPx - desiredGapPx))
      );
      return {
        testFontPx: roundedFont,
        testLineHeight: lineHeight,
        barHeightPx,
      };
    }
  }

  return {
    testFontPx: 4.1,
    testLineHeight: 1.04,
    barHeightPx: minBarPx,
  };
}

/** Shared pixel-identical label markup for both WYSIWYG Preview and Print Layer */
function ThermalStickerCanvas({
  tube,
  orderSummary,
  nameFit,
  widthMm = 40,
  heightMm = 25,
  topOffsetMm = 2.0,
  sideMarginMm = 3.0,
  isPreview = false,
}: {
  tube: PreparedTubeLabel;
  orderSummary: BarcodeOrderSummary;
  nameFit: StickerNameFit;
  widthMm?: number;
  heightMm?: number;
  topOffsetMm?: number;
  sideMarginMm?: number;
  isPreview?: boolean;
}) {
  if (tube.isFileSticker) {
    return (
      <div
        dir="ltr"
        className={`print-barcode-sticker bg-white text-black font-sans ${
          isPreview
            ? 'border-2 border-amber-500 rounded-[5px] shadow-[0_8px_20px_-6px_rgba(245,158,11,0.28)]'
            : 'print:border print:border-amber-600 print:shadow-none print:m-0 print:rounded-[3px]'
        }`}
      >
        <div className="print-barcode-inner w-full h-full flex flex-col justify-between select-none">
          <div className="w-full text-center pt-0 pb-0" dir="rtl">
            <h3
              className={`font-bold text-black text-center max-w-full py-0 ${
                nameFit.wrap
                  ? 'whitespace-normal leading-[1.12] break-words'
                  : 'whitespace-nowrap leading-[1.22]'
              }`}
              style={{
                fontFamily: 'Tahoma, "Segoe UI", Arial, sans-serif',
                fontSize: `${nameFit.fontSizePx}px`,
              }}
            >
              {orderSummary.fullArabicName}
            </h3>
          </div>

          <div
            dir="ltr"
            className="text-center text-[6.5px] font-sans font-bold text-black leading-none"
          >
            {orderSummary.demographicsStr}
          </div>

          <div
            dir="ltr"
            className="flex-1 min-h-[30px] max-h-[46px] py-[1px] flex justify-center items-stretch w-full overflow-hidden bg-white"
          >
            <div
              className="w-full h-full flex justify-center items-stretch overflow-hidden mx-auto"
              dangerouslySetInnerHTML={{ __html: tube.barcodeSvg }}
            />
          </div>

          <div className="text-center leading-none space-y-[1px] shrink-0">
            <div className="text-[6.8px] font-mono font-black tracking-wide text-black">
              {tube.barcodeScanValue || tube.barcodeValue}
            </div>
            <div className="text-[5.2px] font-sans font-semibold text-slate-800">
              {orderSummary.formattedDateTime} · {tube.barcodeValue}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const adaptive = getAdaptiveStickerLayout(
    tube.tests,
    tube.testList,
    widthMm,
    heightMm,
    topOffsetMm,
    sideMarginMm
  );

  return (
    <div
      dir="ltr"
      className={`print-barcode-sticker bg-white text-black font-sans ${
        isPreview
          ? 'border border-slate-300 rounded-[4px] shadow-[0_8px_20px_-6px_rgba(15,23,42,0.22)]'
          : 'print:border-none print:shadow-none print:m-0 print:rounded-none'
      }`}
    >
      <div className="print-barcode-inner w-full h-full flex flex-col select-none">
        {/* Top Block: Name, Demographics & Divider */}
        <div className="shrink-0">
          <div className="w-full text-center pt-[1px] pb-0" dir="rtl">
            <h3
              className={`font-bold text-black text-center max-w-full py-0 ${
                nameFit.wrap
                  ? 'whitespace-normal leading-[1.12] break-words'
                  : 'whitespace-nowrap leading-[1.2]'
              }`}
              style={{
                fontFamily: 'Tahoma, Arial, sans-serif',
                fontSize: `${nameFit.fontSizePx}px`,
              }}
            >
              {orderSummary.fullArabicName}
            </h3>
          </div>

          <div
            dir="ltr"
            className="flex justify-between items-center gap-1 text-[6.1px] font-bold text-black leading-none px-0.5 tracking-tight"
            style={{ fontFamily: 'Arial, Tahoma, sans-serif' }}
          >
            <span className="truncate min-w-0">
              {orderSummary.demographicsStr}
              {orderSummary.insuranceDisplay &&
              orderSummary.insuranceDisplay !== orderSummary.orderNumber
                ? ` · ${orderSummary.insuranceDisplay}`
                : ''}
            </span>
            <span className="font-mono text-right shrink-0 pr-0.5">
              {orderSummary.formattedDateTime}
            </span>
          </div>

          <div className="border-b-[1px] border-black my-[1px] w-full" />

          {/* Multi-line Wrapped Tests List (responsive font shrinks as test list grows, larger when few) */}
          <div
            dir="ltr"
            className="text-left font-bold text-black whitespace-normal break-words px-0.5"
            style={{
              fontFamily: 'Arial, Tahoma, sans-serif',
              fontSize: `${adaptive.testFontPx}px`,
              lineHeight: adaptive.testLineHeight,
            }}
          >
            {tube.tests}
          </div>
        </div>

        {/* Clean Breathing Gap Between Tests and Barcode (shrinks naturally only when tests fill upper block) */}
        <div className="flex-1 min-h-[2px]" />

        {/* Bottom-Anchored Analyzer-Grade Barcode & ID/Specimen Row */}
        <div className="shrink-0 mt-auto">
          <div
            dir="ltr"
            className="py-[1px] flex justify-center items-stretch w-full overflow-hidden bg-white"
            style={{ height: `${adaptive.barHeightPx}px` }}
          >
            <div
              className="w-full h-full flex justify-center items-stretch overflow-hidden mx-auto"
              dangerouslySetInnerHTML={{ __html: tube.barcodeSvg }}
            />
          </div>

          <div
            dir="ltr"
            className="flex justify-between items-center text-[6.2px] font-bold text-black leading-none px-0.5 gap-1"
            style={{ fontFamily: 'Arial, Tahoma, sans-serif' }}
          >
            <span className="tracking-tight truncate max-w-[74%] text-left">
              {tube.barcodeScanValue && tube.barcodeScanValue !== tube.barcodeValue
                ? `${tube.barcodeScanValue} · ${tube.barcodeValue}`
                : tube.barcodeValue}
            </span>
            <span className="font-black uppercase tracking-normal shrink-0 text-right pr-0.5">
              {tube.specimenType}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function BarcodePrintClient({
  orderSummary,
  tubes,
  fileLabel,
  initialWidth = 40,
  initialHeight = 25,
  initialScale = 100,
  initialTopOffset = 2.0,
  initialSideMargin = 2.5,
  initialHorizontalOffset = 0,
}: BarcodePrintClientProps) {
  // Dimension States (millimeters)
  const [widthMm, setWidthMm] = useState<number>(initialWidth);
  const [heightMm, setHeightMm] = useState<number>(initialHeight);
  const [scalePercent, setScalePercent] = useState<number>(initialScale);
  const [topOffsetMm, setTopOffsetMm] = useState<number>(initialTopOffset);
  const [sideMarginMm, setSideMarginMm] = useState<number>(initialSideMargin);
  const [horizontalOffsetMm, setHorizontalOffsetMm] = useState<number>(initialHorizontalOffset);

  // Studio UI States
  const [printMode, setPrintMode] = useState<'thermal' | 'a4'>('thermal');
  const [previewZoom, setPreviewZoom] = useState<number>(1.6);
  const [selectedIds, setSelectedIds] = useState<string[]>(() => tubes.map((t) => t.id));
  const [singlePrintId, setSinglePrintId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modal & Persistence States
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showZebraGuide, setShowZebraGuide] = useState(false);
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Auto-fit patient Arabic name across both visible preview and hidden print stickers
  const nameMeasurerRef = useRef<HTMLSpanElement>(null);
  const [nameFit, setNameFit] = useState<StickerNameFit>(() => {
    const len = orderSummary.fullArabicName.length;
    if (len <= 22) return { fontSizePx: 9.5, wrap: false };
    if (len <= 28) return { fontSizePx: 8.5, wrap: false };
    if (len <= 36) return { fontSizePx: 7.5, wrap: false };
    return { fontSizePx: 6.8, wrap: false };
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  useLayoutEffect(() => {
    const span = nameMeasurerRef.current;
    const container = span?.parentElement;
    if (!span || !container) return;

    const availablePx = container.clientWidth - 2;
    if (availablePx <= 0) return;

    const candidates = [9.5, 9, 8.5, 8, 7.5, 7, 6.5];
    for (const size of candidates) {
      span.style.fontSize = `${size}px`;
      if (span.getBoundingClientRect().width <= availablePx) {
        setNameFit({ fontSizePx: size, wrap: false });
        return;
      }
    }

    setNameFit({ fontSizePx: 7, wrap: true });
  }, [orderSummary.fullArabicName, widthMm, sideMarginMm]);

  // Load saved custom dimensions from localStorage if present
  useEffect(() => {
    try {
      const saved = localStorage.getItem('labwise_barcode_dimensions_v6');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.width) setWidthMm(parsed.width);
        if (parsed.height) setHeightMm(parsed.height);
        if (parsed.scale) setScalePercent(parsed.scale);
        if (parsed.topOffset !== undefined) setTopOffsetMm(parsed.topOffset);
        if (parsed.sideMargin !== undefined) setSideMarginMm(parsed.sideMargin);
        if (parsed.horizontalOffset !== undefined) setHorizontalOffsetMm(parsed.horizontalOffset);
      }
    } catch (e) {
      console.error('Failed to load barcode dimensions from localStorage', e);
    }
  }, []);

  // Support Escape key for modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showZebraGuide) setShowZebraGuide(false);
        else if (showSettingsModal) setShowSettingsModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showSettingsModal, showZebraGuide]);

  // Trigger single-label print after React commits singlePrintId to the print-only container
  useEffect(() => {
    if (!singlePrintId) return;
    const handleAfterPrint = () => {
      setSinglePrintId(null);
    };
    window.addEventListener('afterprint', handleAfterPrint);
    const printTimer = setTimeout(() => {
      window.print();
    }, 90);
    // Fallback reset in case browser does not fire afterprint consistently
    const cleanupTimer = setTimeout(() => {
      setSinglePrintId(null);
    }, 2000);

    return () => {
      window.removeEventListener('afterprint', handleAfterPrint);
      clearTimeout(printTimer);
      clearTimeout(cleanupTimer);
    };
  }, [singlePrintId]);

  // Inject dynamic CSS rules for WYSIWYG Preview & Thermal / A4 @media print
  useEffect(() => {
    let styleTag = document.getElementById('barcode-custom-dimensions-style') as HTMLStyleElement | null;
    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = 'barcode-custom-dimensions-style';
      document.head.appendChild(styleTag);
    }

    const absOffset = Math.abs(horizontalOffsetMm);
    const leftShift = horizontalOffsetMm > 0 ? `${horizontalOffsetMm}mm` : '0mm';
    const rightShift = horizontalOffsetMm < 0 ? `${absOffset}mm` : '0mm';
    const bottomMarginMm = Math.max(1.0, Math.min(1.5, topOffsetMm > 0 ? topOffsetMm * 0.65 : 1.2));
    const effectiveTopMm = Math.max(1.2, topOffsetMm);
    const scaleFactor = scalePercent / 100;

    document.documentElement.style.setProperty('--sticker-width', `${widthMm}mm`);
    document.documentElement.style.setProperty('--sticker-height', `${heightMm}mm`);
    document.documentElement.style.setProperty('--sticker-scale', `${scaleFactor}`);
    document.documentElement.style.setProperty('--sticker-top-offset', `${topOffsetMm}mm`);
    document.documentElement.style.setProperty('--sticker-bottom-margin', `${bottomMarginMm}mm`);
    document.documentElement.style.setProperty('--sticker-side-margin', `${sideMarginMm}mm`);
    document.documentElement.style.setProperty('--sticker-horizontal-offset', `${horizontalOffsetMm}mm`);
    document.documentElement.style.setProperty('--sticker-horizontal-offset-abs', `${absOffset}mm`);
    document.documentElement.style.setProperty('--sticker-horizontal-offset-left', leftShift);
    document.documentElement.style.setProperty('--sticker-horizontal-offset-right', rightShift);

    if (printMode === 'a4') {
      document.body.classList.add('print-a4-sheet');
      document.body.classList.remove('print-thermal-roll');
    } else {
      document.body.classList.add('print-thermal-roll');
      document.body.classList.remove('print-a4-sheet');
    }

    // Screen preview always stays centered (offset = 0) even when hardware printer offset compensates physical roll drift
    const buildInnerCss = (offsetMm: number) => `
      width: 100% !important;
      height: 100% !important;
      flex-shrink: 0 !important;
      box-sizing: border-box !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: space-between !important;
      transform: translateX(${offsetMm}mm) scale(${scaleFactor}) !important;
      transform-origin: center center !important;
      zoom: 1 !important;
    `;
    const previewInnerCss = buildInnerCss(0);
    const printInnerCss = buildInnerCss(horizontalOffsetMm);

    const thermalPrintRules = `
        @page {
          size: ${widthMm}mm ${heightMm}mm !important;
          margin: 0 !important;
        }
        html, body, html.light, html.light body, .light-mode-canvas {
          width: ${widthMm}mm !important;
          height: auto !important;
          min-height: 0 !important;
          max-height: none !important;
          margin: 0 !important;
          padding: 0 !important;
          background: #ffffff !important;
          background-color: #ffffff !important;
          background-image: none !important;
          overflow: visible !important;
          display: block !important;
          float: none !important;
        }
        main {
          margin: 0 !important;
          padding: 0 !important;
          overflow: visible !important;
          width: ${widthMm}mm !important;
          max-width: ${widthMm}mm !important;
          height: auto !important;
          min-height: 0 !important;
          display: block !important;
          float: none !important;
        }
        .print-only-stickers.print-barcode-container {
          display: block !important;
          width: ${widthMm}mm !important;
          margin: 0 !important;
          padding: 0 !important;
          overflow: visible !important;
          float: none !important;
        }
        .print-only-stickers .print-barcode-sticker {
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          direction: ltr !important;
          width: ${widthMm}mm !important;
          height: ${heightMm}mm !important;
          max-height: ${heightMm}mm !important;
          min-height: ${heightMm}mm !important;
          box-sizing: border-box !important;
          overflow: hidden !important;
          margin: 0 !important;
          padding: ${topOffsetMm}mm ${sideMarginMm}mm ${bottomMarginMm}mm ${sideMarginMm}mm !important;
          border: none !important;
          border-radius: 0 !important;
          box-shadow: none !important;
          page-break-after: always !important;
          break-after: page !important;
          page-break-inside: avoid !important;
          break-inside: avoid !important;
        }
        .print-only-stickers .print-barcode-sticker:last-child {
          page-break-after: avoid !important;
          break-after: avoid !important;
        }
    `;

    const a4PrintRules = `
        @page {
          size: A4 portrait !important;
          margin: 8mm !important;
        }
        html, body, html.light, html.light body, .light-mode-canvas, main {
          width: 100% !important;
          max-width: 100% !important;
          height: auto !important;
          margin: 0 !important;
          padding: 0 !important;
          background: #ffffff !important;
          background-color: #ffffff !important;
          background-image: none !important;
          display: block !important;
        }
        .print-only-stickers.print-barcode-container {
          display: flex !important;
          flex-wrap: wrap !important;
          gap: 5mm !important;
          width: 100% !important;
          margin: 0 !important;
          padding: 4mm !important;
          align-items: flex-start !important;
        }
        .print-only-stickers .print-barcode-sticker {
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          direction: ltr !important;
          width: ${widthMm}mm !important;
          height: ${heightMm}mm !important;
          max-height: ${heightMm}mm !important;
          min-height: ${heightMm}mm !important;
          box-sizing: border-box !important;
          overflow: hidden !important;
          margin: 0 !important;
          padding: ${topOffsetMm}mm ${sideMarginMm}mm ${bottomMarginMm}mm ${sideMarginMm}mm !important;
          border: 1px dashed #cbd5e1 !important;
          border-radius: 1mm !important;
          box-shadow: none !important;
          page-break-after: auto !important;
          break-after: auto !important;
          page-break-inside: avoid !important;
          break-inside: avoid !important;
        }
    `;

    styleTag.textContent = `
      .print-only-stickers {
        display: none !important;
      }
      .print-barcode-sticker {
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        direction: ltr !important;
        width: ${widthMm}mm !important;
        height: ${heightMm}mm !important;
        max-height: ${heightMm}mm !important;
        min-height: ${heightMm}mm !important;
        box-sizing: border-box !important;
        overflow: hidden !important;
        font-family: Arial, Tahoma, sans-serif !important;
        color: #000000 !important;
        padding: ${effectiveTopMm}mm ${sideMarginMm}mm ${bottomMarginMm}mm ${sideMarginMm}mm !important;
      }
      .print-barcode-sticker *,
      .print-only-stickers .print-barcode-sticker * {
        -webkit-font-smoothing: none !important;
        text-rendering: geometricPrecision !important;
      }
      .print-barcode-inner {
        ${previewInnerCss}
      }
      @media print {
        .no-print,
        .print\\:hidden,
        .barcode-studio-ui,
        .barcode-instructions,
        header,
        nav,
        aside,
        footer {
          display: none !important;
          visibility: hidden !important;
          height: 0 !important;
          max-height: 0 !important;
          overflow: hidden !important;
          margin: 0 !important;
          padding: 0 !important;
          border: none !important;
        }
        ${printMode === 'a4' ? a4PrintRules : thermalPrintRules}
        .print-only-stickers .print-barcode-inner {
          ${printInnerCss}
        }
      }
    `;

    return () => {
      document.getElementById('barcode-custom-dimensions-style')?.remove();
      document.body.classList.remove('print-thermal-roll', 'print-a4-sheet');
    };
  }, [widthMm, heightMm, scalePercent, topOffsetMm, sideMarginMm, horizontalOffsetMm, printMode]);

  const applyPreset = (
    w: number,
    h: number,
    s: number = 100,
    top: number = 2.0,
    side: number = 2.5,
    offset: number = 0
  ) => {
    setWidthMm(w);
    setHeightMm(h);
    setScalePercent(s);
    setTopOffsetMm(top);
    setSideMarginMm(side);
    setHorizontalOffsetMm(offset);
  };

  const handleSaveAsDefault = async () => {
    setIsSaving(true);
    try {
      localStorage.setItem(
        'labwise_barcode_dimensions_v6',
        JSON.stringify({
          width: widthMm,
          height: heightMm,
          scale: scalePercent,
          topOffset: topOffsetMm,
          sideMargin: sideMarginMm,
          horizontalOffset: horizontalOffsetMm,
        })
      );

      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          barcode_label_width: widthMm,
          barcode_label_height: heightMm,
          barcode_label_scale: scalePercent,
          barcode_label_top_offset: topOffsetMm,
          barcode_label_side_margin: sideMarginMm,
          barcode_label_horizontal_offset: horizontalOffsetMm,
        }),
      });

      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 3500);
    } catch (e) {
      console.error('Failed to save barcode settings to DB', e);
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  const handlePrintBatch = () => {
    setSinglePrintId(null);
    setTimeout(() => window.print(), 80);
  };

  const handleDownloadVectorPdf = async (overrideList?: PreparedTubeLabel[]) => {
    const list = overrideList && overrideList.length > 0 ? overrideList : selectedTubes.length > 0 ? selectedTubes : tubes;
    if (list.length === 0) return;

    const { jsPDF } = await import('jspdf');
    const orient = widthMm >= heightMm ? 'landscape' : 'portrait';
    const doc = new jsPDF({
      orientation: orient,
      unit: 'mm',
      format: [widthMm, heightMm],
      compress: false,
    });

    list.forEach((tube, idx) => {
      if (idx > 0) doc.addPage([widthMm, heightMm], orient);

      const scanText = (tube.barcodeScanValue || tube.barcodeValue || '').trim();
      const printableW = Math.max(18, widthMm - sideMarginMm * 2);
      const topY = Math.max(1.2, topOffsetMm);
      const leftX = Math.max(1, sideMarginMm + horizontalOffsetMm);

      if (tube.isFileSticker) {
        doc.setDrawColor(245, 158, 11);
        doc.setLineWidth(0.35);
        doc.roundedRect(0.8, 0.8, widthMm - 1.6, heightMm - 1.6, 1.2, 1.2, 'S');
        doc.setTextColor(0, 0, 0);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.2);
        doc.text((orderSummary.patientNameEn || orderSummary.patientCode).slice(0, 26), leftX + printableW / 2, topY + 2.3, { align: 'center' });
        doc.setFontSize(5.4);
        doc.text(orderSummary.demographicsStr, leftX + printableW / 2, topY + 4.7, { align: 'center' });

        const barAreaH = Math.max(7.0, Math.min(9.5, heightMm * 0.34));
        const barAreaY = heightMm - Math.max(1.8, topOffsetMm) - 4.4 - barAreaH;
        const layout = getCode128BarLayout(scanText, 1, 10);
        if (layout) {
          const scaleX = printableW / layout.totalWidth;
          doc.setFillColor(0, 0, 0);
          for (const bar of layout.bars) {
            doc.rect(leftX + bar.x * scaleX, barAreaY, bar.width * scaleX, barAreaH, 'F');
          }
        }
        doc.setFont('courier', 'bold');
        doc.setFontSize(6.5);
        doc.text(scanText, leftX + printableW / 2, barAreaY + barAreaH + 2.4, { align: 'center' });
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(4.7);
        doc.text(`${orderSummary.formattedDateTime} · ${tube.barcodeValue}`, leftX + printableW / 2, barAreaY + barAreaH + 4.2, { align: 'center' });
        return;
      }

      // Header line: Patient Code + Daily Seq + Specimen Tag
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(6.0);
      const headerLeft = `${orderSummary.patientCode} #${String(orderSummary.dailySeqNumber).padStart(3, '0')}`;
      doc.text(headerLeft, leftX, topY + 2.0);

      const tubeTag = `${tube.specimenType || ''}`.trim().slice(0, 18);
      doc.setFontSize(5.4);
      doc.text(tubeTag, leftX + printableW, topY + 2.0, { align: 'right' });

      // Patient English label + demographics
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(5.2);
      const patLine = `${(orderSummary.patientNameEn || orderSummary.patientCode).slice(0, 22)} · ${orderSummary.demographicsStr}`;
      doc.text(patLine, leftX, topY + 4.0);

      // Divider rule
      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(0.2);
      doc.line(leftX, topY + 4.6, leftX + printableW, topY + 4.6);

      // Adaptive wrapped tests list & bottom barcode height: larger when few, compact when many
      const pdfCount = tube.testList?.length || 1;
      const pdfLen = (tube.tests || '').trim().length;
      const bodyAvailMm = Math.max(7.5, heightMm - Math.max(1.8, topOffsetMm) * 2 - 10.6);
      const minPdfBarMm = heightMm >= 35 ? 7.2 : 5.2;
      const maxPdfBarMm = Math.min(11.0, heightMm * 0.34);
      const startPt =
        pdfCount <= 1 && pdfLen <= 18
          ? 8.0
          : pdfCount <= 2 && pdfLen <= 30
          ? 7.1
          : pdfCount <= 4 && pdfLen <= 50
          ? 6.3
          : 5.7;

      let chosenPt = 4.2;
      let chosenWrapped: string[] = doc.splitTextToSize(tube.tests, printableW) as string[];
      let chosenBarMm = minPdfBarMm;

      doc.setFont('helvetica', 'bold');
      for (let pt = startPt; pt >= 4.1; pt -= 0.3) {
        const roundedPt = Math.round(pt * 10) / 10;
        doc.setFontSize(roundedPt);
        const lines = doc.splitTextToSize(tube.tests, printableW) as string[];
        const lineStepMm = roundedPt * 0.352778 * 1.15;
        const testsBlockMm = lines.length * lineStepMm;
        const remMm = bodyAvailMm - testsBlockMm - 1.0;
        if (remMm >= minPdfBarMm) {
          chosenPt = roundedPt;
          chosenWrapped = lines;
          chosenBarMm = Math.min(maxPdfBarMm, Math.max(minPdfBarMm, remMm));
          break;
        }
        chosenWrapped = lines;
      }

      doc.setFontSize(chosenPt);
      doc.text(chosenWrapped.slice(0, 6), leftX, topY + 6.5);

      // Bottom-anchored Code-128 bars leaving clean open space below tests
      const barAreaH = chosenBarMm;
      const barAreaY = heightMm - Math.max(1.8, topOffsetMm) - 3.6 - barAreaH;
      const layout = getCode128BarLayout(scanText, 1, 12);
      if (layout) {
        const scaleX = printableW / layout.totalWidth;
        doc.setFillColor(0, 0, 0);
        for (const bar of layout.bars) {
          doc.rect(
            leftX + bar.x * scaleX,
            barAreaY,
            bar.width * scaleX,
            barAreaH,
            'F'
          );
        }
      }

      // Human-readable barcode + order & specimen footer
      const footerY = barAreaY + barAreaH + 2.4;
      doc.setFont('courier', 'bold');
      doc.setFontSize(6.0);
      doc.text(`${scanText} · ${tube.barcodeValue}`, leftX, footerY);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(5.0);
      doc.text(tube.specimenType || '', leftX + printableW, footerY, { align: 'right' });
    });

    doc.save(`barcode-${orderSummary.orderNumber}-${widthMm}x${heightMm}mm.pdf`);
  };

  const handlePrintSingle = (id: string) => {
    setSinglePrintId(id);
  };

  const toggleTubeSelection = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCopyBarcode = async (id: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const allLabels = useMemo(
    () => [...tubes, ...(fileLabel ? [fileLabel] : [])],
    [tubes, fileLabel]
  );

  const selectedTubes = useMemo(
    () => allLabels.filter((t) => selectedIds.includes(t.id)),
    [allLabels, selectedIds]
  );

  const activePrintTubes = useMemo(() => {
    if (singlePrintId) {
      return allLabels.filter((t) => t.id === singlePrintId);
    }
    return selectedTubes.length > 0 ? selectedTubes : tubes;
  }, [allLabels, tubes, selectedTubes, singlePrintId]);

  const rawPxW = widthMm * MM_TO_PX;
  const rawPxH = heightMm * MM_TO_PX;
  const scaledPxW = Math.round(rawPxW * previewZoom);
  const scaledPxH = Math.round(rawPxH * previewZoom);

  const isStatPriority =
    orderSummary.priority === 'stat' || orderSummary.priority === 'urgent';

  return (
    <div className="w-full print:p-0 print:m-0">
      {/* Offscreen measurer so both visible preview and display:none print stickers share exact auto-fit */}
      <div
        aria-hidden="true"
        dir="rtl"
        className="fixed -top-[9999px] -left-[9999px] pointer-events-none invisible overflow-hidden no-print print:hidden"
        style={{
          width: `${Math.max(16, widthMm - sideMarginMm * 2)}mm`,
        }}
      >
        <span
          ref={nameMeasurerRef}
          className="inline-block font-bold whitespace-nowrap"
          style={{ fontFamily: 'Tahoma, "Segoe UI", Arial, sans-serif' }}
        >
          {orderSummary.fullArabicName}
        </span>
      </div>

      {/* ========================================================= */}
      {/* A. INTERACTIVE SCREEN BARCODE PRINT STUDIO (No-Print)     */}
      {/* ========================================================= */}
      <div className="barcode-studio-ui no-print print:hidden max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 sm:pt-5 pb-16 space-y-4 sm:space-y-5">
        {/* 1. Header & Patient Identity Card */}
        <div className="glass-light-surface rounded-2xl sm:rounded-[28px] p-4 sm:p-5 border border-white/95 shadow-light-glass space-y-4">
          {/* Top Row: Navigation & Primary Actions */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 min-w-0">
              <motion.div whileTap={{ scale: 0.98 }} transition={{ duration: 0.14 }}>
                <SmartBackButton
                  fallbackHref="/workstation"
                  cultureOrderId={orderSummary.orderId}
                  patientId={orderSummary.patientId}
                  className="min-h-[40px] sm:min-h-[36px] px-3.5 py-2 bg-white/90 hover:bg-white text-slate-700 text-xs font-bold rounded-full border border-slate-200/90 transition-colors flex items-center gap-1.5 shadow-2xs whitespace-nowrap"
                >
                  <span>←</span>
                  <span>رجوع</span>
                </SmartBackButton>
              </motion.div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                    طباعة ملصقات الباركود والأنابيب
                  </h1>
                  <span className="bg-blue-50 text-blue-700 border border-blue-200/90 text-xs font-black px-2.5 py-0.5 rounded-full font-mono whitespace-nowrap shrink-0">
                    {tubes.length} {tubes.length === 1 ? 'ملصق' : 'ملصقات'}
                  </span>
                  {isStatPriority && (
                    <span className="inline-flex items-center gap-1 bg-rose-600 text-white keep-white text-[11px] font-black px-2.5 py-0.5 rounded-full shadow-xs animate-pulse whitespace-nowrap shrink-0">
                      <Siren className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                      <span>{orderSummary.priority === 'stat' ? 'طوارئ STAT' : 'مستعجل Urgent'}</span>
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  معاينة واضحة لكل أنبوبة بلون الغطاء والفحوصات المطلوبة قبل الإرسال للطابعة الحرارية أو ورقة A4
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.14 }}
                onClick={() => setShowSettingsModal(true)}
                className="ds-btn-secondary min-h-[40px] sm:min-h-[36px] px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Settings className="w-3.5 h-3.5 shrink-0 text-slate-600" strokeWidth={2} />
                <span>ضبط المقاس ({widthMm}×{heightMm})</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.14 }}
                onClick={() => setShowZebraGuide(true)}
                className="ds-btn-secondary min-h-[40px] sm:min-h-[36px] px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Wrench className="w-3.5 h-3.5 shrink-0 text-blue-600" strokeWidth={2} />
                <span>دليل زيبرا</span>
              </motion.button>

              <motion.div whileTap={{ scale: 0.98 }} transition={{ duration: 0.14 }}>
                <Link
                  href={`/workstation/${orderSummary.orderId}`}
                  className="min-h-[40px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/80 hover:bg-white text-slate-700 border border-slate-200 text-xs font-bold rounded-full transition-colors whitespace-nowrap"
                >
                  <FlaskConical className="w-3.5 h-3.5 shrink-0 text-blue-600" strokeWidth={2} />
                  <span>إدخال النتائج</span>
                </Link>
              </motion.div>

              <motion.div whileTap={{ scale: 0.98 }} transition={{ duration: 0.14 }}>
                <Link
                  href={`/worklists/order/${orderSummary.orderId}`}
                  className="ds-btn-secondary min-h-[40px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-full whitespace-nowrap"
                >
                  <ClipboardList className="w-3.5 h-3.5 shrink-0 text-blue-600" strokeWidth={2} />
                  <span>أمر شغل / ظرف</span>
                </Link>
              </motion.div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.14 }}
                onClick={() => setShowFollowUpModal(true)}
                className="ds-btn-blue-soft min-h-[40px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-full whitespace-nowrap cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5 shrink-0 text-blue-600" strokeWidth={2} />
                <span>كارت المتابعة <bdi dir="ltr">(Lab ID)</bdi></span>
              </motion.button>

              <motion.div whileTap={{ scale: 0.98 }} transition={{ duration: 0.14 }}>
                <Link
                  href={`/reports/${orderSummary.orderId}`}
                  className="min-h-[40px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/80 hover:bg-white text-slate-700 border border-slate-200 text-xs font-bold rounded-full transition-colors whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5 shrink-0 text-slate-600" strokeWidth={2} />
                  <span>التقرير</span>
                </Link>
              </motion.div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.985 }}
                transition={{ duration: 0.14 }}
                onClick={() => handleDownloadVectorPdf()}
                disabled={selectedTubes.length === 0}
                title="تحميل ملصقات PDF دقيقة بالأبعاد الفعلية لطابعات الباركود الحرارية"
                className="w-full sm:w-auto min-h-[42px] sm:min-h-[38px] px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white keep-white font-bold text-xs rounded-full shadow-minimal flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
              >
                <Download className="w-4 h-4 shrink-0" strokeWidth={2} />
                <span>PDF حراري <bdi dir="ltr">(Vector)</bdi></span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.985 }}
                transition={{ duration: 0.14 }}
                onClick={handlePrintBatch}
                disabled={selectedTubes.length === 0}
                className="ds-btn-primary w-full sm:w-auto min-h-[42px] sm:min-h-[38px] px-5 py-2 disabled:opacity-50 keep-white font-bold text-xs rounded-full flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-4 h-4 shrink-0" strokeWidth={2} />
                <span>
                  {selectedTubes.length === tubes.length
                    ? `طباعة كافة الملصقات (${tubes.length})`
                    : `طباعة المحدد (${selectedTubes.length} من ${tubes.length})`}
                </span>
              </motion.button>
            </div>
          </div>

          {/* Patient & Order Context Ribbon */}
          <div className="pt-3 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center justify-center px-3 py-1.5 rounded-2xl brand-blue-pill text-white keep-white font-mono font-black text-sm shadow-xs">
                #{orderSummary.dailySeqNumber}
              </span>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-black text-base text-slate-900 font-arabic">
                    <bdi dir="rtl">{orderSummary.fullArabicName}</bdi>
                  </span>
                  {orderSummary.patientNameEn &&
                    orderSummary.patientNameEn !== orderSummary.fullArabicName && (
                      <span className="text-xs font-semibold text-slate-500">
                        <bdi dir="ltr">({orderSummary.patientNameEn})</bdi>
                      </span>
                    )}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 font-medium mt-0.5">
                  <span className="font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full">
                    {orderSummary.demographicsStr}
                  </span>
                  <span className="font-mono bg-slate-100 px-2 py-0.5 rounded-full">
                    MRN: {orderSummary.patientCode}
                  </span>
                  {orderSummary.department && (
                    <span className="inline-flex items-center gap-1 bg-teal-50 text-teal-800 border border-teal-200/70 px-2 py-0.5 rounded-full font-semibold">
                      <Building2 className="w-3 h-3 shrink-0" strokeWidth={2} />
                      <span>{orderSummary.department}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="bg-white/90 border border-slate-200/80 px-3 py-1.5 rounded-2xl flex items-center gap-1.5 shadow-2xs">
                <span className="text-slate-400">رقم الطلب:</span>
                <span className="font-mono font-black text-slate-800">{orderSummary.orderNumber}</span>
              </div>
              <div className="bg-white/90 border border-slate-200/80 px-3 py-1.5 rounded-2xl flex items-center gap-1.5 shadow-2xs">
                <span className="text-slate-400">الرقم التأميني:</span>
                <span className="font-mono font-bold text-blue-700">{orderSummary.insuranceDisplay}</span>
              </div>
              <div className="bg-white/90 border border-slate-200/80 px-3 py-1.5 rounded-2xl font-mono text-[11px] font-semibold text-slate-600 shadow-2xs inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 shrink-0 text-slate-400" strokeWidth={2} />
                <span>{orderSummary.formattedDateTime}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Quick Calibration, Zoom, Mode & Selection Toolbar */}
        <div className="glass-light-card rounded-[24px] p-3.5 border border-white/90 flex flex-wrap items-center justify-between gap-3">
          {/* Quick Size Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-500 ml-1 inline-flex items-center gap-1">
              <Ruler className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
              <span>مقاس الاستيكر:</span>
            </span>
            {PRESET_SIZES.map((preset) => {
              const active = widthMm === preset.w && heightMm === preset.h;
              return (
                <motion.button
                  key={preset.label}
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  onClick={() =>
                    applyPreset(preset.w, preset.h, preset.s, preset.top, preset.side, preset.offset)
                  }
                  className={`min-h-[38px] sm:min-h-[34px] px-3 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'brand-blue-pill text-white keep-white'
                      : 'bg-white/90 hover:bg-white text-slate-700 border border-slate-200/80'
                  }`}
                >
                  <bdi dir="rtl">{preset.label}</bdi>
                </motion.button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 max-w-full">
            {/* Print Mode Toggle (Thermal vs A4) */}
            <LayoutGroup id="barcode-print-mode">
              <div className="inline-flex items-center bg-slate-100/90 p-1 rounded-full border border-slate-200/80 gap-0.5 max-w-full overflow-x-auto no-scrollbar">
                {[
                  { id: 'thermal' as const, label: 'رول حراري', Icon: Printer },
                  { id: 'a4' as const, label: 'ورقة A4', Icon: FileText },
                ].map((mode) => {
                  const active = printMode === mode.id;
                  const ModeIcon = mode.Icon;
                  return (
                    <motion.button
                      key={mode.id}
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      transition={{ duration: 0.14 }}
                      onClick={() => setPrintMode(mode.id)}
                      className={`relative min-h-[36px] sm:min-h-[28px] px-3 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active ? 'text-white keep-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="barcode-print-mode-pill"
                          transition={springSmooth}
                          className="absolute inset-0 brand-blue-pill rounded-full"
                        />
                      )}
                      <span className="relative z-10 inline-flex items-center gap-1.5">
                        <ModeIcon className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                        <span>{mode.label}</span>
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </LayoutGroup>

            {/* Preview Zoom Toggle */}
            <LayoutGroup id="barcode-preview-zoom">
              <div className="inline-flex items-center bg-slate-100/90 p-1 rounded-full border border-slate-200/80 gap-0.5 max-w-full overflow-x-auto no-scrollbar">
                <span className="text-[10px] font-bold text-slate-500 px-2 whitespace-nowrap shrink-0">معاينة:</span>
                {[
                  { val: 1, label: '1x فعلي' },
                  { val: 1.6, label: '1.6x واضح' },
                  { val: 2, label: '2x مكبر' },
                ].map((z) => {
                  const active = previewZoom === z.val;
                  return (
                    <motion.button
                      key={z.val}
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      transition={{ duration: 0.14 }}
                      onClick={() => setPreviewZoom(z.val)}
                      className={`relative px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active ? 'text-white keep-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="barcode-zoom-pill"
                          transition={springSmooth}
                          className="absolute inset-0 bg-slate-800 rounded-full shadow-xs"
                        />
                      )}
                      <span className="relative z-10">{z.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </LayoutGroup>

            {/* Batch Select All / Deselect */}
            {tubes.length > 1 && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.14 }}
                onClick={() =>
                  setSelectedIds(
                    selectedIds.length === tubes.length ? [] : tubes.map((t) => t.id)
                  )
                }
                className="min-h-[34px] px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-full text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                {selectedIds.length === tubes.length ? (
                  <span className="inline-flex items-center gap-1">
                    <Check className="w-3.5 h-3.5 shrink-0 text-emerald-600" strokeWidth={2.5} />
                    <span>الكل محدد (إلغاء)</span>
                  </span>
                ) : (
                  `تحديد الكل (${tubes.length})`
                )}
              </motion.button>
            )}
          </div>
        </div>

        {/* 3. Crystal-Clear Tube Preview Cards Grid */}
        <StaggerGrid className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
          {tubes.map((tube, idx) => {
            const isSelected = selectedIds.includes(tube.id);
            const isCopied = copiedId === tube.id;

            return (
              <StaggerItem key={tube.id}>
                <div
                  className={`ds-card-interactive rounded-2xl sm:rounded-[26px] overflow-hidden transition-[background-color,border-color,color,box-shadow,transform] ${
                    isSelected
                      ? 'border-slate-300 opacity-100'
                      : 'border-slate-200/80 opacity-65'
                  }`}
                >
                  {/* Colored Top Cap Accent Bar */}
                  <div className="h-1.5 w-full" style={{ backgroundColor: tube.capHex }} />

                  {/* Card Header: Tube Cap Visual, Arabic/English Tube Name, & Print Checkbox */}
                  <div className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-3">
                    <div className="flex items-start sm:items-center gap-3 min-w-0 w-full sm:flex-1">
                      <TubeIcon capHex={tube.capHex} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                          <span className="text-[11px] font-mono font-black text-slate-400 shrink-0">
                            #{idx + 1}
                          </span>
                          <h3 className="font-black text-sm sm:text-base text-slate-900 leading-snug" dir="rtl">
                            {tube.capNameAr}
                          </h3>
                          <span
                            className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border whitespace-nowrap shrink-0 ${tube.tintClass}`}
                          >
                            {tube.specimenType}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs text-slate-500 mt-1">
                          <span className="font-medium">{tube.tubeName}</span>
                          <span className="text-slate-300 hidden sm:inline">•</span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50/80 px-2 py-0.5 rounded-full border border-blue-200/70 whitespace-nowrap">
                            <Microscope className="w-3 h-3 shrink-0" strokeWidth={2} />
                            <span>{tube.analyzer}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Selection Toggle Pill */}
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      transition={{ duration: 0.14 }}
                      onClick={() => toggleTubeSelection(tube.id)}
                      className={`self-start sm:self-auto shrink-0 min-h-[38px] sm:min-h-[36px] px-3.5 py-1.5 rounded-full text-[11px] font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      {isSelected ? (
                        <span className="inline-flex items-center gap-1">
                          <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
                          <span>مشمول للطباعة</span>
                        </span>
                      ) : (
                        '+ تضمين للطباعة'
                      )}
                    </motion.button>
                  </div>

                  {/* WYSIWYG Thermal Backing Preview Stage */}
                  <div
                    className="relative px-4 py-6 border-y border-slate-200/70 overflow-x-auto"
                    style={{
                      backgroundImage:
                        'radial-gradient(rgba(148, 163, 184, 0.28) 1px, transparent 1px)',
                      backgroundSize: '14px 14px',
                      backgroundColor: '#f1f5f9',
                    }}
                  >
                    <div className="w-fit mx-auto flex flex-col items-center">
                      {/* Live Zoomed Thermal Sticker Frame */}
                      <div
                        dir="ltr"
                        className="relative flex-shrink-0"
                        style={{
                          width: `${scaledPxW}px`,
                          height: `${scaledPxH}px`,
                        }}
                      >
                        <div
                          style={{
                            transform: `scale(${previewZoom})`,
                            transformOrigin: 'top left',
                            width: `${widthMm}mm`,
                            height: `${heightMm}mm`,
                          }}
                        >
                          <ThermalStickerCanvas
                            tube={tube}
                            orderSummary={orderSummary}
                            nameFit={nameFit}
                            widthMm={widthMm}
                            heightMm={heightMm}
                            topOffsetMm={topOffsetMm}
                            sideMarginMm={sideMarginMm}
                            isPreview
                          />
                        </div>
                      </div>

                      {/* Subtle Ruler / Calibration Readout below Preview */}
                      <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-[10px] font-mono text-slate-500">
                        <span className="inline-flex items-center gap-1 bg-white/90 px-2 py-0.5 rounded-full border border-slate-200/80 shadow-2xs whitespace-nowrap">
                          <Ruler className="w-3 h-3 shrink-0 text-slate-400" strokeWidth={2} />
                          <span>{widthMm}×{heightMm} مم</span>
                        </span>
                        <span className="inline-flex items-center gap-1 bg-white/90 px-2 py-0.5 rounded-full border border-slate-200/80 shadow-2xs whitespace-nowrap">
                          <Search className="w-3 h-3 shrink-0 text-slate-400" strokeWidth={2} />
                          <span>المحتوى: {scalePercent}%</span>
                        </span>
                        <span
                          className="inline-flex items-center gap-1 bg-white/90 px-2 py-0.5 rounded-full border border-slate-200/80 shadow-2xs whitespace-nowrap"
                          title="إزاحة معايرة الطابعة تُطبّق عند الطباعة فقط لتوسيط الورق الحقيقي مع بقاء المعاينة متمركزة"
                        >
                          <ArrowLeftRight className="w-3 h-3 shrink-0 text-slate-400" strokeWidth={2} />
                          <span>إزاحة الطباعة: {horizontalOffsetMm > 0 ? `+${horizontalOffsetMm}` : horizontalOffsetMm} مم</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer: Un-truncated Test Chips & Single Sticker Actions */}
                  <div className="p-4 space-y-3 bg-white/40">
                    <div>
                      <div className="text-[11px] font-bold text-slate-500 mb-1.5 flex items-center justify-between">
                        <span>التحاليل المطلوبة على هذه الأنبوبة ({tube.testList.length}):</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5" dir="ltr">
                        {tube.testList.map((testName, tIdx) => (
                          <span
                            key={`${tube.id}-test-${tIdx}`}
                            className="px-2.5 py-1 bg-white border border-slate-200/90 text-slate-800 rounded-xl text-xs font-bold shadow-2xs whitespace-nowrap max-w-full truncate"
                            title={testName}
                          >
                            {testName}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-slate-200/60 flex flex-wrap items-center justify-between gap-2">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        transition={{ duration: 0.14 }}
                        onClick={() => handleCopyBarcode(tube.id, tube.barcodeValue)}
                        className="min-h-[38px] px-3 py-1.5 bg-slate-100/90 hover:bg-slate-200/80 text-slate-700 rounded-xl font-mono text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                        title="نسخ كود الباركود"
                      >
                        <span className="inline-flex items-center gap-1">
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 shrink-0 text-emerald-600" strokeWidth={2.5} />
                              <span>تم النسخ:</span>
                            </>
                          ) : (
                            <ClipboardList className="w-3.5 h-3.5 shrink-0 text-slate-500" strokeWidth={2} />
                          )}
                        </span>
                        <span>{tube.barcodeValue}</span>
                      </motion.button>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        transition={{ duration: 0.14 }}
                        onClick={() => handlePrintSingle(tube.id)}
                        className="min-h-[40px] px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white keep-white rounded-full text-xs font-bold shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Printer className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                        <span>طباعة هذا الملصق فقط</span>
                      </motion.button>
                    </div>
                  </div>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerGrid>

        {/* 4. Additional RealLab Labels: Orange File Barcode (ملصق ملف المريض) & Red Lab ID Card Shortcut */}
        {fileLabel && (
          <div className="glass-light-surface rounded-2xl sm:rounded-[28px] p-4 sm:p-5 border border-amber-200/80 shadow-light-glass space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
                  <FolderOpen className="w-5 h-5" strokeWidth={2} />
                </span>
                <div>
                  <h2 className="text-sm sm:text-base font-black text-slate-900">
                    ملصق ملف المريض (File Barcode) &amp; كارت المتابعة
                  </h2>
                  <p className="text-xs text-slate-500">
                    يُلصق باركود الملف على ملف المريض أو الظرف لتسليم النتائج بالباركود، بينما يُطبع باركود المتابعة (Lab ID) لكارت المريض الدائم
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleTubeSelection(fileLabel.id)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                    selectedIds.includes(fileLabel.id)
                      ? 'bg-amber-100 text-amber-900 border-amber-400'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {selectedIds.includes(fileLabel.id) ? '✓ مشمول في طباعة الباتش' : '+ تضمين مع الأنابيب'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Orange File Barcode Preview & Direct Actions */}
              <div className="bg-slate-50/90 border border-amber-200/80 rounded-2xl p-4 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-amber-800 bg-amber-100 border border-amber-200 px-2.5 py-0.5 rounded-full">
                    File Barcode (30...) — تسليم النتائج بالباركود
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-600">
                    {fileLabel.barcodeScanValue}
                  </span>
                </div>

                <div className="flex justify-center py-2 overflow-x-auto">
                  <div
                    dir="ltr"
                    className="relative flex-shrink-0"
                    style={{
                      width: `${scaledPxW}px`,
                      height: `${scaledPxH}px`,
                    }}
                  >
                    <div
                      style={{
                        transform: `scale(${previewZoom})`,
                        transformOrigin: 'top left',
                        width: `${widthMm}mm`,
                        height: `${heightMm}mm`,
                      }}
                    >
                      <ThermalStickerCanvas
                        tube={fileLabel}
                        orderSummary={orderSummary}
                        nameFit={nameFit}
                        widthMm={widthMm}
                        heightMm={heightMm}
                        topOffsetMm={topOffsetMm}
                        sideMarginMm={sideMarginMm}
                        isPreview
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80">
                  <button
                    type="button"
                    onClick={() => handleDownloadVectorPdf([fileLabel])}
                    className="min-h-[38px] px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PDF ملصق الملف</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePrintSingle(fileLabel.id)}
                    className="min-h-[38px] px-4 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>طباعة ملصق الملف فقط</span>
                  </button>
                </div>
              </div>

              {/* Lab ID Follow-Up Card Panel (linked directly to patient record) */}
              <div className="bg-rose-50/40 border border-rose-200/80 rounded-2xl p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-rose-800 bg-rose-100 border border-rose-200 px-2.5 py-0.5 rounded-full">
                      Lab ID Barcode (50...) — كود متابعة التاريخ المرضي
                    </span>
                    <span className="font-mono text-xs font-bold text-rose-700">
                      {orderSummary.followUpBarcode || orderSummary.patientCode}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    هذا الكود ثابت لهذا المريض (<strong className="font-mono">{orderSummary.patientCode}</strong>) عبر جميع الزيارات، ويمكن طباعته ولصقه على كارت المريض من سجل المريض نفسه أو من هنا مباشرة. عند عودة المريض ومسح الكود يظهر ملفه وتاريخه المرضي فوراً.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-rose-200/60">
                  <button
                    type="button"
                    onClick={() => setShowFollowUpModal(true)}
                    className="min-h-[38px] px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>فتح وطباعة كارت المتابعة (Lab ID)</span>
                  </button>
                  {orderSummary.patientId && (
                    <Link
                      href={`/patients/${orderSummary.patientId}`}
                      className="min-h-[38px] px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-full text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <span>فتح سجل المريض ←</span>
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* B. DEDICATED PRINT-ONLY LAYER (Zero Extra Chrome!)        */}
      {/* ========================================================= */}
      <div className="print-only-stickers print-barcode-container">
        {activePrintTubes.map((tube) => (
          <ThermalStickerCanvas
            key={`print-${tube.id}`}
            tube={tube}
            orderSummary={orderSummary}
            nameFit={nameFit}
            widthMm={widthMm}
            heightMm={heightMm}
            topOffsetMm={topOffsetMm}
            sideMarginMm={sideMarginMm}
          />
        ))}
      </div>

      {/* ========================================================= */}
      {/* C. MODAL: BARCODE DIMENSIONS & FINE-TUNING                */}
      {/* ========================================================= */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {showSettingsModal && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={(e) => {
                  if (e.target === e.currentTarget) setShowSettingsModal(false);
                }}
                className="fixed inset-0 bg-slate-900/45 backdrop-blur-[2px] z-[99999] flex items-center justify-center p-4"
              >
                <motion.div
                  role="dialog"
                  aria-modal="true"
                  initial={{ opacity: 0, scale: 0.94, y: 14 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94, y: 14 }}
                  transition={springSmooth}
                  className="glass-popover-solid rounded-2xl sm:rounded-[28px] max-w-2xl w-full p-4 sm:p-6 space-y-4 text-slate-800 max-h-[90dvh] overflow-y-auto"
                >
                  {/* Modal Header */}
                  <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
                    <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-base shrink-0">
                        <Settings className="w-4 h-4" strokeWidth={2} />
                      </span>
                      <span className="truncate">إعدادات مقاس ملصق الباركود (Thermal Label Settings)</span>
                    </div>
                    <motion.button
                      type="button"
                      aria-label="Close"
                      whileTap={{ scale: 0.95 }}
                      transition={{ duration: 0.14 }}
                      onClick={() => setShowSettingsModal(false)}
                      className="text-slate-400 hover:text-slate-800 text-base font-bold w-10 h-10 sm:w-8 sm:h-8 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer transition-colors shrink-0"
                    >
                      <X className="w-4 h-4" strokeWidth={2.2} />
                    </motion.button>
                  </div>

                  {/* Presets Row */}
                  <div className="space-y-1.5 bg-slate-50/80 p-3 rounded-2xl border border-slate-200/80">
                    <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5 shrink-0 text-blue-600" strokeWidth={2} />
                      <span>مقاسات سريعة جاهزة:</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {PRESET_SIZES.map((preset) => {
                        const isActive = widthMm === preset.w && heightMm === preset.h;
                        return (
                          <motion.button
                            key={preset.label}
                            type="button"
                            whileTap={{ scale: 0.98 }}
                            transition={{ duration: 0.14 }}
                            onClick={() =>
                              applyPreset(
                                preset.w,
                                preset.h,
                                preset.s,
                                preset.top,
                                preset.side,
                                preset.offset
                              )
                            }
                            className={`px-3 py-1.5 text-xs font-bold rounded-full border transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-blue-600 text-white keep-white border-blue-600 shadow-sm'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {preset.label}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Steppers Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {/* 1. Width */}
                    <div className="flex items-center justify-between bg-slate-50/80 p-3 rounded-2xl border border-slate-200/80">
                      <span className="font-bold text-slate-800 inline-flex items-center gap-1.5">
                        <Ruler className="w-3.5 h-3.5 shrink-0 text-slate-500" strokeWidth={2} />
                        <span>العرض (Width):</span>
                      </span>
                      <div className="flex items-center gap-1">
                        <div className="flex items-center">
                          <button
                            type="button"
                            onClick={() => setWidthMm((w) => Math.max(30, w - 1))}
                            className="w-7 h-7 flex items-center justify-center bg-white hover:bg-slate-100 border border-slate-200 rounded-r font-black text-slate-700 cursor-pointer"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            min="30"
                            max="120"
                            value={widthMm}
                            onChange={(e) => setWidthMm(parseInt(e.target.value, 10) || 40)}
                            className="w-12 text-center font-mono font-bold bg-white border-y border-slate-200 py-1 text-blue-700 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setWidthMm((w) => Math.min(120, w + 1))}
                            className="w-7 h-7 flex items-center justify-center bg-white hover:bg-slate-100 border border-slate-200 rounded-l font-black text-slate-700 cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                        <span className="font-bold text-slate-400 font-mono text-[11px]">مم</span>
                      </div>
                    </div>

                    {/* 2. Height */}
                    <div className="flex items-center justify-between bg-slate-50/80 p-3 rounded-2xl border border-slate-200/80">
                      <span className="font-bold text-slate-800 inline-flex items-center gap-1.5">
                        <Ruler className="w-3.5 h-3.5 shrink-0 text-slate-500 rotate-90" strokeWidth={2} />
                        <span>الارتفاع (Height):</span>
                      </span>
                      <div className="flex items-center gap-1">
                        <div className="flex items-center">
                          <button
                            type="button"
                            onClick={() => setHeightMm((h) => Math.max(20, h - 1))}
                            className="w-7 h-7 flex items-center justify-center bg-white hover:bg-slate-100 border border-slate-200 rounded-r font-black text-slate-700 cursor-pointer"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            min="20"
                            max="100"
                            value={heightMm}
                            onChange={(e) => setHeightMm(parseInt(e.target.value, 10) || 25)}
                            className="w-12 text-center font-mono font-bold bg-white border-y border-slate-200 py-1 text-blue-700 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setHeightMm((h) => Math.min(100, h + 1))}
                            className="w-7 h-7 flex items-center justify-center bg-white hover:bg-slate-100 border border-slate-200 rounded-l font-black text-slate-700 cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                        <span className="font-bold text-slate-400 font-mono text-[11px]">مم</span>
                      </div>
                    </div>

                    {/* 3. Top Offset */}
                    <div className="flex items-center justify-between bg-slate-50/80 p-3 rounded-2xl border border-slate-200/80">
                      <span
                        className="font-bold text-amber-800 flex items-center gap-1"
                        title="زيادة هذا الهامش ينزل اسم المريض لأسفل بعيداً عن حافة القطع"
                      >
                        <ArrowDown className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                        <span>الهامش العلوي (نزول):</span>
                      </span>
                      <div className="flex items-center gap-1">
                        <div className="flex items-center">
                          <button
                            type="button"
                            onClick={() => setTopOffsetMm((t) => Math.max(0, +(t - 0.5).toFixed(1)))}
                            className="w-7 h-7 flex items-center justify-center bg-white hover:bg-slate-100 border border-slate-200 rounded-r font-black text-slate-700 cursor-pointer"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            max="15"
                            value={topOffsetMm}
                            onChange={(e) => setTopOffsetMm(parseFloat(e.target.value) || 0)}
                            className="w-12 text-center font-mono font-bold bg-white border-y border-slate-200 py-1 text-amber-700 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setTopOffsetMm((t) => Math.min(15, +(t + 0.5).toFixed(1)))}
                            className="w-7 h-7 flex items-center justify-center bg-white hover:bg-slate-100 border border-slate-200 rounded-l font-black text-slate-700 cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                        <span className="font-bold text-amber-800 font-mono text-[11px]">مم</span>
                      </div>
                    </div>

                    {/* 4. Side Margin */}
                    <div className="flex items-center justify-between bg-slate-50/80 p-3 rounded-2xl border border-slate-200/80">
                      <span
                        className="font-bold text-blue-800 flex items-center gap-1"
                        title="زيادة هذا الهامش يُدخل الكلام لجوه لمنع قطع أطراف الحروف"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                        <span>الهامش الجانبي:</span>
                      </span>
                      <div className="flex items-center gap-1">
                        <div className="flex items-center">
                          <button
                            type="button"
                            onClick={() => setSideMarginMm((s) => Math.max(1, +(s - 0.5).toFixed(1)))}
                            className="w-7 h-7 flex items-center justify-center bg-white hover:bg-slate-100 border border-slate-200 rounded-r font-black text-slate-700 cursor-pointer"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            step="0.5"
                            min="1"
                            max="12"
                            value={sideMarginMm}
                            onChange={(e) => setSideMarginMm(parseFloat(e.target.value) || 3.0)}
                            className="w-12 text-center font-mono font-bold bg-white border-y border-slate-200 py-1 text-blue-700 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setSideMarginMm((s) => Math.min(12, +(s + 0.5).toFixed(1)))}
                            className="w-7 h-7 flex items-center justify-center bg-white hover:bg-slate-100 border border-slate-200 rounded-l font-black text-slate-700 cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                        <span className="font-bold text-blue-800 font-mono text-[11px]">مم</span>
                      </div>
                    </div>

                    {/* 5. Horizontal Offset */}
                    <div className="flex items-center justify-between bg-slate-50/80 p-3 rounded-2xl border border-slate-200/80">
                      <span
                        className="font-bold text-emerald-800 flex items-center gap-1"
                        title="تحريك المحتوى بالكامل لليمين (+) أو لليسار (-)"
                      >
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                        <span>إزاحة أفقية (توسيط):</span>
                      </span>
                      <div className="flex items-center gap-1">
                        <div className="flex items-center">
                          <button
                            type="button"
                            onClick={() => setHorizontalOffsetMm((o) => +((o - 0.5).toFixed(1)))}
                            className="w-7 h-7 flex items-center justify-center bg-white hover:bg-slate-100 border border-slate-200 rounded-r font-black text-slate-700 cursor-pointer"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            step="0.5"
                            min="-10"
                            max="20"
                            value={horizontalOffsetMm}
                            onChange={(e) => setHorizontalOffsetMm(parseFloat(e.target.value) || 0)}
                            className="w-12 text-center font-mono font-bold bg-white border-y border-slate-200 py-1 text-emerald-700 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setHorizontalOffsetMm((o) => +((o + 0.5).toFixed(1)))}
                            className="w-7 h-7 flex items-center justify-center bg-white hover:bg-slate-100 border border-slate-200 rounded-l font-black text-slate-700 cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                        <span className="font-bold text-emerald-800 font-mono text-[11px]">مم</span>
                      </div>
                    </div>

                    {/* 6. Content Zoom / Scale */}
                    <div className="flex items-center justify-between bg-slate-50/80 p-3 rounded-2xl border border-slate-200/80">
                      <span className="font-bold text-slate-800 inline-flex items-center gap-1.5">
                        <Search className="w-3.5 h-3.5 shrink-0 text-slate-500" strokeWidth={2} />
                        <span>حجم الخط والمحتوى:</span>
                      </span>
                      <div className="flex items-center gap-1">
                        <div className="flex items-center">
                          <button
                            type="button"
                            onClick={() => setScalePercent((s) => Math.max(60, s - 5))}
                            className="w-7 h-7 flex items-center justify-center bg-white hover:bg-slate-100 border border-slate-200 rounded-r font-black text-slate-700 cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-12 text-center font-mono font-bold bg-white border-y border-slate-200 py-1 text-slate-800">
                            {scalePercent}%
                          </span>
                          <button
                            type="button"
                            onClick={() => setScalePercent((s) => Math.min(130, s + 5))}
                            className="w-7 h-7 flex items-center justify-center bg-white hover:bg-slate-100 border border-slate-200 rounded-l font-black text-slate-700 cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Active Settings Summary inside Modal */}
                  <div className="p-3 bg-blue-50/80 text-blue-900 rounded-2xl border border-blue-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold inline-flex items-center gap-1.5 flex-wrap">
                      <ShieldCheck className="w-4 h-4 shrink-0 text-blue-700" strokeWidth={2} />
                      <span>
                        Safe Zone: {widthMm}×{heightMm} مم | علوي: {topOffsetMm} مم | سفلي:{' '}
                        {Math.max(1.8, Math.min(2.5, topOffsetMm > 0 ? topOffsetMm : 1.8))} مم | جانبي:{' '}
                        {sideMarginMm} مم | إزاحة:{' '}
                        {horizontalOffsetMm > 0 ? `+${horizontalOffsetMm}` : horizontalOffsetMm} مم (
                        {scalePercent}%)
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowZebraGuide(true)}
                      className="text-[11px] font-bold text-blue-700 hover:underline cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1"
                    >
                      <Wrench className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                      <span>دليل زيبرا</span>
                    </button>
                  </div>

                  {/* Modal Footer */}
                  <div className="flex items-center justify-between border-t border-slate-200/80 pt-3 flex-wrap gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        transition={{ duration: 0.14 }}
                        onClick={handleSaveAsDefault}
                        disabled={isSaving}
                        className={`min-h-[42px] sm:min-h-[38px] px-4 py-2 rounded-full text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                          isSaved
                            ? 'bg-emerald-600 text-white keep-white'
                            : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300'
                        }`}
                      >
                        {isSaved ? (
                          <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
                        ) : (
                          <Save className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                        )}
                        <span>{isSaved ? 'تم الحفظ كافتراضي دائم!' : 'حفظ كإعداد افتراضي دائم'}</span>
                      </motion.button>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        transition={{ duration: 0.14 }}
                        onClick={handlePrintBatch}
                        className="min-h-[42px] sm:min-h-[38px] px-4 py-2 brand-blue-pill hover:brightness-105 text-white keep-white font-bold text-xs rounded-full shadow-brand-blue flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Printer className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                        <span>تجربة الطباعة الآن</span>
                      </motion.button>
                    </div>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      transition={{ duration: 0.14 }}
                      onClick={() => setShowSettingsModal(false)}
                      className="min-h-[42px] sm:min-h-[38px] px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-bold text-xs rounded-full transition-colors cursor-pointer whitespace-nowrap"
                    >
                      إغلاق النافذة (Esc)
                    </motion.button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* ========================================================= */}
      {/* D. MODAL: ZEBRA PRINT SETUP & TROUBLESHOOTING GUIDE       */}
      {/* ========================================================= */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {showZebraGuide && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={(e) => {
                  if (e.target === e.currentTarget) setShowZebraGuide(false);
                }}
                className="fixed inset-0 bg-slate-900/45 backdrop-blur-[2px] z-[100000] flex items-center justify-center p-4"
              >
                <motion.div
                  role="dialog"
                  aria-modal="true"
                  initial={{ opacity: 0, scale: 0.94, y: 14 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94, y: 14 }}
                  transition={springSmooth}
                  className="glass-popover-solid rounded-2xl sm:rounded-[28px] max-w-xl w-full p-4 sm:p-6 space-y-4 text-slate-800 max-h-[90dvh] overflow-y-auto"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
                    <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center text-base shrink-0">
                        <Wrench className="w-4 h-4" strokeWidth={2} />
                      </span>
                      <span className="truncate">دليل حل مشاكل طباعة الباركود (زيبرا)</span>
                    </div>
                    <motion.button
                      type="button"
                      aria-label="Close"
                      whileTap={{ scale: 0.95 }}
                      transition={{ duration: 0.14 }}
                      onClick={() => setShowZebraGuide(false)}
                      className="text-slate-400 hover:text-slate-800 text-base font-bold w-10 h-10 sm:w-8 sm:h-8 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer transition-colors shrink-0"
                    >
                      <X className="w-4 h-4" strokeWidth={2.2} />
                    </motion.button>
                  </div>

                  <div className="text-xs text-slate-600 space-y-3 leading-relaxed">
                    <div className="bg-blue-50/80 p-3.5 rounded-2xl border border-blue-200 space-y-1.5">
                      <h4 className="font-bold text-blue-900 flex items-center gap-1.5 text-xs">
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-blue-600" strokeWidth={2} />
                        <span>الخطوة الأهم في نافذة طباعة الكروم:</span>
                      </h4>
                      <div className="text-[11px] text-slate-700 space-y-1">
                        <div>
                          • <strong>الاتجاه (Layout):</strong> تأكد من اختيار{' '}
                          <strong>Landscape (أفقي)</strong> في وضع الرول الحراري.
                        </div>
                        <div>
                          • <strong>الهوامش (Margins):</strong> افتح مزيد من الإعدادات واختر{' '}
                          <strong>None (بلا)</strong>.
                        </div>
                        <div>
                          • <strong>المقياس (Scale):</strong> اجعله{' '}
                          <strong>Default (الافتراضي)</strong>.
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/80 space-y-1.5">
                      <h4 className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                        <Settings className="w-4 h-4 shrink-0 text-slate-600" strokeWidth={2} />
                        <span>إعدادات طابعة زيبرا في الويندوز (Zebra Preferences):</span>
                      </h4>
                      <div className="text-[11px] text-slate-600 space-y-1 pr-2">
                        <div>
                          • <strong>الوحدات:</strong> اختر <strong>Millimeters</strong> لكتابة الأبعاد بالملليمتر.
                        </div>
                        <div>
                          • <strong>المقاس:</strong> العرض <strong>40 مم</strong> والارتفاع{' '}
                          <strong>25 مم</strong> (أو حسب مقاس الرول الفعلي لديك).
                        </div>
                        <div>
                          • <strong>الدوران (Rotation):</strong> اجعله{' '}
                          <strong>0° - Portrait</strong>.
                        </div>
                        <div>
                          • <strong>منطقة الأمان (Safe Zone):</strong> السيستم يطبع المحتوى داخل إطار أمان بعيد عن الحواف الأربعة حتى لو كان مقاس الطابعة مضبوطاً 40×25 بالضبط.
                        </div>
                      </div>
                    </div>

                    <div className="bg-emerald-50/80 p-3.5 rounded-2xl border border-emerald-200 space-y-1.5">
                      <h4 className="font-bold text-emerald-900 flex items-center gap-1.5 text-xs">
                        <FlaskConical className="w-4 h-4 shrink-0 text-emerald-700" strokeWidth={2} />
                        <span>قراءة الأنبوبة في راك أجهزة التحليل (مثل Celltac G MEK-9100):</span>
                      </h4>
                      <div className="text-[11px] text-slate-700 space-y-1 pr-2">
                        <div>
                          • <strong>نوع الكود:</strong> راك الأجهزة يقرأ <strong>الباركود الخطي Code-128</strong> فقط ولا يقرأ مربعات QR.
                        </div>
                        <div>
                          • <strong>طريقة لصق الاستيكر:</strong> الصق الاستيكر <strong>طولياً (رأسياً بمحاذاة طول الأنبوبة)</strong> بحيث تمتد خطوط الباركود بطول الأنبوبة ولا تلتف حول قطرها، وبحيث يظهر الباركود بوضوح أمام فتحة الراك بدون تجاعيد.
                        </div>
                        <div>
                          • <strong>إعداد الجهاز:</strong> تأكد من تفعيل <strong>Code 128</strong> في إعدادات الباركود بالجهاز.
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end pt-2 border-t border-slate-200/80">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      transition={{ duration: 0.14 }}
                      onClick={() => setShowZebraGuide(false)}
                      className="px-5 py-2 brand-blue-pill hover:brightness-105 text-white keep-white font-bold text-xs rounded-full shadow-brand-blue cursor-pointer"
                    >
                      فهمت، إغلاق
                    </motion.button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      <FollowUpCardModal
        patient={
          showFollowUpModal
            ? {
                id: orderSummary.patientId || orderSummary.patientCode,
                patientCode: orderSummary.patientCode,
                name: orderSummary.patientNameEn,
                nameAr: orderSummary.fullArabicName,
                gender: orderSummary.patientGender || 'male',
                ageYears: orderSummary.patientAgeYears ?? null,
                ageValue: orderSummary.patientAgeValue ?? null,
                ageUnit: orderSummary.patientAgeUnit ?? null,
                createdAt: orderSummary.patientCreatedAt,
              }
            : null
        }
        onClose={() => setShowFollowUpModal(false)}
      />
    </div>
  );
}
