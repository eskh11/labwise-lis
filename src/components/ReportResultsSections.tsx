import React from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  formatReportCategoryTitle,
  hasEnteredResultValue,
  type ReportCategoryGroup,
} from '@/lib/reportHelpers';
import { selectMatchingReferenceRange } from '@/lib/referenceRangeHelper';

interface ReportResultsRowsProps {
  order: any;
  categories: ReportCategoryGroup[];
  showCriticalInReport: boolean;
  showArabicInReport: boolean;
  skipEmptyTests?: boolean;
  bannerStyle?: 'underline' | 'accent-pill';
}

export function ReportCategoryRows({
  order,
  categories,
  showCriticalInReport,
  showArabicInReport,
  skipEmptyTests = true,
  bannerStyle = 'underline',
}: ReportResultsRowsProps) {
  const preparedCategories = categories
    .map(({ category: cat, tests }) => {
      const visibleTests = tests.filter((test: any) => {
        if (!skipEmptyTests) return true;
        const res = order.testResults.find(
          (r: any) => r.testDefinitionId === test.id
        );
        return Boolean(res && hasEnteredResultValue(res.resultValue));
      });
      return { cat, visibleTests };
    })
    .filter(({ visibleTests }) => visibleTests.length > 0);

  if (preparedCategories.length === 0 && !(order.cultureResults && order.cultureResults.length > 0)) {
    return (
      <tr className="block sm:table-row print:table-row">
        <td className="block sm:table-cell print:table-cell py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
          لم يتم تسجيل نتائج مخبرية لهذا الطلب بعد — لا تُطبع الفحوصات الفارغة
        </td>
      </tr>
    );
  }

  return (
    <>
      {preparedCategories.map(({ cat, visibleTests }) => {

        return (
          <tr key={cat.id} className="report-category-outer-row block sm:table-row print:table-row">
            <td className="block sm:table-cell print:table-cell p-0 pb-4 print:pb-2.5 align-top">
              <div className="report-category-block space-y-1.5 print:space-y-1">
                {bannerStyle === 'accent-pill' ? (
                  <div className="report-section-banner bg-slate-100/90 px-3 py-1.5 rounded border-r-4 border-r-teal-600 flex flex-wrap justify-between items-center text-xs gap-2">
                    <span className="font-bold tracking-wider text-slate-800 uppercase font-mono">
                      {formatReportCategoryTitle(cat)}
                    </span>
                    {showArabicInReport && (
                      <span className="font-arabic text-slate-600 font-semibold text-right">
                        {cat.nameAr}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="report-section-banner border-b border-teal-800 pb-1 flex flex-wrap justify-between items-baseline gap-2">
                    <h3 className="font-bold text-sm tracking-wider uppercase text-teal-900">
                      {formatReportCategoryTitle(cat)}
                    </h3>
                    {showArabicInReport && (
                      <span className="text-xs font-arabic text-slate-600 font-semibold text-right">
                        {cat.nameAr}
                      </span>
                    )}
                  </div>
                )}

                <div className="overflow-x-auto sm:overflow-visible print:overflow-visible">
                  <table className="w-full min-w-[460px] sm:min-w-0 text-left text-xs print:text-[11px] border-collapse sm:table-fixed print:table-fixed">
                  <thead className="report-inner-thead">
                    <tr className="border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                      <th className="py-1.5 print:py-1 px-2 w-[42%] text-left">
                        {bannerStyle === 'accent-pill' ? 'Test Name / التحليل' : 'Test Name'}
                      </th>
                      <th className="py-1.5 print:py-1 px-2 w-[20%] text-center">
                        {bannerStyle === 'accent-pill' ? 'Result (النتيجة)' : 'Result'}
                      </th>
                      <th className="py-1.5 print:py-1 px-2 w-[12%] text-center">Unit</th>
                      <th className="py-1.5 print:py-1 px-2 w-[26%] text-center">
                        {bannerStyle === 'accent-pill'
                          ? 'Reference Range (المدى الطبيعي)'
                          : 'Reference Range'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleTests.map((test: any, testIdx: number) => {
                      const prevTest = testIdx > 0 ? visibleTests[testIdx - 1] : null;
                      const getUrineSectionLabel = (code?: string) => {
                        const c = String(code || '').toUpperCase();
                        if (['U_VOL', 'U_COL', 'U_ODOR', 'U_ASP', 'U_DEP'].includes(c)) return 'Physical Examination';
                        if (['U_PH', 'U_ALB', 'U_GLU', 'U_ACET', 'U_NIT', 'U_SG', 'U_BIL', 'U_URO', 'U_LEUC', 'U_BLD'].includes(c)) return 'Chemical Examination';
                        return 'Microscopic Examination';
                      };
                      const sectionHeader =
                        cat.code === 'URINE' &&
                        (!prevTest || getUrineSectionLabel(prevTest.code) !== getUrineSectionLabel(test.code))
                          ? getUrineSectionLabel(test.code)
                          : null;

                      const res = order.testResults.find(
                        (r: any) => r.testDefinitionId === test.id
                      );
                      const val =
                        res && hasEnteredResultValue(res.resultValue)
                          ? res.resultValue
                          : '—';
                      const flag = res ? res.flag || 'normal' : 'normal';

                      const range = selectMatchingReferenceRange(
                        test.referenceRanges,
                        order.patient.gender,
                        order.patient.ageYears
                      );

                      const flagLower = flag.toLowerCase();
                      const isCritical = flagLower.includes('critical') || flagLower === 'panic';
                      const isLow = flagLower === 'low' || flagLower === 'critical_low';
                      const isHigh = flagLower === 'high' || flagLower === 'critical_high';
                      const isNumericDisplay =
                        val !== '—' && /^-?\d+(\.\d+)?$/.test(String(val).trim());

                      return (
                        <React.Fragment key={test.id}>
                          {sectionHeader && (
                            <tr className="bg-slate-50/90">
                              <td
                                colSpan={4}
                                className="py-1 px-2 text-[11px] font-extrabold uppercase tracking-wider text-teal-800 border-b border-slate-200"
                              >
                                {sectionHeader}
                              </td>
                            </tr>
                          )}
                          <tr className="report-row-keep leading-normal">
                            <td className="py-1.5 print:py-1 px-2 font-medium text-slate-800 break-words">
                              {test.name}
                              {showArabicInReport && test.nameAr && (
                                <span className="text-[11px] text-slate-400 font-arabic mr-1 ml-1">
                                  ({test.nameAr})
                                </span>
                              )}
                            </td>
                            <td className="py-1.5 print:py-1 px-2 text-center font-bold break-words">
                              <span
                                className={`report-pdf-result-pill inline-flex items-center justify-center gap-1 leading-tight px-2 py-0.5 rounded ${
                                  isCritical && showCriticalInReport
                                    ? 'text-white bg-red-600 font-black px-2.5 py-1 rounded-md shadow-xs'
                                    : isCritical || isHigh
                                    ? 'text-red-700 bg-red-50 font-black'
                                    : isLow
                                    ? 'text-blue-700 bg-blue-50 font-black'
                                    : 'text-slate-900'
                                }`}
                              >
                                <span>{val}</span>
                                {(isCritical || (isNumericDisplay && (isHigh || isLow))) && (
                                  <span className="font-sans inline-flex items-center gap-1">
                                    {isCritical && showCriticalInReport ? (
                                      <>
                                        <AlertTriangle className="w-3 h-3 text-red-700 shrink-0" strokeWidth={2.5} />
                                        <span>CRITICAL</span>
                                      </>
                                    ) : isLow ? (
                                      '↓'
                                    ) : isNumericDisplay ? (
                                      '↑'
                                    ) : null}
                                  </span>
                                )}
                              </span>
                            </td>
                            <td className="py-1.5 print:py-1 px-2 text-center text-slate-500 font-mono break-words">
                              {test.unit || '—'}
                            </td>
                            <td className="py-1.5 print:py-1 px-2 text-center font-mono text-slate-600 break-words">
                              {range ? range.displayText : '—'}
                            </td>
                          </tr>
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                  </table>
                </div>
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
                    <div className="px-2.5 py-1.5 rounded bg-slate-50 border border-slate-200 text-[11px] text-slate-700">
                      <span className="font-bold text-slate-800 mr-1">Comment:</span>
                      <span>{comments.join(' | ')}</span>
                    </div>
                  );
                })()}
              </div>
            </td>
          </tr>
        );
      })}
    </>
  );
}

export function ReportCultureRows({ cultureResults }: { cultureResults: any[] }) {
  if (!cultureResults || cultureResults.length === 0) return null;

  return (
    <>
      {cultureResults.map((c) => {
        let sensitivities: Array<{
          antibiotic: string;
          result: string;
          mic?: string;
          zone?: string;
        }> = [];
        try {
          sensitivities = JSON.parse(c.sensitivitiesJson || '[]');
        } catch {
          sensitivities = [];
        }

        const sensitiveGroup = sensitivities.filter((s) => s.result === 'Sensitive');
        const intermediateGroup = sensitivities.filter(
          (s) => s.result === 'Intermediate'
        );
        const resistantGroup = sensitivities.filter((s) => s.result === 'Resistant');

        return (
          <tr key={c.id} className="block sm:table-row print:table-row">
            <td className="block sm:table-cell print:table-cell p-0 pb-5 pt-2 align-top">
              <div className="report-culture-card space-y-4 pt-3 border-t-2 border-teal-800">
                <div className="report-section-banner border-b border-teal-800 pb-1 flex flex-wrap justify-between items-baseline gap-2">
                  <h3 className="font-bold text-sm tracking-wider uppercase text-teal-900">
                    MICROBIOLOGY & ANTIMICROBIAL SUSCEPTIBILITY REPORT
                  </h3>
                  <span className="text-xs font-arabic text-slate-600 font-semibold">
                    مزرعة الميكروبيولوجي وحساسية المضادات الحيوية
                  </span>
                </div>

                <div
                  data-pdf-atom="true"
                  className="bg-slate-50 border border-slate-200 rounded-lg p-3 grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-3 text-xs"
                >
                  <div>
                    <span className="text-slate-500 block">Specimen (العينة):</span>
                    <strong className="text-slate-900 font-bold block">
                      {c.specimenType}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Colony Count (العد):</span>
                    <strong className="text-slate-900 block">
                      {c.colonyCount || 'Not specified'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">
                      Isolated Pathogen (الميكروب):
                    </span>
                    <strong className="text-teal-900 text-sm font-bold block">
                      {c.organism}
                    </strong>
                  </div>
                </div>

                {sensitivities.length > 0 && (
                  <div
                    data-pdf-atom="true"
                    className="report-row-keep grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-3 text-xs pt-1"
                  >
                    <div className="border border-emerald-300 rounded-lg p-3 bg-emerald-50/50">
                      <div className="font-bold text-emerald-800 uppercase tracking-wide border-b border-emerald-200 pb-1 mb-2 flex items-center justify-between">
                        <span>Sensitive (حساس)</span>
                        <span className="bg-emerald-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px]">
                          {sensitiveGroup.length}
                        </span>
                      </div>
                      <ul className="space-y-1 text-slate-800">
                        {sensitiveGroup.length === 0 ? (
                          <li className="text-slate-400 italic">None</li>
                        ) : (
                          sensitiveGroup.map((s, idx) => (
                            <li
                              key={idx}
                              className="flex justify-between items-center"
                            >
                              <span className="font-semibold">{s.antibiotic}</span>
                              <span className="text-[10px] text-slate-500 font-mono">
                                {s.zone ? `${s.zone}mm` : ''} {s.mic ? `(${s.mic})` : ''}
                              </span>
                            </li>
                          ))
                        )}
                      </ul>
                    </div>

                    <div className="border border-amber-300 rounded-lg p-3 bg-amber-50/50">
                      <div className="font-bold text-amber-800 uppercase tracking-wide border-b border-amber-200 pb-1 mb-2 flex items-center justify-between">
                        <span>Intermediate (متوسط)</span>
                        <span className="bg-amber-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px]">
                          {intermediateGroup.length}
                        </span>
                      </div>
                      <ul className="space-y-1 text-slate-800">
                        {intermediateGroup.length === 0 ? (
                          <li className="text-slate-400 italic">None</li>
                        ) : (
                          intermediateGroup.map((s, idx) => (
                            <li
                              key={idx}
                              className="flex justify-between items-center"
                            >
                              <span className="font-semibold">{s.antibiotic}</span>
                              <span className="text-[10px] text-slate-500 font-mono">
                                {s.zone ? `${s.zone}mm` : ''}
                              </span>
                            </li>
                          ))
                        )}
                      </ul>
                    </div>

                    <div className="border border-red-300 rounded-lg p-3 bg-red-50/50">
                      <div className="font-bold text-red-800 uppercase tracking-wide border-b border-red-200 pb-1 mb-2 flex items-center justify-between">
                        <span>Resistant (مقاوم)</span>
                        <span className="bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px]">
                          {resistantGroup.length}
                        </span>
                      </div>
                      <ul className="space-y-1 text-slate-800">
                        {resistantGroup.length === 0 ? (
                          <li className="text-slate-400 italic">None</li>
                        ) : (
                          resistantGroup.map((s, idx) => (
                            <li
                              key={idx}
                              className="flex justify-between items-center"
                            >
                              <span className="font-semibold">{s.antibiotic}</span>
                              <span className="text-[10px] text-slate-500 font-mono">
                                {s.zone ? `${s.zone}mm` : ''}
                              </span>
                            </li>
                          ))
                        )}
                      </ul>
                    </div>
                  </div>
                )}

                {c.comment && (
                  <div
                    data-pdf-atom="true"
                    className="report-row-keep bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs"
                  >
                    <strong className="text-slate-800 block mb-0.5">
                      Microbiology Interpretation:
                    </strong>
                    <p className="text-slate-700 leading-relaxed">{c.comment}</p>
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
