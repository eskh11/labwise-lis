'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Check,
  ClipboardList,
  Eye,
  EyeOff,
  FlaskConical,
  LayoutGrid,
  Save,
  SlidersHorizontal,
  Split,
  Tag,
} from 'lucide-react';
import ReportPrintClient from '@/app/reports/[orderId]/ReportPrintClient';
import ReportPrintStatusButton from '@/components/ReportPrintStatusButton';
import WhatsAppShareModal from '@/components/WhatsAppShareModal';
import ReportDocumentShell from '@/components/ReportDocumentShell';
import MicroscopyImageStudioModal from '@/components/MicroscopyImageStudioModal';
import SmartBackButton from '@/components/SmartBackButton';
import { useFeedback } from '@/components/ui/Feedback';
import type { HistoryOrderRecord } from '@/components/ReportHistoryTable';
import {
  buildSeparateReportSheets,
  scopeOrderForSeparateSheet,
  type ReportCategoryGroup,
} from '@/lib/reportHelpers';
import {
  parseHiddenAutoCalcCodes,
  parseOrderReportConfig,
  resolveEffectiveHiddenTestCodes,
  resolveReportAppearance,
  type HighlightStyle,
  type LineSpacingMode,
  type OrderReportConfig,
  type SemenTemplateMode,
} from '@/lib/reportAppearance';
import {
  AUTO_CALCULATED_META_BY_CODE,
  AUTO_CALCULATED_TARGET_CODES,
} from '@/lib/autoCalculations';
import type { ReportPaperSize } from '@/lib/reportPrint';

interface Props {
  initialOrder: any;
  categories: ReportCategoryGroup[];
  settingsMap: Record<string, string>;
  showCriticalInReport: boolean;
  showQrCodeInReport: boolean;
  showArabicInReport: boolean;
  printState: any;
  historyOrders: HistoryOrderRecord[];
  isPdfRenderMode?: boolean;
  blankMode?: boolean;
  autoPrint?: boolean;
  fromSource?: string;
  isSelectivePrint?: boolean;
  hiddenUnverifiedCultureCount?: number;
}

