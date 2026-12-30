'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckSquare,
  Eye,
  FileSpreadsheet,
  Printer,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';

export interface CombinedReportTestEntry {
  id: string;
  code: string;
  name: string;
  nameAr?: string | null;
  resultValue: string;
  flag: string;
  hasEntered: boolean;
  isPrintedInDb: boolean;
}

export interface CombinedReportCategoryGroup {
  categoryId: string;
  categoryCode: string;
  categoryName: string;
  categoryNameAr?: string | null;
  isCulture?: boolean;
  hasCultureEntered?: boolean;
  cultureSummary?: string;
  tests: CombinedReportTestEntry[];
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  patientName: string;
  orderNumber: string;
  categories: CombinedReportCategoryGroup[];
  initialSelectedIds: Set<string>;
  initialCultureSelected: boolean;
  initialCategoryOrder?: string[];
  initialCustomTitle?: string;
  initialCustomComment?: string;
  showArabicNames?: boolean;
  submitting?: boolean;
  onApplyAndOpenReport: (params: {
    selectedTestIds: string[];
    includeCulture: boolean;
    categoryOrder: string[];
    customReportTitle: string;
    customReportComment: string;
    autoprint: boolean;
  }) => Promise<void> | void;
}

const FOLDED_PANEL_CODES = new Set([
  'CBC',
  'URINE',
  'STOOL',
  'SEMEN',
  'SEMEN5',
  'ESR',
  'CULTURE',
  'WIDAL',
  'BRUCELLA',
  'CROSS',
  'ABG',
  'HBELECTRO',
  'PROTELECTRO',
  'STONE',
  'CSF',
  'BONEMAR',
  'SUGARCURVE',
  'POSTCOIT',
  'TUBERCULIN',
  'ZN',
]);

const PT_CODES = new Set(['PT_PATIENT', 'PT_CONTROL', 'INR', 'PT_CONC', 'PT_RATIO']);

interface SelectableUnit {
  key: string;
  label: string;
  subLabel?: string | null;
  preview: string;
  testIds: string[];
  hasEntered: boolean;
  hasUnprinted: boolean;
  allPrinted: boolean;
  isCulture?: boolean;
}

function buildUnitsForGroup(
  grp: CombinedReportCategoryGroup,
  showArabicNames: boolean
): SelectableUnit[] {
  const uCode = String(grp.categoryCode || '').toUpperCase();
  if (grp.isCulture || uCode === 'CULTURE') {
    const hasEntered = Boolean(grp.hasCultureEntered);
    return [
      {
        key: `culture-${grp.categoryId}`,
        label: grp.categoryName || 'Microbiology & Culture',
        subLabel: showArabicNames ? grp.categoryNameAr : null,
        preview: grp.cultureSummary || (hasEntered ? 'Culture Ready' : '—'),
        testIds: grp.tests.map((t) => t.id),
        hasEntered,
        hasUnprinted: hasEntered,
        allPrinted: false,
        isCulture: true,
      },
    ];
  }

  if (FOLDED_PANEL_CODES.has(uCode)) {
    const entered = grp.tests.filter((t) => t.hasEntered);
    const allPrinted = entered.length > 0 && entered.every((t) => t.isPrintedInDb);
    const hasUnprinted = entered.some((t) => !t.isPrintedInDb);
    return [
      {
        key: `panel-${grp.categoryId}`,
        label: grp.categoryName,
        subLabel: showArabicNames ? grp.categoryNameAr : null,
        preview:
          entered.length > 0
            ? `${entered.length} نتائج مدخلة`
            : 'لم تُدخل النتيجة بعد',
        testIds: grp.tests.map((t) => t.id),
        hasEntered: entered.length > 0,
        hasUnprinted,
        allPrinted,
      },
    ];
  }

  const units: SelectableUnit[] = [];
  if (uCode === 'COAG') {
    const ptTests = grp.tests.filter((t) => PT_CODES.has(String(t.code).toUpperCase()));
    const nonPtTests = grp.tests.filter((t) => !PT_CODES.has(String(t.code).toUpperCase()));
    if (ptTests.length > 0) {
      const entered = ptTests.filter((t) => t.hasEntered);
      const ptVal = ptTests.find((t) => String(t.code).toUpperCase() === 'PT_PATIENT')?.resultValue;
      const inrVal = ptTests.find((t) => String(t.code).toUpperCase() === 'INR')?.resultValue;
      const previewParts = [
        ptVal ? `PT: ${ptVal}s` : '',
        inrVal ? `INR: ${inrVal}` : '',
      ].filter(Boolean);
      units.push({
        key: `pt-${grp.categoryId}`,
        label: 'PT (Prothrombin Time)',
        subLabel: showArabicNames ? 'زمن البروثرومبين والسيولة' : null,
        preview: previewParts.join(' • ') || (entered.length > 0 ? 'مدخل' : '—'),
        testIds: ptTests.map((t) => t.id),
        hasEntered: entered.length > 0,
        hasUnprinted: entered.some((t) => !t.isPrintedInDb),
        allPrinted: entered.length > 0 && entered.every((t) => t.isPrintedInDb),
      });
    }
    for (const t of nonPtTests) {
      units.push({
        key: `test-${t.id}`,
        label: t.name,
        subLabel: showArabicNames ? t.nameAr : null,
        preview: t.hasEntered ? t.resultValue : '—',
        testIds: [t.id],
        hasEntered: t.hasEntered,
        hasUnprinted: t.hasEntered && !t.isPrintedInDb,
        allPrinted: t.hasEntered && t.isPrintedInDb,
      });
    }
    return units;
  }

  for (const t of grp.tests) {
    units.push({
      key: `test-${t.id}`,
      label: t.name,
      subLabel: showArabicNames ? t.nameAr : null,
      preview: t.hasEntered ? t.resultValue : '—',
      testIds: [t.id],
      hasEntered: t.hasEntered,
      hasUnprinted: t.hasEntered && !t.isPrintedInDb,
      allPrinted: t.hasEntered && t.isPrintedInDb,
    });
  }
  return units;
}

