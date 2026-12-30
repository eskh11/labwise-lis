import React from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  formatReportCategoryTitle,
  getRealLabDepartmentHeader,
  hasEnteredResultValue,
  isResultPrinted,
  type ReportCategoryGroup,
} from '@/lib/reportHelpers';
import { selectMatchingReferenceRange } from '@/lib/referenceRangeHelper';
import {
  filterVerifiedCultureResults,
  resolveEffectiveHiddenTestCodes,
  type HighlightStyle,
  type OrderReportConfig,
  type ReportAppearanceOptions,
} from '@/lib/reportAppearance';
import { computeRealLabCbcComment } from '@/lib/cbcAutoComment';
import ReportSemenSection from '@/components/ReportSemenSection';

interface ReportResultsRowsProps {
  order: any;
  categories: ReportCategoryGroup[];
  showCriticalInReport: boolean;
  showArabicInReport: boolean;
  skipEmptyTests?: boolean;
  blankMode?: boolean;
  bannerStyle?: 'underline' | 'accent-pill';
  appearance?: Partial<ReportAppearanceOptions>;
  orderConfig?: OrderReportConfig;
  effectiveHiddenTestCodes?: Set<string>;
}

function getHighlightStyle(flag: string, style: HighlightStyle, showCriticalInReport: boolean) {
  const f = String(flag || 'normal').toLowerCase();
  const isCritical = f.includes('critical') || f === 'panic';
  const isLow = f === 'low' || f === 'critical_low';
  const isHigh = f === 'high' || f === 'critical_high';
  const isAbn = isCritical || isLow || isHigh || f === 'abnormal';

  if (isCritical && showCriticalInReport) {
    return {
      pillClass: 'text-white bg-red-600 font-black px-2.5 py-0.5 rounded-sm',
      flagLabel: 'CRITICAL',
      isCritical: true,
      isAbn: true,
    };
  }
  if (!isAbn) {
    return {
      pillClass: 'text-slate-900 font-semibold',
      flagLabel: '',
      isCritical: false,
      isAbn: false,
    };
  }

  let bg = 'text-slate-950 font-extrabold';
  if (style === 'gray') bg = 'bg-slate-200/95 text-slate-950 font-extrabold px-2 py-0.5 rounded-[2px]';
  else if (style === 'yellow') bg = 'bg-yellow-300 text-slate-950 font-extrabold px-2 py-0.5 rounded-[2px]';

  const flagLabel = isHigh ? 'H' : isLow ? 'L' : '';
  return {
    pillClass: bg,
    flagLabel,
    isCritical: false,
    isAbn: true,
  };
}

function splitMultiFindingParts(val: string): Array<{ label: string; qty?: string }> {
  // Split strings like "Uric Acid (++) / Calcium oxalate (Few)" or "Ascaris (Few); Giardia"
  const rawParts = val
    .split(/\s*[\/;|]\s*|\s*,\s*(?=[A-Z])/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (rawParts.length <= 1) {
    const m = val.match(/^(.*?)\s*\(([^)]+)\)$/);
    if (m) return [{ label: m[1].trim(), qty: m[2].trim() }];
    return [{ label: val }];
  }
  return rawParts.map((part) => {
    const m = part.match(/^(.*?)\s*\(([^)]+)\)$/);
    if (m) return { label: m[1].trim(), qty: m[2].trim() };
    return { label: part };
  });
}

function getUrineSectionLabel(code?: string): string {
  const c = String(code || '').toUpperCase();
  if (['U_VOL', 'U_COL', 'U_ODOR', 'U_ASP', 'U_DEP'].includes(c)) return 'Physical Examination:';
  if (['U_PH', 'U_ALB', 'U_GLU', 'U_ACET', 'U_NIT', 'U_SG', 'U_BIL', 'U_URO', 'U_LEUC', 'U_BLD'].includes(c)) {
    return 'Chemical Examination:';
  }
  return 'Microscopic Examination:';
}

function getStoolSectionLabel(code?: string): string {
  const c = String(code || '').toUpperCase();
  if (['S_COL', 'S_ODOR', 'S_MUC', 'S_CONS', 'S_BLD', 'FOBT'].includes(c)) {
    return 'Physical Examination:';
  }
  return 'Microscopic Examination:';
}