export default function ReportWorkspaceClient({
  initialOrder,
  categories,
  settingsMap,
  showCriticalInReport,
  showQrCodeInReport,
  showArabicInReport,
  printState,
  historyOrders,
  isPdfRenderMode = false,
  blankMode = false,
  autoPrint = false,
  fromSource = '',
  isSelectivePrint = false,
  hiddenUnverifiedCultureCount = 0,
}: Props) {
  const { notify } = useFeedback();
  const [order, setOrder] = useState<any>(initialOrder);
  const [config, setConfig] = useState<OrderReportConfig>(() =>
    parseOrderReportConfig(initialOrder.reportConfigJson)
  );
  const [studioOpen, setStudioOpen] = useState(false);
  const [imageStudioOpen, setImageStudioOpen] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [splitSheetsMode, setSplitSheetsMode] = useState(false);
  const [selectedSplitCatIds, setSelectedSplitCatIds] = useState<string[]>(() =>
    categories.map((g) => g.category.id)
  );
  const [savingConfig, setSavingConfig] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [livePrintState, setLivePrintState] = useState<any>(printState);

  const appearance = useMemo(
    () => resolveReportAppearance(settingsMap, config),
    [settingsMap, config]
  );
  const globalHiddenAutoCalcSet = useMemo(
    () => parseHiddenAutoCalcCodes(settingsMap),
    [settingsMap]
  );
  const effectiveHiddenSet = useMemo(
    () => resolveEffectiveHiddenTestCodes(settingsMap, config),
    [settingsMap, config]
  );

  const didAutoPrintRef = useRef(false);
  useEffect(() => {
    if (autoPrint && !isPdfRenderMode && !didAutoPrintRef.current) {
      didAutoPrintRef.current = true;
      const t = setTimeout(() => {
        window.print();
      }, 450);
      return () => clearTimeout(t);
    }
  }, [autoPrint, isPdfRenderMode]);

  const autoSheets = useMemo(
    () =>
      buildSeparateReportSheets({
        order,
        categories,
        skipEmptyTests: !blankMode,
        blankMode,
        settingsMap,
        orderConfig: config,
      }),
    [order, categories, blankMode, settingsMap, config]
  );

  // If server headless PDF rendering mode, skip interactive action bars entirely
  if (isPdfRenderMode) {
    return (
      <div className={autoSheets.length > 1 ? 'space-y-6' : undefined}>
        {autoSheets.map((sheet, idx) => (
          <div key={sheet.key} className={autoSheets.length > 1 ? 'print-report-item' : undefined}>
            <ReportDocumentShell
              order={scopeOrderForSeparateSheet(order, sheet, autoSheets.length)}
              categories={sheet.categories}
              settingsMap={settingsMap}
              showCriticalInReport={showCriticalInReport}
              showQrCodeInReport={showQrCodeInReport}
              showArabicInReport={showArabicInReport}
              wrapperClassName="print-page bg-white p-6 text-slate-900"
              skipEmptyTests={!blankMode}
              blankMode={blankMode}
              showOrderStatus={false}
              bannerStyle="underline"
              footerVariant="consultant-line"
              historyOrders={historyOrders}
              overrideOrderConfig={
                idx === 0 || !config.customReportComment
                  ? config
                  : { ...config, customReportComment: undefined }
              }
            />
          </div>
        ))}
      </div>
    );
  }

  const updateAppearanceOverride = <K extends keyof typeof appearance>(
    key: K,
    val: (typeof appearance)[K]
  ) => {
    setConfig((prev) => ({
      ...prev,
      appearanceOverrides: {
        ...(prev.appearanceOverrides || {}),
        [key]: val,
      },
    }));
  };

  const orderedCategoriesForList = useMemo(() => {
    const arr = [...categories];
    if (config.categoryOrder && config.categoryOrder.length > 0) {
      const idxMap = new Map(config.categoryOrder.map((id, idx) => [id, idx]));
      arr.sort(
        (a, b) => (idxMap.get(a.category.id) ?? 9999) - (idxMap.get(b.category.id) ?? 9999)
      );
    }
    return arr;
  }, [categories, config.categoryOrder]);

  const moveCategory = (catId: string, dir: -1 | 1) => {
    const ids = orderedCategoriesForList.map((g) => g.category.id);
    const idx = ids.indexOf(catId);
    const nextIdx = idx + dir;
    if (idx < 0 || nextIdx < 0 || nextIdx >= ids.length) return;
    const copy = [...ids];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    setConfig((prev) => ({ ...prev, categoryOrder: copy }));
  };

  const toggleHideCategory = (catId: string) => {
    setConfig((prev) => {
      const set = new Set(prev.hiddenCategoryIds || []);
      if (set.has(catId)) set.delete(catId);
      else set.add(catId);
      return { ...prev, hiddenCategoryIds: Array.from(set) };
    });
  };

  const toggleHideTest = (code: string) => {
    const upper = String(code || '').toUpperCase();
    const isCurrentlyHidden = effectiveHiddenSet.has(upper);
    setConfig((prev) => {
      const hidden = new Set((prev.hiddenTestCodes || []).map((c) => String(c).toUpperCase()));
      const shown = new Set((prev.shownTestCodes || []).map((c) => String(c).toUpperCase()));
      if (isCurrentlyHidden) {
        hidden.delete(upper);
        if (globalHiddenAutoCalcSet.has(upper)) shown.add(upper);
        else shown.delete(upper);
      } else {
        shown.delete(upper);
        hidden.add(upper);
      }
      return {
        ...prev,
        hiddenTestCodes: Array.from(hidden),
        shownTestCodes: Array.from(shown),
      };
    });
  };

  const saveConfigToServer = async () => {
    setSavingConfig(true);
    setSavedNotice(null);
    try {
      const res = await fetch(`/api/reports/${encodeURIComponent(order.id)}/config`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      if (!res.ok) throw new Error('Failed to save');
      setSavedNotice('تم حفظ تخصيص التقرير لهذا المريض بنجاح (يطبق أيضاً عند التصدير PDF)');
      setTimeout(() => setSavedNotice(null), 4000);
    } catch {
      notify('تعذر حفظ التخصيص', 'error');
    } finally {
      setSavingConfig(false);
    }
  };

  const hasGlucose = categories.some((g) => g.category.code === 'GLUCOSE');
  const hasSemen = categories.some(
    (g) => g.category.code === 'SEMEN' || g.category.code === 'SEMEN5'
  );
  const hasCulture =
    categories.some((g) => g.category.code === 'CULTURE') ||
    (order.cultureResults && order.cultureResults.length > 0);
  const allVisibleTests = categories.flatMap((g) => g.tests || []);
  const orderAutoCalcTests = allVisibleTests.filter((t: any) => {
    const codeUpper = String(t.code || '').toUpperCase();
    if (!AUTO_CALCULATED_TARGET_CODES.has(codeUpper)) return false;
    return order.testResults?.some(
      (r: any) => r.testDefinitionId === t.id && r.resultValue?.trim()
    );
  });

  const splitCategoriesList = splitSheetsMode
    ? orderedCategoriesForList.filter((g) => selectedSplitCatIds.includes(g.category.id))
    : [];

  return (
    <div className="space-y-5 max-w-4xl mx-auto pb-20 md:pb-16">
      {/* Top Action Bar (Hidden on Print) — Balanced 2-Row Layout */}
      {!blankMode && hiddenUnverifiedCultureCount > 0 && (
        <div
          dir="rtl"
          className="no-print px-4 py-3 rounded-2xl border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold flex flex-wrap items-center justify-between gap-2"
        >
          <span>
            توجد {hiddenUnverifiedCultureCount} مزرعة محفوظة لكن غير معتمدة (Verified) — لن تظهر في المعاينة أو الطباعة أو PDF إلا بعد الضغط على زر Verify من صفحة المزرعة.
          </span>
          <Link
            href={`/culture?orderId=${order.id}`}
            className="px-3 py-1.5 rounded-xl bg-amber-900 hover:bg-amber-800 text-white text-[11px] font-bold transition-colors whitespace-nowrap"
          >
            فتح المزرعة لاعتمادها
          </Link>
        </div>
      )}

      <div className="no-print glass-panel p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-light-glass space-y-2.5">
        {/* Row 1: Identity & Status (left) + Primary Delivery Actions (right) */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <SmartBackButton
              fallbackHref={`/workstation?orderId=${order.id}`}
              explicitFrom={fromSource}
              cultureOrderId={order.id}
              patientId={order.patientId}
              className="min-h-[36px] px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 text-xs font-bold rounded-pill shadow-2xs transition inline-flex items-center whitespace-nowrap shrink-0"
            >
              {fromSource === 'culture' ? '← العودة لقسم المزارع' : '← رجوع'}
            </SmartBackButton>
            <span className="min-h-[32px] px-3 py-1 rounded-pill bg-slate-100 border border-slate-200/80 text-xs text-slate-700 font-mono font-bold inline-flex items-center whitespace-nowrap shrink-0">
              {order.orderNumber}
            </span>
            <ReportPrintStatusButton
              orderId={order.id}
              isPrinted={Boolean(livePrintState?.isPrinted)}
              reportPrintedAt={livePrintState?.reportPrintedAt ?? null}
              reportPrintCount={livePrintState?.reportPrintCount ?? 0}
              unprintedCount={livePrintState?.unprintedCount ?? 0}
              totalEnteredCount={livePrintState?.totalEnteredCount ?? 0}
              onStatusChanged={(updatedOrder) => {
                setLivePrintState({
                  isPrinted: Boolean(updatedOrder.isPrinted),
                  reportPrintedAt: updatedOrder.reportPrintedAt,
                  reportPrintCount: updatedOrder.reportPrintCount ?? 0,
                  totalEnteredCount: updatedOrder.totalEnteredCount ?? 0,
                  printedResultsCount: updatedOrder.printedResultsCount ?? 0,
                  unprintedCount: updatedOrder.unprintedCount ?? 0,
                });
              }}
            />
            {blankMode && (
              <Link
                href={`/reports/${order.id}`}
                className="px-2.5 py-1 rounded-pill bg-slate-100 text-slate-900 border border-slate-300 text-[11px] font-bold hover:bg-slate-200 transition whitespace-nowrap"
              >
                وضع التقرير الفارغ — عرض النتائج
              </Link>
            )}
            {isSelectivePrint && (
              <Link
                href={`/reports/${order.id}`}
                className="px-2.5 py-1 rounded-pill bg-sky-100 text-sky-900 border border-sky-200 text-[11px] font-bold hover:bg-sky-200 transition whitespace-nowrap"
              >
                طباعة فحوصات محددة — عرض المجمع
              </Link>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <WhatsAppShareModal
              patientName={order.patient.name}
              patientNameAr={order.patient.nameAr}
              patientPhone={order.patient.phone}
              orderNumber={order.orderNumber}
              orderId={order.id}
              orderDate={order.createdAt}
              testNames={Array.from(
                new Set(order.orderTests.map((ot: any) => ot.testDefinition?.name || ot.category.name))
              )}
            />

            <ReportPrintClient
              orderId={order.id}
              orderNumber={order.orderNumber}
              patientName={order.patient.name}
              initialPrintState={livePrintState}
              paperSize={appearance.paperSize}
              hideBackButton
              hideStatusButton
              onPrintStateChange={setLivePrintState}
            />
          </div>
        </div>

        {/* Row 2: Secondary Report Tools Strip (collapsible on mobile) */}
        <div className="pt-2.5 border-t border-slate-200/70 flex flex-wrap items-center gap-2" dir="rtl">
          <button
            type="button"
            onClick={() => setMobileToolsOpen((v) => !v)}
            className={`md:hidden min-h-[38px] px-3.5 py-1.5 rounded-pill text-xs font-bold inline-flex items-center gap-1.5 border transition cursor-pointer ${
              mobileToolsOpen
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{mobileToolsOpen ? 'إخفاء الأدوات' : 'أدوات التقرير'}</span>
          </button>

          <div className={`${mobileToolsOpen ? 'flex' : 'hidden'} md:flex flex-wrap items-center gap-2 w-full md:w-auto`}>
            <button
              type="button"
              onClick={() => setStudioOpen((v) => !v)}
              className={`min-h-[38px] md:min-h-[34px] px-3.5 py-1.5 rounded-pill text-xs font-bold inline-flex items-center gap-1.5 border transition cursor-pointer whitespace-nowrap ${
                studioOpen
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white hover:bg-slate-50 hover:border-blue-400 text-slate-800 border-slate-300'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span>تخصيص التقرير <bdi dir="ltr">(Studio)</bdi></span>
            </button>

            <button
              type="button"
              onClick={() => setImageStudioOpen(true)}
              className="ds-btn-blue-soft min-h-[38px] md:min-h-[34px] px-3.5 py-1.5 text-xs font-bold rounded-pill inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5 shrink-0" />
              <span>الصور المجهرية ({order.microscopyImages?.length || 0})</span>
            </button>

            {hasCulture && (
              <Link
                href={`/culture?orderId=${order.id}`}
                className="ds-btn-secondary min-h-[38px] md:min-h-[34px] px-3.5 py-1.5 text-xs font-bold rounded-pill inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <FlaskConical className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>تعديل المزرعة</span>
              </Link>
            )}

            <Link
              href={`/barcode/${order.id}`}
              className="min-h-[38px] md:min-h-[34px] px-3.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-pill transition inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Tag className="w-3.5 h-3.5 shrink-0" />
              <span>Barcode</span>
            </Link>

            <Link
              href={`/worklists/order/${order.id}`}
              className="ds-btn-secondary min-h-[38px] md:min-h-[34px] px-3.5 py-1.5 text-xs font-bold rounded-pill inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ClipboardList className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>أمر شغل / ظرف</span>
            </Link>
          </div>
        </div>

        {/* Report Customization Studio Panel (RealLab Features Controls) */}
        {studioOpen && (
          <div dir="rtl" className="pt-3 border-t border-slate-200 space-y-4">
            {savedNotice && (
              <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                {savedNotice}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {/* Column 1: Paper, Header, Shading */}
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                <div className="font-extrabold text-slate-900">1. الورق والترويسة والتظليل</div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">حجم الورقة</label>
                    <select
                      value={appearance.paperSize}
                      onChange={(e) =>
                        updateAppearanceOverride('paperSize', e.target.value as ReportPaperSize)
                      }
                      className="w-full min-h-[40px] sm:min-h-[34px] px-2.5 py-1.5 border rounded-lg bg-white text-base sm:text-xs font-bold"
                    >
                      <option value="A4">A4 Portrait</option>
                      <option value="A5">A5 Portrait</option>
                      <option value="B5">B5 Portrait</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">تظليل غير الطبيعي</label>
                    <select
                      value={appearance.highlightStyle}
                      onChange={(e) =>
                        updateAppearanceOverride('highlightStyle', e.target.value as HighlightStyle)
                      }
                      className="w-full min-h-[40px] sm:min-h-[34px] px-2.5 py-1.5 border rounded-lg bg-white text-base sm:text-xs font-bold"
                    >
                      <option value="gray">تظليل رمادي (Gray)</option>
                      <option value="yellow">تظليل أصفر (Yellow)</option>
                      <option value="none">بدون تظليل</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">تباعد السطور</label>
                    <select
                      value={appearance.lineSpacing}
                      onChange={(e) =>
                        updateAppearanceOverride('lineSpacing', e.target.value as LineSpacingMode)
                      }
                      className="w-full min-h-[40px] sm:min-h-[34px] px-2.5 py-1.5 border rounded-lg bg-white text-base sm:text-xs font-bold"
                    >
                      <option value="compact">مضغوط</option>
                      <option value="normal">عادي (RealLab)</option>
                      <option value="relaxed">واسع</option>
                    </select>
                  </div>
                  {appearance.preprintedPaper && (
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">
                        فراغ الترويسة (mm)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={80}
                        value={appearance.preprintedTopMm}
                        onChange={(e) =>
                          updateAppearanceOverride('preprintedTopMm', Number(e.target.value) || 0)
                        }
                        className="w-full px-2 py-1.5 border rounded-lg bg-white text-xs font-mono"
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-1.5 pt-1">
                  {[
                    ['preprintedPaper', 'طباعة على ورق مطبوع مسبقاً (إخفاء الترويسة)'],
                    ['headerSwapped', 'تبديل مكان الاسم والباركود (يسار ↔ يمين)'],
                    ['showDepartment', 'إظهار خانة القسم (عيادة العبور...)'],
                    ['showInsurance', 'إظهار الرقم التأميني بجانب الباركود'],
                    ['showSectionHeaders', 'إظهار العناوين الجانبية (Physical / Blood Picture)'],
                    ['showBulletSymbols', 'إظهار الرموز أمام التحاليل (▲ / •)'],
                    ['showDoctorSignature', 'إظهار إمضاء الطبيب'],
                  ].map(([k, lbl]) => (
                    <label key={k} className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean((appearance as any)[k])}
                        onChange={(e) =>
                          updateAppearanceOverride(k as any, e.target.checked)
                        }
                        className="accent-blue-600"
                      />
                      <span>{lbl}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Column 2: Clinical Addons, Semen, Glucose, History, Split Mode */}
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                <div className="font-extrabold text-slate-900">2. المزايا الطبية وتقسيم التقرير</div>

                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={appearance.showPatientHistory}
                      onChange={(e) =>
                        updateAppearanceOverride('showPatientHistory', e.target.checked)
                      }
                      className="accent-blue-600"
                    />
                    <span>إظهار جدول زيارات المريض السابقة (آخر 10 زيارات)</span>
                  </label>

                  <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={appearance.showAutoCbcComment}
                      onChange={(e) =>
                        updateAppearanceOverride('showAutoCbcComment', e.target.checked)
                      }
                      className="accent-blue-600"
                    />
                    <span>إظهار التعليق التلقائي لصورة الدم (Auto CBC Comment)</span>
                  </label>

                  <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={appearance.showInterpretations}
                      onChange={(e) =>
                        updateAppearanceOverride('showInterpretations', e.target.checked)
                      }
                      className="accent-blue-600"
                    />
                    <span>إظهار الملاحظات السريرية (Interpretation لـ Widal / PT)</span>
                  </label>

                  <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(config.unprintedOnly)}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, unprintedOnly: e.target.checked }))
                      }
                      className="accent-blue-600"
                    />
                    <span>طباعة التحاليل المدخلة التي لم تُطبع بعد فقط</span>
                  </label>

                  {hasCulture && (
                    <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={appearance.showCommercialNames}
                        onChange={(e) =>
                          updateAppearanceOverride('showCommercialNames', e.target.checked)
                        }
                        className="accent-blue-600"
                      />
                      <span>إظهار الأسماء التجارية للمضادات بالمزرعة</span>
                    </label>
                  )}

                  {hasGlucose && (
                    <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={appearance.showPairedUrineInGlucose}
                        onChange={(e) =>
                          updateAppearanceOverride('showPairedUrineInGlucose', e.target.checked)
                        }
                        className="accent-blue-600"
                      />
                      <span>إظهار عينة البول (Glucose / Acetone) مع السكر</span>
                    </label>
                  )}
                </div>

                {hasSemen && (
                  <div className="pt-1">
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">
                      نموذج تقرير السائل المنوي (4 قوالب):
                    </label>
                    <select
                      value={appearance.semenTemplate}
                      onChange={(e) =>
                        updateAppearanceOverride('semenTemplate', e.target.value as SemenTemplateMode)
                      }
                      className="w-full px-2 py-1.5 border rounded-lg bg-white text-xs font-bold"
                    >
                      <option value="auto">تلقائي حسب التحليل</option>
                      <option value="who4_detailed">WHO-4 مفصل (صفحتين + رسوم بيانية وصور)</option>
                      <option value="who4_compact">WHO-4 مختصر (ورقة واحدة بدون رسوم)</option>
                      <option value="who5">WHO-5 / WHO-6 الحديث</option>
                    </select>
                  </div>
                )}

                {orderAutoCalcTests.length > 0 && (
                  <div className="pt-2 border-t border-slate-200 space-y-1.5">
                    <div className="text-[10.5px] font-extrabold text-slate-800">
                      الحسابات التلقائية في هذا التقرير (اضغط للإظهار/الإخفاء):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {orderAutoCalcTests.map((t: any) => {
                        const codeUpper = String(t.code || '').toUpperCase();
                        const hidden = effectiveHiddenSet.has(codeUpper);
                        const meta = AUTO_CALCULATED_META_BY_CODE.get(codeUpper);
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => toggleHideTest(t.code)}
                            title={meta?.formula ? `${meta.label} (${meta.formula})` : t.name}
                            className={`px-2 py-1 rounded-full border text-[10.5px] font-bold inline-flex items-center gap-1 transition cursor-pointer ${
                              hidden
                                ? 'bg-white border-rose-200 text-rose-600 hover:bg-rose-50'
                                : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                            }`}
                          >
                            {hidden ? (
                              <EyeOff className="w-3 h-3 shrink-0" />
                            ) : (
                              <Eye className="w-3 h-3 shrink-0" />
                            )}
                            <span>{meta?.label || t.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Combined / Split Reports Control */}
                {categories.length > 1 && (
                  <div className="pt-2 border-t border-slate-200 space-y-1.5">
                    <label className="flex items-center gap-2 text-[11px] font-extrabold text-blue-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={splitSheetsMode}
                        onChange={(e) => setSplitSheetsMode(e.target.checked)}
                        className="accent-blue-600"
                      />
                      <Split className="w-3.5 h-3.5" />
                      <span>تقسيم كل قسم في ورقة مستقلة (تقارير متعددة)</span>
                    </label>
                  </div>
                )}

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">
                    تعليق إضافي مخصص أعلى التوقيع:
                  </label>
                  <input
                    type="text"
                    value={config.customReportComment || ''}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, customReportComment: e.target.value }))
                    }
                    placeholder="تعليق طبي يظهر في هذا التقرير فقط..."
                    className="w-full px-2.5 py-1.5 border rounded-lg bg-white text-xs"
                  />
                </div>
              </div>

              {/* Column 3: Reorder Categories + Per-Patient Reference Range / Hide Items */}
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                <div className="font-extrabold text-slate-900">
                  3. ترتيب الأقسام وتعديل النورمال للمريض
                </div>

                <div className="space-y-1 max-h-36 overflow-y-auto">
                  {orderedCategoriesForList.map((g, idx) => {
                    const isHidden = (config.hiddenCategoryIds || []).includes(g.category.id);
                    return (
                      <div
                        key={g.category.id}
                        className="flex items-center justify-between gap-1 bg-white px-2 py-1 rounded-lg border border-slate-200 text-[11px]"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => toggleHideCategory(g.category.id)}
                            title="إظهار / إخفاء القسم"
                            className="text-slate-500 hover:text-slate-900 cursor-pointer"
                          >
                            {isHidden ? <EyeOff className="w-3.5 h-3.5 text-rose-500" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                          <span className={`truncate font-bold ${isHidden ? 'line-through text-slate-400' : ''}`}>
                            {g.category.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveCategory(g.category.id, -1)}
                            className="p-0.5 hover:bg-slate-100 rounded disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === orderedCategoriesForList.length - 1}
                            onClick={() => moveCategory(g.category.id, 1)}
                            className="p-0.5 hover:bg-slate-100 rounded disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Per-test temporary Reference Range override & Hide toggle (up to 255+ chars!) */}
                <div className="pt-1 border-t border-slate-200 space-y-1.5">
                  <div className="text-[10px] font-bold text-slate-600">
                    تعديل المدى المرجعي (حتى 255+ حرف) أو إخفاء عنصر لهذا المريض فقط:
                  </div>
                  <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                    {allVisibleTests
                      .filter((t: any) =>
                        order.testResults?.some((r: any) => r.testDefinitionId === t.id && r.resultValue?.trim())
                      )
                      .map((t: any) => {
                        const codeUpper = String(t.code || '').toUpperCase();
                        const hidden = effectiveHiddenSet.has(codeUpper);
                        const isAutoCalc = AUTO_CALCULATED_TARGET_CODES.has(codeUpper);
                        const customRef = config.refRangeOverrides?.[t.id] ?? '';
                        return (
                          <div key={t.id} className="bg-white p-1.5 rounded-lg border border-slate-200 space-y-1">
                            <div className="flex items-center justify-between gap-2 text-[10.5px]">
                              <span className="font-bold text-slate-800 truncate inline-flex items-center gap-1 min-w-0">
                                <span className="truncate">{t.name}</span>
                                {isAutoCalc && (
                                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
                                    تلقائي
                                  </span>
                                )}
                              </span>
                              <button
                                type="button"
                                onClick={() => toggleHideTest(t.code)}
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                                  hidden
                                    ? 'bg-rose-100 text-rose-700'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                              >
                                {hidden ? 'مخفي' : 'ظاهر'}
                              </button>
                            </div>
                            <textarea
                              rows={1}
                              value={customRef}
                              onChange={(e) => {
                                const val = e.target.value;
                                setConfig((prev) => {
                                  const nextMap = { ...(prev.refRangeOverrides || {}) };
                                  if (val) nextMap[t.id] = val;
                                  else delete nextMap[t.id];
                                  return { ...prev, refRangeOverrides: nextMap };
                                });
                              }}
                              placeholder="تركها فارغة لاستخدام النورمال الافتراضي (يمكن كتابة عدة أسطر)"
                              dir="ltr"
                              className="w-full px-1.5 py-1 border border-slate-200 rounded text-[10px] font-mono bg-slate-50/50"
                            />
                          </div>
                        );
                      })}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={savingConfig}
                onClick={saveConfigToServer}
                className="px-5 py-2 rounded-pill brand-blue-pill text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-brand-blue cursor-pointer disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingConfig ? 'جاري الحفظ...' : 'حفظ تخصيص هذا التقرير'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Rendered Report Preview / Print Area (auto-separates CBC, Urine, Stool, and Culture onto standalone sheets) */}
      {splitSheetsMode && (splitCategoriesList.length > 0 || (hasCulture && order.cultureResults?.length > 0)) ? (
        <div className="space-y-6">
          {splitCategoriesList
            .filter((g) => String(g.category?.code || '').toUpperCase() !== 'CULTURE')
            .map((group) => (
              <div key={group.category.id} className="print-report-item break-after-page">
                <ReportDocumentShell
                  order={{ ...order, cultureResults: [] }}
                  categories={[group]}
                  settingsMap={settingsMap}
                  showCriticalInReport={showCriticalInReport}
                  showQrCodeInReport={showQrCodeInReport}
                  showArabicInReport={showArabicInReport}
                  wrapperClassName="print-page bg-white p-5 sm:p-8 md:p-10 rounded-2xl border border-slate-200 shadow-xl text-slate-900"
                  skipEmptyTests={!blankMode}
                  blankMode={blankMode}
                  showOrderStatus={false}
                  bannerStyle="underline"
                  footerVariant="consultant-line"
                  historyOrders={historyOrders}
                  overrideOrderConfig={config}
                />
              </div>
            ))}
          {hasCulture &&
            (order.cultureResults || []).map((culture: any, cIdx: number) => (
              <div
                key={culture.id || `culture-sheet-${cIdx}`}
                className="print-report-item break-after-page"
              >
                <ReportDocumentShell
                  order={{ ...order, cultureResults: [culture] }}
                  categories={[]}
                  settingsMap={settingsMap}
                  showCriticalInReport={showCriticalInReport}
                  showQrCodeInReport={showQrCodeInReport}
                  showArabicInReport={showArabicInReport}
                  wrapperClassName="print-page bg-white p-5 sm:p-8 md:p-10 rounded-2xl border border-slate-200 shadow-xl text-slate-900"
                  skipEmptyTests={!blankMode}
                  blankMode={blankMode}
                  showOrderStatus={false}
                  bannerStyle="underline"
                  footerVariant="consultant-line"
                  historyOrders={historyOrders}
                  overrideOrderConfig={{ ...config, customReportComment: undefined }}
                />
              </div>
            ))}
        </div>
      ) : (
        <div className="space-y-6">
          {autoSheets.map((sheet, idx) => (
            <div
              key={sheet.key}
              className={autoSheets.length > 1 ? 'print-report-item break-after-page' : undefined}
            >
              <ReportDocumentShell
                order={scopeOrderForSeparateSheet(order, sheet, autoSheets.length)}
                categories={sheet.categories}
                settingsMap={settingsMap}
                showCriticalInReport={showCriticalInReport}
                showQrCodeInReport={showQrCodeInReport}
                showArabicInReport={showArabicInReport}
                wrapperClassName="print-page bg-white p-5 sm:p-8 md:p-10 rounded-2xl border border-slate-200 shadow-xl text-slate-900"
                skipEmptyTests={!blankMode}
                blankMode={blankMode}
                showOrderStatus={false}
                bannerStyle="underline"
                footerVariant="consultant-line"
                historyOrders={historyOrders}
                overrideOrderConfig={
                  idx === 0 || !config.customReportComment
                    ? config
                    : { ...config, customReportComment: undefined }
                }
              />
            </div>
          ))}
        </div>
      )}

      {/* Microscopy Image Studio Modal */}
      <MicroscopyImageStudioModal
        orderId={order.id}
        isOpen={imageStudioOpen}
        onClose={() => setImageStudioOpen(false)}
        initialReports={order.microscopyImages || []}
        onSaved={(updatedReports) => {
          setOrder((prev: any) => ({ ...prev, microscopyImages: updatedReports }));
        }}
      />
    </div>
  );
}