export default function CombinedReportModal({
  isOpen,
  onClose,
  patientName,
  orderNumber,
  categories,
  initialSelectedIds,
  initialCultureSelected,
  initialCategoryOrder,
  initialCustomTitle = '',
  initialCustomComment = '',
  showArabicNames = true,
  submitting = false,
  onApplyAndOpenReport,
}: Props) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set(initialSelectedIds));
  const [cultureSelected, setCultureSelected] = useState<boolean>(initialCultureSelected);
  const [catOrder, setCatOrder] = useState<string[]>([]);
  const [customTitle, setCustomTitle] = useState<string>(initialCustomTitle);
  const [customComment, setCustomComment] = useState<string>(initialCustomComment);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedIds(new Set(initialSelectedIds));
    setCultureSelected(initialCultureSelected);
    const defaultIds = categories.map((c) => c.categoryId);
    if (initialCategoryOrder && initialCategoryOrder.length > 0) {
      const idxMap = new Map(initialCategoryOrder.map((id, i) => [id, i]));
      defaultIds.sort((a, b) => (idxMap.get(a) ?? 9999) - (idxMap.get(b) ?? 9999));
    }
    setCatOrder(defaultIds);
    setCustomTitle(initialCustomTitle || '');
    setCustomComment(initialCustomComment || '');
    setStatusNotice(null);
  }, [
    isOpen,
    categories,
    initialSelectedIds,
    initialCultureSelected,
    initialCategoryOrder,
    initialCustomTitle,
    initialCustomComment,
  ]);

  const orderedGroups = useMemo(() => {
    const idxMap = new Map(catOrder.map((id, i) => [id, i]));
    return [...categories].sort(
      (a, b) => (idxMap.get(a.categoryId) ?? 9999) - (idxMap.get(b.categoryId) ?? 9999)
    );
  }, [categories, catOrder]);

  if (!isOpen) return null;

  const allTestIds = categories.flatMap((g) => g.tests.map((t) => t.id));
  const hasCultureGroup = categories.some((g) => g.isCulture || g.categoryCode === 'CULTURE');
  const hasEnteredCulture = categories.some(
    (g) => (g.isCulture || g.categoryCode === 'CULTURE') && g.hasCultureEntered
  );

  const selectedUnitsCount = orderedGroups.reduce((sum, grp) => {
    const units = buildUnitsForGroup(grp, showArabicNames);
    return (
      sum +
      units.filter((u) =>
        u.isCulture ? cultureSelected : u.testIds.some((id) => selectedIds.has(id))
      ).length
    );
  }, 0);

  const totalUnitsCount = orderedGroups.reduce(
    (sum, grp) => sum + buildUnitsForGroup(grp, showArabicNames).length,
    0
  );

  const toggleUnit = (unit: SelectableUnit) => {
    setStatusNotice(null);
    if (unit.isCulture) {
      setCultureSelected((prev) => !prev);
      return;
    }
    setSelectedIds((prev) => {
      const next = new Set(prev);
      const allIn = unit.testIds.every((id) => next.has(id));
      unit.testIds.forEach((id) => {
        if (allIn) next.delete(id);
        else next.add(id);
      });
      return next;
    });
  };

  const toggleGroup = (grp: CombinedReportCategoryGroup) => {
    setStatusNotice(null);
    const units = buildUnitsForGroup(grp, showArabicNames);
    const allGroupChecked = units.every((u) =>
      u.isCulture ? cultureSelected : u.testIds.every((id) => selectedIds.has(id))
    );
    if (grp.isCulture || grp.categoryCode === 'CULTURE') {
      setCultureSelected(!allGroupChecked);
    }
    setSelectedIds((prev) => {
      const next = new Set(prev);
      grp.tests.forEach((t) => {
        if (allGroupChecked) next.delete(t.id);
        else next.add(t.id);
      });
      return next;
    });
  };

  const moveCategory = (categoryId: string, dir: -1 | 1) => {
    const ids = orderedGroups.map((g) => g.categoryId);
    const idx = ids.indexOf(categoryId);
    const nextIdx = idx + dir;
    if (idx < 0 || nextIdx < 0 || nextIdx >= ids.length) return;
    const copy = [...ids];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    setCatOrder(copy);
  };

  const handleSelectAll = () => {
    setStatusNotice(null);
    setSelectedIds(new Set(allTestIds));
    setCultureSelected(hasCultureGroup);
  };

  const handleSelectEnteredOnly = () => {
    setStatusNotice(null);
    const next = new Set<string>();
    categories.forEach((g) => {
      if (g.isCulture || g.categoryCode === 'CULTURE') return;
      if (FOLDED_PANEL_CODES.has(String(g.categoryCode || '').toUpperCase())) {
        if (g.tests.some((t) => t.hasEntered)) g.tests.forEach((t) => next.add(t.id));
      } else {
        g.tests.forEach((t) => {
          if (t.hasEntered) next.add(t.id);
        });
      }
    });
    setSelectedIds(next);
    setCultureSelected(hasEnteredCulture);
    if (next.size === 0 && !hasEnteredCulture) {
      setStatusNotice('لا توجد نتائج مدخلة لهذا المريض بعد.');
    }
  };

  const handleSelectUnprintedOnly = () => {
    setStatusNotice(null);
    const next = new Set<string>();
    categories.forEach((g) => {
      const uCode = String(g.categoryCode || '').toUpperCase();
      if (g.isCulture || uCode === 'CULTURE') return;
      if (FOLDED_PANEL_CODES.has(uCode)) {
        const entered = g.tests.filter((t) => t.hasEntered);
        if (entered.some((t) => !t.isPrintedInDb)) {
          g.tests.forEach((t) => next.add(t.id));
        }
      } else {
        g.tests.forEach((t) => {
          if (t.hasEntered && !t.isPrintedInDb) next.add(t.id);
        });
      }
    });
    setSelectedIds(next);
    setCultureSelected(hasEnteredCulture);
    if (next.size === 0 && !hasEnteredCulture) {
      setStatusNotice('جميع النتائج المدخلة تمت طباعتها مسبقاً أو لم تُسجل نتائج جديدة بعد.');
    }
  };

  const handleClearSelection = () => {
    setStatusNotice(null);
    setSelectedIds(new Set());
    setCultureSelected(false);
  };

  const handleSubmit = (autoprint: boolean) => {
    if (selectedIds.size === 0 && !cultureSelected) {
      setStatusNotice('يرجى اختيار تحليل واحد على الأقل قبل إنشاء التقرير المجمع.');
      return;
    }
    void onApplyAndOpenReport({
      selectedTestIds: Array.from(selectedIds),
      includeCulture: cultureSelected,
      categoryOrder: orderedGroups.map((g) => g.categoryId),
      customReportTitle: customTitle.trim(),
      customReportComment: customComment.trim(),
      autoprint,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      dir="rtl"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-[24px] border border-[#F0F0F0] shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header — Vora Light */}
        <div className="px-5 py-4 bg-white border-b border-[#F0F0F0] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#EEF2FF] text-[#2953E8] flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-sm sm:text-base text-[#0F0F0F] truncate">
                إعداد التقرير المجمع (تحديد وترتيب التحاليل للطباعة)
              </h3>
              <p className="text-[11px] text-[#595959] truncate">
                {patientName} • كود الطلب: <span className="font-mono font-bold text-[#2953E8]">{orderNumber}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-2 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] text-[#404040] cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Presets Bar */}
        <div className="px-5 py-3 bg-[#F8F9FC] border-b border-[#F0F0F0] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleSelectUnprintedOnly}
              className="px-3.5 py-1.5 rounded-full brand-blue-pill text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>النتائج المدخلة ولم تُطبع بعد</span>
            </button>
            <button
              type="button"
              onClick={handleSelectEnteredOnly}
              className="px-3.5 py-1.5 rounded-full bg-white hover:bg-[#EEF2FF] text-[#404040] hover:text-[#2953E8] border border-[#EAEAEA] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span>المدخلة فقط</span>
            </button>
            <button
              type="button"
              onClick={handleSelectAll}
              className="px-3 py-1.5 rounded-pill bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckSquare className="w-3.5 h-3.5 text-blue-600" />
              <span>تحديد الكل</span>
            </button>
            <button
              type="button"
              onClick={handleClearSelection}
              className="px-3 py-1.5 rounded-pill bg-white hover:bg-slate-100 text-slate-600 border border-slate-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إلغاء الكل</span>
            </button>
          </div>

          <span className="text-xs font-extrabold text-slate-700 bg-white px-3 py-1 rounded-pill border border-slate-200">
            المحدد: <span className="text-blue-600 font-mono">{selectedUnitsCount}</span> /{' '}
            <span className="font-mono">{totalUnitsCount}</span>
          </span>
        </div>

        {/* Scrollable Ordered Categories & Selectable Tests */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-3 bg-slate-100/70">
          {statusNotice && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold">
              {statusNotice}
            </div>
          )}

          {orderedGroups.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500 font-bold">
              لا توجد تحاليل مسجلة في هذا الطلب.
            </div>
          ) : (
            orderedGroups.map((grp, grpIndex) => {
              const units = buildUnitsForGroup(grp, showArabicNames);
              const allGroupChecked =
                units.length > 0 &&
                units.every((u) =>
                  u.isCulture ? cultureSelected : u.testIds.every((id) => selectedIds.has(id))
                );

              return (
                <div
                  key={grp.categoryId}
                  className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden"
                >
                  {/* Group Header + Reorder */}
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2.5 cursor-pointer min-w-0">
                      <input
                        type="checkbox"
                        checked={allGroupChecked}
                        onChange={() => toggleGroup(grp)}
                        className="h-4 w-4 rounded border-slate-400 text-blue-600 accent-blue-600 cursor-pointer shrink-0"
                      />
                      <span className="font-black text-xs sm:text-sm text-slate-900 truncate">
                        {grp.categoryName}
                      </span>
                      {showArabicNames && grp.categoryNameAr && (
                        <span className="text-xs font-arabic text-slate-500 truncate">
                          ({grp.categoryNameAr})
                        </span>
                      )}
                    </label>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={grpIndex === 0}
                        onClick={() => moveCategory(grp.categoryId, -1)}
                        title="تحريك القسم لأعلى في التقرير"
                        className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={grpIndex === orderedGroups.length - 1}
                        onClick={() => moveCategory(grp.categoryId, 1)}
                        title="تحريك القسم لأسفل في التقرير"
                        className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Tests inside group */}
                  <div className="divide-y divide-slate-100">
                    {units.map((unit) => {
                      const checked = unit.isCulture
                        ? cultureSelected
                        : unit.testIds.some((id) => selectedIds.has(id));

                      return (
                        <label
                          key={unit.key}
                          className={`flex items-center justify-between gap-3 px-4 py-2.5 cursor-pointer transition-colors ${
                            checked ? 'bg-blue-50/45 hover:bg-blue-50/80' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleUnit(unit)}
                              className="h-4 w-4 rounded border-slate-400 text-blue-600 accent-blue-600 cursor-pointer shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-bold text-slate-900 truncate" dir="ltr">
                                {unit.label}
                              </div>
                              {unit.subLabel && (
                                <div className="text-[11px] font-arabic text-slate-500 truncate">
                                  {unit.subLabel}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              dir="ltr"
                              className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md ${
                                unit.hasEntered
                                  ? 'bg-slate-100 text-slate-900'
                                  : 'text-slate-400'
                              }`}
                            >
                              {unit.preview}
                            </span>

                            {!unit.hasEntered ? (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200">
                                لم يُدخل
                              </span>
                            ) : unit.allPrinted && !unit.hasUnprinted ? (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                مطبوع
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                                لم يُطبع
                              </span>
                            )}
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}

          {/* Optional Combined Report Title & Comment */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1 block">
                <span className="font-bold text-slate-700">عنوان التقرير المجمع (اختياري)</span>
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="اتركه فارغاً لاستخدام العنوان التلقائي (REPORT / ...)"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-slate-900"
                />
              </label>
              <label className="space-y-1 block">
                <span className="font-bold text-slate-700">ملاحظة / تعليق أسفل التقرير (اختياري)</span>
                <input
                  type="text"
                  value={customComment}
                  onChange={(e) => setCustomComment(e.target.value)}
                  placeholder="اكتب تعليقاً أو ملاحظة سريرية مخصصة لهذا التقرير المجمع..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-slate-900"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-pill bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
          >
            إلغاء (Esc)
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSubmit(false)}
              className="px-4 py-2 rounded-pill ds-btn-blue-soft text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Eye className="w-4 h-4" />
              <span>{submitting ? 'جاري التجهيز...' : 'معاينة التقرير المجمع'}</span>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSubmit(true)}
              className="px-5 py-2 rounded-pill ds-btn-primary text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Printer className="w-4 h-4" />
              <span>{submitting ? 'جاري التجهيز...' : 'طباعة التقرير المجمع'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