export function ReportCategoryRows({
  order,
  categories,
  showCriticalInReport,
  showArabicInReport,
  skipEmptyTests = true,
  blankMode = false,
  appearance,
  orderConfig,
  effectiveHiddenTestCodes,
}: ReportResultsRowsProps) {
  const highlightStyle: HighlightStyle = appearance?.highlightStyle || 'gray';
  const showSectionHeaders = appearance?.showSectionHeaders !== false;
  const showBulletSymbols = appearance?.showBulletSymbols !== false;
  const showAutoCbcComment = appearance?.showAutoCbcComment !== false;
  const showPairedUrineInGlucose = appearance?.showPairedUrineInGlucose !== false;
  const showInterpretations = appearance?.showInterpretations !== false;
  const semenTemplate = appearance?.semenTemplate || 'auto';
  const rowPadClass =
    appearance?.lineSpacing === 'compact'
      ? 'py-0.5 print:py-[1px]'
      : appearance?.lineSpacing === 'relaxed'
      ? 'py-2 print:py-1.5'
      : 'py-1 print:py-0.5';

  const hiddenCatSet = new Set(orderConfig?.hiddenCategoryIds || []);
  const hiddenTestSet =
    effectiveHiddenTestCodes ?? resolveEffectiveHiddenTestCodes(undefined, orderConfig);
  const refOverrides = orderConfig?.refRangeOverrides || {};
  const interpOverrides = orderConfig?.interpretationOverrides || {};
  const unprintedOnly = Boolean(orderConfig?.unprintedOnly);

  // Apply custom category sort order if specified in Report Studio
  const orderedCategories = [...categories].filter((g) => !hiddenCatSet.has(g.category.id));
  if (orderConfig?.categoryOrder && orderConfig.categoryOrder.length > 0) {
    const orderIdx = new Map(orderConfig.categoryOrder.map((id, idx) => [id, idx]));
    orderedCategories.sort((a, b) => {
      const ia = orderIdx.get(a.category.id) ?? 9999;
      const ib = orderIdx.get(b.category.id) ?? 9999;
      return ia - ib;
    });
  }

  const preparedCategories = orderedCategories
    .map(({ category: cat, tests }) => {
      const visibleTests = tests.filter((test: any) => {
        if (hiddenTestSet.has(String(test.code || '').toUpperCase())) return false;
        const res = order.testResults.find((r: any) => r.testDefinitionId === test.id);
        if (skipEmptyTests && !(res && hasEnteredResultValue(res.resultValue))) {
          return false;
        }
        if (unprintedOnly && res && isResultPrinted(res)) {
          return false;
        }
        return true;
      });
      return { cat, tests, visibleTests };
    })
    .filter(({ visibleTests }) => visibleTests.length > 0);

  if (
    preparedCategories.length === 0 &&
    filterVerifiedCultureResults(order.cultureResults).length === 0
  ) {
    return (
      <tr className="block sm:table-row print:table-row">
        <td className="block sm:table-cell print:table-cell py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
          لم يتم تسجيل نتائج مخبرية لهذا الطلب بعد — لا تُطبع الفحوصات الفارغة
        </td>
      </tr>
    );
  }

  const isCombined = preparedCategories.length > 1;
  const mainTitle =
    orderConfig?.customReportTitle?.trim() ||
    getRealLabDepartmentHeader(
      preparedCategories.map((p) => ({ category: p.cat, tests: p.visibleTests }))
    );

  // Check if order also has Urine Sugar/Acetone results to pair inside Blood Glucose (Image 5)
  const findOrderValByCode = (code: string) => {
    const match = (order.testResults || []).find(
      (r: any) => String(r.testDefinition?.code || '').toUpperCase() === code
    );
    return match && hasEnteredResultValue(match.resultValue) ? String(match.resultValue) : null;
  };
  const urineSugarVal = findOrderValByCode('U_GLU');
  const urineAcetVal = findOrderValByCode('U_ACET');

  const bulletSymbol = showBulletSymbols ? '▲' : '';
  const subBulletSymbol = showBulletSymbols ? '•' : '';

  return (
    <>
      {/* Main RealLab Department Header ("URINALYSIS REPORT", "HEMATOLOGY REPORT", "REPORT") */}
      {preparedCategories.length > 0 && !(preparedCategories.length === 1 && (preparedCategories[0].cat.code === 'SEMEN' || preparedCategories[0].cat.code === 'SEMEN5')) && (
        <tr className="block sm:table-row print:table-row">
          <td className="block sm:table-cell print:table-cell pt-1 pb-2.5 print:pb-1.5 text-center">
            <h2 className="font-black underline text-lg sm:text-xl print:text-[18px] tracking-wider uppercase text-slate-900 font-serif">
              {mainTitle}
            </h2>
          </td>
        </tr>
      )}

      {preparedCategories.map(({ cat, tests, visibleTests }) => {
        // 1. Dedicated Semen Templates (Images 8, 9, 10)
        if (cat.code === 'SEMEN' || cat.code === 'SEMEN5') {
          const customInterp = interpOverrides[cat.code] ?? cat.interpretation;
          return (
            <tr key={cat.id} className="block sm:table-row print:table-row">
              <td className="block sm:table-cell print:table-cell p-0 pb-3 align-top">
                <ReportSemenSection
                  order={order}
                  category={cat}
                  tests={tests}
                  mode={semenTemplate}
                  highlightStyle={highlightStyle}
                  showBulletSymbols={showBulletSymbols}
                  refRangeOverrides={refOverrides}
                  hiddenTestCodes={hiddenTestSet}
                />
                {showInterpretations && customInterp && (
                  <div className="mt-3 pt-2 border-t border-slate-200 text-[10.5px] text-slate-700 whitespace-pre-line">
                    {customInterp}
                  </div>
                )}
              </td>
            </tr>
          );
        }

        // 2. Specialized RealLab Hematology / CBC Renderer (Image 3)
        if (cat.code === 'CBC') {
          const resultByCode = new Map<string, { test: any; res: any; val: string; flag: string; ref: string }>();
          for (const t of tests) {
            const c = String(t.code || '').toUpperCase();
            if (hiddenTestSet.has(c)) continue;
            const res = order.testResults.find((r: any) => r.testDefinitionId === t.id);
            const val = res && hasEnteredResultValue(res.resultValue) ? String(res.resultValue).trim() : '';
            const range = selectMatchingReferenceRange(
              t.referenceRanges,
              order.patient.gender,
              order.patient.ageYears,
              order.patient.ageValue,
              order.patient.ageUnit
            );
            resultByCode.set(c, {
              test: t,
              res,
              val,
              flag: res?.flag || 'normal',
              ref: refOverrides[t.id] ?? (range?.displayText || ''),
            });
          }

          const wbcNum = Number.parseFloat(resultByCode.get('WBC')?.val || '');
          const hgbNum = Number.parseFloat(resultByCode.get('HGB')?.val || '');

          const coreCodes = ['HGB', 'RBC', 'HCT', 'HGB_PCT', 'MCV', 'MCH', 'MCHC', 'RDW_CV', 'PLT'];
          const pltSubCodes = ['PCT', 'MPV', 'PDW'];
          const diffRows: Array<{ label: string; pctCode: string; absCode: string; indent?: boolean }> = [
            { label: 'Neutrophil', pctCode: 'NEU_PCT', absCode: 'NEU_ABS' },
            { label: 'Segmented', pctCode: 'SEGM_PCT', absCode: 'SEGM_ABS', indent: true },
            { label: 'Band', pctCode: 'BAND_PCT', absCode: 'BAND_ABS', indent: true },
            { label: 'Lymphocytes', pctCode: 'LYM_PCT', absCode: 'LYM_ABS' },
            { label: 'Monocytes', pctCode: 'MON_PCT', absCode: 'MON_ABS' },
            { label: 'Eosinophils', pctCode: 'EOS_PCT', absCode: 'EOS_ABS' },
            { label: 'Basophils', pctCode: 'BAS_PCT', absCode: 'BAS_ABS' },
          ];
          const extraCbcCodes: string[] = [
            'CBC_NRBC',
            'CBC_PROMYEL',
            'CBC_MYEL',
            'CBC_JUVENILE',
            'CBC_BLAST',
            'RETIC',
            'G6PD_QUANT',
            'G6PD_QUAL',
            'LE_CELL',
            'PERIPH_SMEAR',
          ];

          const manualCbcComment = blankMode ? null : resultByCode.get('CBC_COMMENT')?.val;
          const autoCbcComment =
            !blankMode && showAutoCbcComment && !manualCbcComment
              ? computeRealLabCbcComment(
                  tests,
                  order.testResults,
                  order.patient.gender,
                  order.patient.ageYears,
                  {
                    ageValue: order.patient.ageValue,
                    ageUnit: order.patient.ageUnit,
                  }
                )
              : null;
          const finalCbcComment = manualCbcComment || autoCbcComment;

          const renderSimpleCbcRow = (code: string, indented = false) => {
            if (hiddenTestSet.has(code.toUpperCase())) return null;
            let entry = resultByCode.get(code);
            // Auto-compute Hgb % display if Hgb entered & HGB_PCT not stored in DB
            let val = blankMode ? '' : entry?.val || '';
            if (!blankMode && code === 'HGB_PCT' && !val && Number.isFinite(hgbNum) && hgbNum > 0) {
              val = ((hgbNum / 16) * 100).toFixed(2);
            }
            if (!blankMode && (!val || (unprintedOnly && entry?.res && isResultPrinted(entry.res)))) return null;
            if (blankMode && !entry?.test) return null;
            const flag = blankMode ? 'normal' : entry?.flag || 'normal';
            const hs = getHighlightStyle(flag, highlightStyle, showCriticalInReport);
            const tName =
              code === 'HGB'
                ? 'Hgb (Hemoglobin)'
                : code === 'RBC'
                ? 'RBCs (Red Blood Cells)'
                : code === 'HCT'
                ? 'Hct (Hematocrit)'
                : code === 'HGB_PCT'
                ? 'Hgb %'
                : code === 'PLT'
                ? 'Plt (Platelet)'
                : entry?.test?.name || code;
            const unit = entry?.test?.unit ? ` ${entry.test.unit}` : '';
            return (
              <tr key={code} className="report-row-keep text-[13px] sm:text-[13.5px] print:text-[12.5px]">
                <td className={`${rowPadClass} ${indented ? 'pl-8' : 'pl-2'} font-bold text-slate-900`}>
                  <span className="inline-block w-3.5 text-[11px] text-slate-700">
                    {indented ? subBulletSymbol : bulletSymbol}
                  </span>
                  <span>{tName}</span>
                </td>
                <td className={`${rowPadClass} text-center font-bold text-slate-700 w-3`}>:</td>
                <td className={`${rowPadClass} px-2`}>
                  {blankMode ? (
                    <span className="inline-block min-w-[76px] border-b border-dotted border-slate-400">&nbsp;</span>
                  ) : (
                    <span className={hs.pillClass}>{val}</span>
                  )}
                </td>
                <td className={`${rowPadClass} px-2 font-bold text-slate-900 w-10 text-center`}>
                  {hs.flagLabel}
                </td>
                <td className={`${rowPadClass} px-2 text-slate-800 font-medium text-[12.5px] print:text-[12px]`} colSpan={2}>
                  {entry?.ref ? `${entry.ref}${unit && !entry.ref.includes(entry.test?.unit || '') ? unit : ''}` : ''}
                </td>
              </tr>
            );
          };

          const wbcEntry = resultByCode.get('WBC');
          const showDiffAbsCol = diffRows.some((d) => !hiddenTestSet.has(d.absCode.toUpperCase()));
          const hasAnyDiff =
            blankMode ||
            diffRows.some((d) => {
              const absVal = hiddenTestSet.has(d.absCode.toUpperCase())
                ? ''
                : resultByCode.get(d.absCode)?.val;
              return Boolean(resultByCode.get(d.pctCode)?.val || absVal);
            });

          return (
            <tr key={cat.id} className="block sm:table-row print:table-row">
              <td className="block sm:table-cell print:table-cell p-0 pb-3 align-top" dir="ltr">
                <div className="space-y-2">
                  <div className="grid grid-cols-12 gap-x-2 items-baseline border-b border-slate-300 pb-1">
                    <div className="col-span-7 sm:col-span-8 print:col-span-8 font-bold underline text-[13.5px] sm:text-base print:text-[14.5px] text-slate-900 leading-snug">
                      {showSectionHeaders ? 'Blood Picture:' : ''}
                    </div>
                    <div className="col-span-5 sm:col-span-4 print:col-span-4 font-bold underline text-[12.5px] sm:text-base print:text-[14.5px] text-slate-900 leading-snug text-right sm:text-left print:text-left">
                      Reference Range :
                    </div>
                  </div>

                  <table className="w-full border-collapse text-left">
                    <tbody>
                      {coreCodes.map((c) => renderSimpleCbcRow(c, false))}
                      {pltSubCodes.map((c) => renderSimpleCbcRow(c, true))}
                      {renderSimpleCbcRow('WBC', false)}
                    </tbody>
                  </table>

                  {hasAnyDiff && (
                    <div className="pt-1.5 overflow-x-auto print:overflow-visible">
                      <table className="w-full min-w-[420px] sm:min-w-0 border-y border-slate-500 border-collapse text-[12.5px] sm:text-[13px] print:text-[12px]">
                        <thead>
                          <tr className="border-b border-slate-400 text-slate-900 italic font-bold">
                            <th className="py-1.5 pl-8 text-left w-[30%]">Test</th>
                            <th className="py-1.5 w-3" />
                            <th className={`py-1.5 text-center ${showDiffAbsCol ? 'w-[28%]' : 'w-[50%]'}`} colSpan={3}>
                              Relative count %
                            </th>
                            {showDiffAbsCol && (
                              <th className="py-1.5 text-center w-[34%]" colSpan={3}>
                                Absolute count K/uL
                              </th>
                            )}
                          </tr>
                        </thead>
                        <tbody>
                          {diffRows.map((d) => {
                            const pct = resultByCode.get(d.pctCode);
                            const absHidden = hiddenTestSet.has(d.absCode.toUpperCase());
                            const abs = absHidden ? undefined : resultByCode.get(d.absCode);
                            const pctNum = Number.parseFloat(pct?.val || '');
                            const computedAbsVal = absHidden
                              ? ''
                              : abs?.val ||
                                (Number.isFinite(wbcNum) && wbcNum > 0 && Number.isFinite(pctNum)
                                  ? ((wbcNum * pctNum) / 100).toFixed(2)
                                  : '');
                            if (!blankMode && !pct?.val && !computedAbsVal) return null;
                            if (blankMode && !pct?.test && !abs?.test) return null;

                            const hsPct = getHighlightStyle(pct?.flag || 'normal', highlightStyle, showCriticalInReport);
                            const absFlag = abs?.flag || 'normal';
                            const hsAbs = getHighlightStyle(absFlag, highlightStyle, showCriticalInReport);

                            return (
                              <tr key={d.pctCode} className="report-row-keep">
                                <td className={`${rowPadClass} ${d.indent ? 'pl-10' : 'pl-3'} font-bold text-slate-900`}>
                                  {!d.indent && subBulletSymbol ? (
                                    <span className="inline-block w-3.5 text-[11px]">{subBulletSymbol}</span>
                                  ) : (
                                    <span className="inline-block w-3.5" />
                                  )}
                                  <span>{d.label}</span>
                                </td>
                                <td className={`${rowPadClass} text-center font-bold`}>:</td>
                                <td className={`${rowPadClass} text-center`}>
                                  <span className={hsPct.pillClass}>{pct?.val || ''}</span>
                                </td>
                                <td className={`${rowPadClass} text-center font-bold w-6`}>
                                  {hsPct.flagLabel}
                                </td>
                                <td className={`${rowPadClass} text-left text-slate-800 font-mono text-[12px] print:text-[11.5px]`}>
                                  {pct?.ref || ''}
                                </td>
                                {showDiffAbsCol && (
                                  <>
                                    <td className={`${rowPadClass} text-center`}>
                                      <span className={hsAbs.pillClass}>{computedAbsVal}</span>
                                    </td>
                                    <td className={`${rowPadClass} text-center font-bold w-6`}>
                                      {hsAbs.flagLabel}
                                    </td>
                                    <td className={`${rowPadClass} text-left text-slate-800 font-mono text-[12px] print:text-[11.5px]`}>
                                      {abs?.ref || ''}
                                    </td>
                                  </>
                                )}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {!blankMode && extraCbcCodes.some((c) => resultByCode.get(c)?.val) && (
                    <table className="w-full border-collapse text-left pt-1">
                      <tbody>{extraCbcCodes.map((c) => renderSimpleCbcRow(c, false))}</tbody>
                    </table>
                  )}

                  {finalCbcComment && (
                    <div className="pt-2.5 flex items-start gap-3 text-[13px] print:text-[12.5px]">
                      <span className="font-extrabold text-slate-900 whitespace-nowrap">Comment :</span>
                      <p className="font-semibold text-slate-900 leading-snug">{finalCbcComment}</p>
                    </div>
                  )}
                </div>
              </td>
            </tr>
          );
        }

        // 3. Standard & Customized RealLab Sections (Urine, Stool, Glucose+Urine, Widal, Endocrinology, LFT, KFT, Lipids...)
        const sectionHeading = showSectionHeaders ? formatReportCategoryTitle(cat) : '';
        const customCatInterp = interpOverrides[cat.code] ?? cat.interpretation;
        const testInterps = visibleTests
          .map((t: any) => t.interpretation)
          .filter(Boolean);

        return (
          <tr key={cat.id} className="report-category-outer-row block sm:table-row print:table-row">
            <td className="block sm:table-cell print:table-cell p-0 pb-3 print:pb-2 align-top" dir="ltr">
              <div className="report-category-block space-y-1">
                <div className="grid grid-cols-12 gap-x-2 items-baseline border-b border-slate-300 pb-1">
                  <div className="col-span-7 sm:col-span-8 print:col-span-8 font-bold underline text-[13.5px] sm:text-base print:text-[14.5px] text-slate-900 leading-snug">
                    {sectionHeading}
                    {showArabicInReport && cat.nameAr ? (
                      <span className="text-xs font-arabic text-slate-500 no-underline mr-2 ml-2">
                        ({cat.nameAr})
                      </span>
                    ) : null}
                  </div>
                  <div className="col-span-5 sm:col-span-4 print:col-span-4 font-bold underline text-[12.5px] sm:text-base print:text-[14.5px] text-slate-900 leading-snug text-right sm:text-left print:text-left">
                    Reference Range :
                  </div>
                </div>

                <table className="w-full border-collapse text-left text-[13px] sm:text-[13.5px] print:text-[12.5px] sm:table-fixed print:table-fixed">
                  <tbody>
                    {visibleTests.map((test: any, testIdx: number) => {
                      const prevTest = testIdx > 0 ? visibleTests[testIdx - 1] : null;
                      const tCode = String(test.code || '').toUpperCase();

                      let subSection: string | null = null;
                      if (showSectionHeaders && cat.code === 'URINE') {
                        const cur = getUrineSectionLabel(tCode);
                        const prev = prevTest ? getUrineSectionLabel(prevTest.code) : '';
                        if (cur !== prev) subSection = cur;
                      } else if (showSectionHeaders && cat.code === 'STOOL') {
                        const cur = getStoolSectionLabel(tCode);
                        const prev = prevTest ? getStoolSectionLabel(prevTest.code) : '';
                        if (cur !== prev) subSection = cur;
                      }

                      const res = order.testResults.find((r: any) => r.testDefinitionId === test.id);
                      const val = res && hasEnteredResultValue(res.resultValue) ? String(res.resultValue).trim() : '—';
                      const flag = res ? res.flag || 'normal' : 'normal';
                      const range = selectMatchingReferenceRange(
                        test.referenceRanges,
                        order.patient.gender,
                        order.patient.ageYears,
                        order.patient.ageValue,
                        order.patient.ageUnit
                      );
                      const refText = refOverrides[test.id] ?? (range ? range.displayText : '—');
                      const hs = getHighlightStyle(flag, highlightStyle, showCriticalInReport);
                      const isNumeric = val !== '—' && /^-?\d+(\.\d+)?$/.test(val);

                      // Nested multi-sub-row handling for Urine Crystal / Stool Parasites / Undigested Food (Images 1 & 2)
                      const isMultiFinding =
                        (tCode === 'U_CRYS' || tCode === 'S_PARAS' || tCode === 'S_HELM' || tCode === 'S_FOOD') &&
                        (val.includes('(') || val.includes('/') || val.includes(';') || val.includes(','));

                      const subFindings = isMultiFinding ? splitMultiFindingParts(val) : null;

                      // Check if Blood Glucose should display nested Urine Sample (Image 5)
                      const isGlucoseParent =
                        showPairedUrineInGlucose &&
                        cat.code === 'GLUCOSE' &&
                        ['FBG', 'PPBG', 'RBS'].includes(tCode);
                      const pairedGlueKey = tCode as 'FBG' | 'PPBG' | 'RBS';
                      const pairedGlu =
                        orderConfig?.pairedGlucoseUrine?.[pairedGlueKey]?.glucose ??
                        urineSugarVal ??
                        'No Sample';
                      const pairedAcet =
                        orderConfig?.pairedGlucoseUrine?.[pairedGlueKey]?.acetone ??
                        urineAcetVal ??
                        'No Sample';

                      return (
                        <React.Fragment key={test.id}>
                          {subSection && (
                            <tr>
                              <td
                                colSpan={4}
                                className="pt-2 pb-1 pl-3 font-extrabold underline text-[13.5px] print:text-[13px] text-slate-900"
                              >
                                {showBulletSymbols && <span className="mr-1.5 text-[11px]">•</span>}
                                {subSection}
                              </td>
                            </tr>
                          )}

                          {subFindings && subFindings.length > 0 && subFindings[0].qty ? (
                            subFindings.map((sf, sfIdx) => (
                              <tr key={`${test.id}-sf-${sfIdx}`} className="report-row-keep">
                                <td className={`${rowPadClass} w-[38%] ${cat.code === 'URINE' || cat.code === 'STOOL' ? 'pl-6' : 'pl-2'} font-semibold text-slate-900`}>
                                  {sfIdx === 0 ? (
                                    <>
                                      {showBulletSymbols && <span className="mr-1.5 text-[11px] text-slate-600">•</span>}
                                      <span>{test.name}</span>
                                    </>
                                  ) : null}
                                </td>
                                <td className={`${rowPadClass} w-[3%] text-center font-bold text-slate-700`}>:</td>
                                <td className={`${rowPadClass} w-[31%] px-1`}>
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className={hs.pillClass}>{sf.label}</span>
                                    {sf.qty ? (
                                      <span className={hs.pillClass}>{sf.qty}</span>
                                    ) : null}
                                  </div>
                                </td>
                                <td className={`${rowPadClass} w-[28%] px-1 text-slate-800 whitespace-pre-line font-mono text-[12.5px] print:text-[12px]`}>
                                  {sfIdx === 0 ? refText : ''}
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr className="report-row-keep">
                              <td className={`${rowPadClass} w-[38%] ${cat.code === 'URINE' || cat.code === 'STOOL' ? 'pl-6' : 'pl-2'} font-bold text-slate-900 break-words`}>
                                {bulletSymbol ? (
                                  <span className="inline-block w-4 text-[11px] text-slate-700">
                                    {cat.code === 'URINE' || cat.code === 'STOOL' ? subBulletSymbol : bulletSymbol}
                                  </span>
                                ) : null}
                                <span>{test.name}</span>
                                {showArabicInReport && test.nameAr && (
                                  <span className="text-[11.5px] text-slate-400 font-arabic mr-1 ml-1 font-normal">
                                    ({test.nameAr})
                                  </span>
                                )}
                              </td>
                              <td className={`${rowPadClass} w-[3%] text-center font-bold text-slate-700`}>:</td>
                              <td className={`${rowPadClass} w-[31%] px-1 break-words`}>
                                <div className="inline-flex items-center gap-2 flex-wrap">
                                  {blankMode ? (
                                    <span className="inline-block min-w-[92px] border-b border-dotted border-slate-400">&nbsp;</span>
                                  ) : (
                                    <span className={hs.pillClass}>{val}</span>
                                  )}
                                  {test.unit && (blankMode || val !== '—') && (
                                    <span className="text-[12.5px] print:text-[12px] font-bold text-slate-800">{test.unit}</span>
                                  )}
                                  {hs.flagLabel && (
                                    <span className="text-[12.5px] print:text-[12px] font-extrabold text-slate-900 inline-flex items-center gap-0.5">
                                      {hs.isCritical && <AlertTriangle className="w-3.5 h-3.5 text-red-600" />}
                                      <span>
                                        {hs.flagLabel === 'H'
                                          ? 'High'
                                          : hs.flagLabel === 'L'
                                          ? 'Low'
                                          : hs.flagLabel}
                                      </span>
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className={`${rowPadClass} w-[28%] px-1 text-slate-800 whitespace-pre-line break-words text-[12.5px] print:text-[12px] ${isNumeric || refText.length < 28 ? 'font-medium' : ''}`}>
                                {refText}
                              </td>
                            </tr>
                          )}

                          {/* Nested Urine Sample under FBG / PPBG / RBS (Image 5 & Image 6) */}
                          {isGlucoseParent && (
                            <>
                              <tr>
                                <td className="pl-7 pt-1 text-[12.5px] print:text-[12px] font-semibold text-slate-800" colSpan={4}>
                                  {subBulletSymbol && <span className="mr-1.5">•</span>}
                                  Urine Sample
                                </td>
                              </tr>
                              <tr>
                                <td className="pl-12 py-0.5 text-[12.5px] print:text-[12px] text-slate-800">▪ Glucose</td>
                                <td className="text-center font-bold">:</td>
                                <td className="px-1 py-0.5 font-bold text-blue-700 text-[12.5px] print:text-[12px]">{pairedGlu}</td>
                                <td className="px-1 py-0.5 text-slate-700 text-[12.5px] print:text-[12px]">Absent</td>
                              </tr>
                              <tr>
                                <td className="pl-12 pb-1.5 text-[12.5px] print:text-[12px] text-slate-800">▪ Acetone</td>
                                <td className="text-center font-bold">:</td>
                                <td className="px-1 pb-1.5 font-bold text-blue-700 text-[12.5px] print:text-[12px]">{pairedAcet}</td>
                                <td className="px-1 pb-1.5 text-slate-700 text-[12.5px] print:text-[12px]">Absent</td>
                              </tr>
                            </>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>

                {/* Per-test entered comments */}
                {(() => {
                  const comments = Array.from(
                    new Set(
                      visibleTests
                        .map((t: any) =>
                          order.testResults.find((r: any) => r.testDefinitionId === t.id)?.comment?.trim()
                        )
                        .filter(Boolean)
                    )
                  );
                  if (comments.length === 0) return null;
                  return (
                    <div className="px-2.5 py-1 rounded bg-slate-50 print:bg-white border border-slate-200 text-[10.5px] text-slate-800">
                      <span className="font-bold mr-1">Comment:</span>
                      <span>{comments.join(' | ')}</span>
                    </div>
                  );
                })()}

                {/* Clinical Interpretations (Image 7: Widal / Bilharzias / PT) */}
                {showInterpretations && (customCatInterp || testInterps.length > 0) && (
                  <div className="pt-2.5 space-y-1.5 text-[12px] print:text-[11.5px] text-slate-800 leading-relaxed whitespace-pre-line pl-4">
                    {customCatInterp && <div>{customCatInterp}</div>}
                    {testInterps.map((ti: string, i: number) => (
                      <div key={i}>{ti}</div>
                    ))}
                  </div>
                )}
              </div>
            </td>
          </tr>
        );
      })}

      {/* Optional Combined Report Level Comment */}
      {orderConfig?.customReportComment?.trim() && (
        <tr className="block sm:table-row print:table-row">
          <td className="block sm:table-cell print:table-cell py-2 px-3 bg-slate-50 print:bg-white border border-slate-200 rounded text-[11px] text-slate-800">
            <span className="font-bold mr-1">Report Comment:</span>
            <span>{orderConfig.customReportComment}</span>
          </td>
        </tr>
      )}
    </>
  );
}

export function ReportCultureRows({
  cultureResults,
  highlightStyle = 'gray',
  showCommercialNames = true,
}: {
  cultureResults: any[];
  highlightStyle?: HighlightStyle;
  showCommercialNames?: boolean;
}) {
  const verifiedCultures = filterVerifiedCultureResults(cultureResults);
  if (verifiedCultures.length === 0) return null;

  return (
    <>
      {verifiedCultures.map((c) => {
        let sensitivities: Array<{
          symbol?: string;
          antibiotic: string;
          organismSlot?: 'A' | 'B' | 'C';
          sensitivityLevel?: 'H' | 'M' | 'L' | 'R';
          result: string;
          zoneMm?: string;
          zone?: string;
          mic?: string;
          inhibitionThreshold?: string;
          commercialNames?: string[];
        }> = [];
        try {
          sensitivities = JSON.parse(c.sensitivitiesJson || '[]');
        } catch {
          sensitivities = [];
        }

        let pairedMicro: {
          header?: string;
          showOnReport?: boolean;
          items?: Array<{ label: string; value: string; refRange?: string; isAbnormal?: boolean }>;
        } | null = null;
        try {
          if (c.pairedMicroJson) pairedMicro = JSON.parse(c.pairedMicroJson);
        } catch {}

        let reportOpts: { showCommercialNames?: boolean } = {};
        try {
          if (c.reportOptionsJson) reportOpts = JSON.parse(c.reportOptionsJson);
        } catch {}
        const printBrands = showCommercialNames && reportOpts.showCommercialNames !== false;

        // Normalize sensitivity level (supports H/M/L/R + legacy Sensitive/Intermediate/Resistant)
        const getLevel = (s: any): 'H' | 'M' | 'L' | 'R' => {
          if (s.sensitivityLevel === 'H' || s.sensitivityLevel === 'M' || s.sensitivityLevel === 'L' || s.sensitivityLevel === 'R') {
            return s.sensitivityLevel;
          }
          const str = String(s.result || '').toLowerCase();
          if (str.includes('high') || (str.includes('sens') && !str.includes('mod') && !str.includes('low'))) return 'H';
          if (str.includes('mod') || str.includes('inter')) return 'M';
          if (str.includes('low')) return 'L';
          return 'R';
        };

        const activeSlots: Array<'A' | 'B' | 'C'> = ['A'];
        if (c.organismB) activeSlots.push('B');
        if (c.organismC) activeSlots.push('C');

        const abnCls =
          highlightStyle === 'yellow'
            ? 'bg-yellow-300 font-bold text-slate-950 px-2 py-0.5 rounded-[2px]'
            : highlightStyle === 'gray'
            ? 'bg-slate-200/95 font-bold text-slate-950 px-2 py-0.5 rounded-[2px]'
            : 'font-bold text-slate-950';

        const isUrineCulture =
          String(c.cultureCode || '') === '100' ||
          String(c.cultureName || '').toLowerCase().includes('urine') ||
          (!c.cultureCode && String(c.specimenType || '').toLowerCase().includes('urine'));

        const visiblePairedMicroItems = (pairedMicro?.items || []).filter((it) => {
          if (!it.value?.trim()) return false;
          if (!isUrineCulture) return true;
          const norm = String(it.label || '').toLowerCase().replace(/[^a-z]/g, '');
          return norm === 'puscells' || norm === 'pus' || norm === 'rbcs' || norm === 'rbc';
        });

        return (
          <tr key={c.id} className="block sm:table-row print:table-row">
            <td className="block sm:table-cell print:table-cell p-0 pb-4 pt-1 align-top" dir="ltr">
              <div className="report-culture-card space-y-3">
                <h2 className="text-center font-black underline text-lg sm:text-xl print:text-[18px] tracking-wider uppercase text-slate-900 font-serif">
                  MICROBIOLOGY REPORT
                </h2>

                <div className="font-bold underline text-[15px] print:text-[14px] text-slate-900">
                  Culture and Sensitivity:
                </div>

                {/* Paired Microscopic Examination (Image 11 Top Table; Urine Culture restricted to Pus Cells & R.B.Cs) */}
                {pairedMicro?.showOnReport && visiblePairedMicroItems.length > 0 && (
                  <div className="space-y-1">
                    <div className="grid grid-cols-12 items-baseline text-[13.5px] font-bold underline text-slate-900">
                      <div className="col-span-8">{pairedMicro.header || 'Microscopic Examination:'}</div>
                      <div className="col-span-4">Reference Range:</div>
                    </div>
                    <table className="w-full text-[13px] print:text-[12px] border-collapse">
                      <tbody>
                        {visiblePairedMicroItems.map((it, idx) => (
                            <tr key={idx}>
                              <td className="py-0.5 pl-6 w-[35%] font-semibold text-slate-900">
                                <span className="mr-1.5 text-[10px]">▲</span>
                                {it.label}
                              </td>
                              <td className="py-0.5 w-[3%] text-center font-bold">:</td>
                              <td className="py-0.5 w-[34%] text-center">
                                <span className={it.isAbnormal ? abnCls : 'font-semibold text-slate-900'}>
                                  {it.value}
                                </span>
                              </td>
                              <td className="py-0.5 w-[28%] text-slate-700 font-mono text-[12px]">
                                {it.refRange || ''}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Culture Details Section (Sample, Organism A/B/C, Condition, Colony Count) */}
                <div className="space-y-1 text-[13px] print:text-[12.5px]">
                  <div className="font-bold underline text-[14px] text-slate-900">Culture:</div>
                  <div className="pl-6 space-y-0.5">
                    <div className="grid grid-cols-12">
                      <span className="col-span-4 font-semibold">▲ Sample</span>
                      <span className="col-span-8 font-bold">: {c.specimenType}</span>
                    </div>
                    <div className="grid grid-cols-12">
                      <span className="col-span-4 font-semibold">▲ Organism A</span>
                      <span className="col-span-8 font-extrabold text-slate-950">: {c.organism}</span>
                    </div>
                    {c.organismB && (
                      <div className="grid grid-cols-12">
                        <span className="col-span-4 font-semibold">▲ Organism B</span>
                        <span className="col-span-8 font-extrabold text-slate-950">: {c.organismB}</span>
                      </div>
                    )}
                    {c.organismC && (
                      <div className="grid grid-cols-12">
                        <span className="col-span-4 font-semibold">▲ Organism C</span>
                        <span className="col-span-8 font-extrabold text-slate-950">: {c.organismC}</span>
                      </div>
                    )}
                    {c.cultureCondition && (
                      <div className="grid grid-cols-12">
                        <span className="col-span-4 font-semibold">▲ Culture Condition</span>
                        <span className="col-span-8 font-semibold">: {c.cultureCondition}</span>
                      </div>
                    )}
                    {isUrineCulture &&
                      c.colonyCount?.trim() && (
                        <div className="grid grid-cols-12">
                          <span className="col-span-4 font-semibold">▲ Colony Count</span>
                          <span className="col-span-8 font-semibold">: {c.colonyCount}</span>
                        </div>
                      )}
                  </div>
                </div>

                {/* Sensitivity Tables Grouped by Organism & Tier (Image 11) */}
                {sensitivities.length > 0 && (
                  <div className="space-y-2.5 pt-1">
                    <div className="font-bold underline text-[14px] text-slate-900">Sensitivity:</div>

                    {activeSlots.map((slot) => {
                      const slotRows = sensitivities.filter((s) => (s.organismSlot || 'A') === slot);
                      if (slotRows.length === 0) return null;

                      const tiers: Array<{ lvl: 'H' | 'M' | 'L' | 'R'; title: string }> = [
                        { lvl: 'H', title: `Highly For (Organism ${slot})` },
                        { lvl: 'M', title: `Moderate For (Organism ${slot})` },
                        { lvl: 'L', title: `Low For (Organism ${slot})` },
                        { lvl: 'R', title: `Resistant For (Organism ${slot})` },
                      ];

                      return (
                        <div key={slot} className="space-y-2.5">
                          {tiers.map((tier) => {
                            const items = slotRows.filter((s) => getLevel(s) === tier.lvl);
                            if (items.length === 0) return null;

                            return (
                              <div key={tier.lvl} data-pdf-atom="true" className="report-row-keep">
                                <table className="w-full border-collapse text-[13px] print:text-[12px]">
                                  <thead>
                                    <tr className="bg-slate-200/90 text-slate-900 font-bold border-y border-slate-300">
                                      <th className="py-1 px-2 text-left w-[56%]">
                                        <span className="mr-1.5 text-[10px]">▲</span>
                                        {tier.title}
                                      </th>
                                      <th className="py-1 px-2 text-left w-[44%]">
                                        {printBrands ? 'Commercial Name' : ''}
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {items.map((s, idx) => {
                                      const brands =
                                        printBrands && Array.isArray(s.commercialNames)
                                          ? s.commercialNames.join(', ')
                                          : '';
                                      return (
                                        <tr key={`${s.antibiotic}-${idx}`}>
                                          <td className="py-0.5 px-2 text-slate-900 font-medium">
                                            <span className="inline-block w-5 text-slate-500 font-mono text-[11px]">
                                              {idx + 1}
                                            </span>
                                            <span>{s.antibiotic}</span>
                                          </td>
                                          <td className="py-0.5 px-2 text-slate-700 text-[12px]">
                                            {brands}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                )}

                {c.comment && (
                  <div
                    data-pdf-atom="true"
                    className="report-row-keep bg-slate-50 border border-slate-200 rounded px-3 py-2 text-[12.5px]"
                  >
                    <strong className="text-slate-900 mr-1.5">Comment:</strong>
                    <span className="text-slate-800 whitespace-pre-line block mt-0.5 leading-relaxed">
                      {c.comment}
                    </span>
                  </div>
                )}
              </div>
            </td>
          </tr>
        );
      })}
    </>
  );
}
