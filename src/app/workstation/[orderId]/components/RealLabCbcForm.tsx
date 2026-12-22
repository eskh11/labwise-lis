'use client';

import React, { useMemo, useState } from 'react';
import { Microscope, Pencil, Sparkles } from 'lucide-react';
import { selectMatchingReferenceRange } from '@/lib/referenceRangeHelper';
import { computeRealLabCbcComment } from '@/lib/cbcAutoComment';

interface ResultStateEntry {
  value: string;
  flag: string;
  comment: string;
}

interface RealLabCbcFormProps {
  tests: any[];
  patientGender?: string | null;
  patientAgeYears?: number | null;
  patientAgeValue?: number | null;
  patientAgeUnit?: string | null;
  results: Record<string, ResultStateEntry>;
  onValueChange: (test: any, value: string) => void;
  onKeyDownEnter?: (e: React.KeyboardEvent<HTMLElement>) => void;
  isVerified?: boolean;
  isPrintSelected?: boolean;
  onToggleVerified?: () => void;
  onTogglePrintSelected?: () => void;
  onEditReferenceRange?: (test: any) => void;
}

export default function RealLabCbcForm({
  tests,
  patientGender,
  patientAgeYears,
  patientAgeValue,
  patientAgeUnit,
  results,
  onValueChange,
  onKeyDownEnter,
  isVerified,
  isPrintSelected,
  onToggleVerified,
  onTogglePrintSelected,
  onEditReferenceRange,
}: RealLabCbcFormProps) {
  const testByCode = useMemo(() => {
    const m = new Map<string, any>();
    for (const t of tests) m.set(String(t.code).toUpperCase(), t);
    return m;
  }, [tests]);

  const [enableAutoComment, setEnableAutoComment] = useState(true);
  const [byMchc, setByMchc] = useState(true);
  const [showMentzer, setShowMentzer] = useState(false);

  const getVal = (code: string) => {
    const t = testByCode.get(code);
    if (!t) return '';
    return results[t.id]?.value ?? '';
  };

  const getFlag = (code: string) => {
    const t = testByCode.get(code);
    if (!t) return 'normal';
    return (results[t.id]?.flag || 'normal').toLowerCase();
  };

  const getRange = (code: string) => {
    const t = testByCode.get(code);
    if (!t) return null;
    return selectMatchingReferenceRange(
      t.referenceRanges,
      patientGender,
      patientAgeYears,
      patientAgeValue,
      patientAgeUnit
    );
  };

  const inputClassForFlag = (flag: string) => {
    if (flag.includes('critical')) {
      return 'border-rose-500 bg-rose-50 text-rose-950 font-black ring-1 ring-rose-400';
    }
    if (flag === 'high') return 'border-rose-300 bg-rose-50/70 text-rose-900 font-bold';
    if (flag === 'low') return 'border-blue-300 bg-blue-50/70 text-blue-900 font-bold';
    return 'border-slate-300 bg-white text-slate-900 font-semibold';
  };

  const flagBadge = (flag: string) => {
    if (flag.includes('critical')) {
      return <span className="text-[10px] font-black text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded">CRIT</span>;
    }
    if (flag === 'high') {
      return <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded">High</span>;
    }
    if (flag === 'low') {
      return <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">Low</span>;
    }
    return null;
  };

  const renderPrimaryRow = (code: string, label: string) => {
    const t = testByCode.get(code);
    if (!t) return null;
    const val = getVal(code);
    const flag = getFlag(code);
    const range = getRange(code);

    return (
      <div key={code} className="grid grid-cols-12 items-center gap-2 py-1 border-b border-slate-100 last:border-b-0">
        <div className="col-span-3 text-xs font-bold text-slate-800 truncate">{label}</div>
        <div className="col-span-3">
          <input
            type="text"
            value={val}
            onKeyDown={onKeyDownEnter}
            onChange={(e) => onValueChange(t, e.target.value)}
            className={`result-entry-input w-full px-2.5 py-1 text-xs rounded-lg border text-center focus:outline-none focus:ring-2 focus:ring-blue-500 ${inputClassForFlag(flag)}`}
          />
        </div>
        <div className="col-span-2 text-[11px] font-mono text-slate-500 truncate text-center">
          {t.unit || '—'}
        </div>
        <div className="col-span-1 text-center">{flagBadge(flag)}</div>
        <div
          className="col-span-3 flex items-center"
          onDoubleClick={(e) => {
            e.stopPropagation();
            onEditReferenceRange?.(t);
          }}
        >
          <button
            type="button"
            onDoubleClick={(e) => {
              e.stopPropagation();
              onEditReferenceRange?.(t);
            }}
            title="دبل كليك لتعديل المدى الطبيعي (Reference Range)"
            className="group w-full inline-flex items-center justify-between gap-1 text-[11px] font-mono text-[#334155] hover:text-[#2953E8] bg-[#F6F8FC] hover:bg-[#EEF2FF] border border-[#E6EAF5] hover:border-[#2953E8]/40 px-2.5 py-1 rounded-xl transition-colors cursor-pointer select-none min-w-0"
          >
            <span className="truncate">{range?.displayText || '—'}</span>
            {onEditReferenceRange && (
              <Pencil className="w-2.5 h-2.5 opacity-0 group-hover:opacity-75 shrink-0" />
            )}
          </button>
        </div>
      </div>
    );
  };

  // Differential sum balance check ("Other Cells")
  const diffMainSum = ['NEU_PCT', 'LYM_PCT', 'MON_PCT', 'EOS_PCT', 'BAS_PCT'].reduce((sum, c) => {
    const n = parseFloat(getVal(c));
    return sum + (Number.isFinite(n) ? n : 0);
  }, 0);
  const diffRemainder = Math.round((100 - diffMainSum) * 10) / 10;

  const commentTest = testByCode.get('CBC_COMMENT');
  const handleGenerateAutoComment = (useMchc = byMchc) => {
    if (!commentTest) return;
    const resultArr = Object.entries(results).map(([id, entry]) => ({
      testDefinitionId: id,
      resultValue: entry.value,
      flag: entry.flag,
    }));
    const generated = computeRealLabCbcComment(tests, resultArr, patientGender, patientAgeYears, {
      byMchc: useMchc,
      ageValue: patientAgeValue,
      ageUnit: patientAgeUnit,
    });
    if (generated) {
      onValueChange(commentTest, generated);
    }
  };

  const diffRows: Array<{ label: string; pctCode: string; absCode: string }> = [
    { label: 'Neutrophil', pctCode: 'NEU_PCT', absCode: 'NEU_ABS' },
    { label: 'Lymphocyte', pctCode: 'LYM_PCT', absCode: 'LYM_ABS' },
    { label: 'Monocyte', pctCode: 'MON_PCT', absCode: 'MON_ABS' },
    { label: 'Eosinophil', pctCode: 'EOS_PCT', absCode: 'EOS_ABS' },
    { label: 'Basophil', pctCode: 'BAS_PCT', absCode: 'BAS_ABS' },
    { label: 'Segmented', pctCode: 'SEGM_PCT', absCode: 'SEGM_ABS' },
    { label: 'Band', pctCode: 'BAND_PCT', absCode: 'BAND_ABS' },
  ];

  const smearCells: Array<{ code: string; label: string }> = [
    { code: 'CBC_NRBC', label: 'NRBC/100 WBC' },
    { code: 'CBC_PROMYEL', label: 'Promyelocyte' },
    { code: 'CBC_MYEL', label: 'Myelocytes' },
    { code: 'CBC_JUVENILE', label: 'Juvenile' },
    { code: 'CBC_BLAST', label: 'Blast' },
  ];

  return (
    <div className="p-4 sm:p-5 space-y-4 bg-slate-50/40" dir="ltr">
      {(onToggleVerified || onTogglePrintSelected) && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-xl border border-slate-200 px-3.5 py-2">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
            Blood Picture (CBC)
          </span>
          <div className="flex items-center gap-4 text-xs font-bold text-slate-700">
            {onToggleVerified && (
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(isVerified)}
                  onChange={onToggleVerified}
                  className="rounded border-slate-300 text-emerald-600 h-4 w-4"
                />
                <span>Verified</span>
              </label>
            )}
            {onTogglePrintSelected && (
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPrintSelected !== false}
                  onChange={onTogglePrintSelected}
                  className="rounded border-slate-300 text-sky-600 h-4 w-4"
                />
                <span>Print</span>
              </label>
            )}
          </div>
        </div>
      )}

      {/* Top 4 Main Counters (Hgb, RBC, WBC, Plt) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs space-y-1">
        <div className="grid grid-cols-12 text-[11px] font-bold text-slate-500 border-b border-slate-200 pb-1 mb-1">
          <div className="col-span-3">Parameter</div>
          <div className="col-span-3 text-center">Result</div>
          <div className="col-span-2 text-center">Unit</div>
          <div className="col-span-1 text-center">Flag</div>
          <div className="col-span-3">Normal Range</div>
        </div>
        {renderPrimaryRow('HGB', 'Hgb (Hemoglobin)')}
        {renderPrimaryRow('RBC', 'RBCs (Red Blood Cells)')}
        {renderPrimaryRow('WBC', 'WBCs (Leukocytes)')}
        {renderPrimaryRow('PLT', 'Plt (Platelets)')}
      </div>

      {/* 3-Column RealLab CBC Grid (Image 8: Indices Left | Differential Center | Plt Indices Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Left: RBC Indices & Hgb % */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-3 shadow-2xs space-y-1.5">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-1">
            RBC Indices &amp; Hematocrit
          </div>
          {['HCT', 'MCV', 'MCH', 'MCHC', 'RDW_CV', 'HGB_PCT'].map((code) => {
            const t = testByCode.get(code);
            if (!t) return null;
            const flag = getFlag(code);
            return (
              <div key={code} className="grid grid-cols-12 items-center gap-1.5">
                <span className="col-span-5 text-xs font-bold text-slate-700 truncate">
                  {code === 'HGB_PCT' ? 'Hgb %' : code === 'RDW_CV' ? 'RDW-CV' : code === 'HCT' ? 'Hct' : code}
                </span>
                <input
                  type="text"
                  value={getVal(code)}
                  onKeyDown={onKeyDownEnter}
                  onChange={(e) => onValueChange(t, e.target.value)}
                  className={`result-entry-input col-span-4 px-2 py-1 text-xs rounded-lg border text-center focus:outline-none focus:ring-2 focus:ring-blue-500 ${inputClassForFlag(flag)}`}
                />
                <span className="col-span-3 text-[10px] font-mono text-slate-500 truncate text-right">
                  {t.unit || '%'}
                </span>
              </div>
            );
          })}

          {testByCode.get('MENTZER_INDEX') && (
            <div className="pt-1 border-t border-slate-100 space-y-1">
              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showMentzer || Boolean(getVal('MENTZER_INDEX'))}
                  onChange={(e) => setShowMentzer(e.target.checked)}
                  className="accent-blue-600 rounded"
                />
                <span>Mentzer Index</span>
              </label>
              {(showMentzer || Boolean(getVal('MENTZER_INDEX'))) && (
                <input
                  type="text"
                  value={getVal('MENTZER_INDEX')}
                  onChange={(e) => onValueChange(testByCode.get('MENTZER_INDEX'), e.target.value)}
                  className="w-full px-2 py-1 text-xs border border-slate-200 rounded-lg text-center font-mono bg-slate-50"
                />
              )}
            </div>
          )}
        </div>

        {/* Center: WBC Differential (Relative % + Absolute K/uL) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-3 shadow-2xs space-y-1.5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-1">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700">
              WBC Differential
            </span>
            <span
              className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                diffMainSum === 0
                  ? 'bg-slate-100 text-slate-500 border-slate-200'
                  : diffRemainder === 0
                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                  : 'bg-slate-100 text-slate-900 border-slate-300'
              }`}
            >
              Sum: {Math.round(diffMainSum * 10) / 10}% {diffMainSum > 0 && diffRemainder !== 0 ? `(Other: ${diffRemainder}%)` : ''}
            </span>
          </div>

          <div className="grid grid-cols-12 text-[10px] font-bold text-slate-400 pb-0.5">
            <div className="col-span-4">Cell</div>
            <div className="col-span-4 text-center">Relative %</div>
            <div className="col-span-4 text-center">Absolute K/uL</div>
          </div>

          {diffRows.map((d) => {
            const pctTest = testByCode.get(d.pctCode);
            const absTest = testByCode.get(d.absCode);
            if (!pctTest && !absTest) return null;
            const pctFlag = pctTest ? getFlag(d.pctCode) : 'normal';
            const absFlag = absTest ? getFlag(d.absCode) : 'normal';

            return (
              <div key={d.pctCode} className="grid grid-cols-12 items-center gap-1.5">
                <span className="col-span-4 text-xs font-bold text-slate-800 truncate">{d.label}</span>
                <div className="col-span-4">
                  {pctTest && (
                    <input
                      type="text"
                      value={getVal(d.pctCode)}
                      onKeyDown={onKeyDownEnter}
                      onChange={(e) => onValueChange(pctTest, e.target.value)}
                      className={`result-entry-input w-full px-2 py-1 text-xs rounded-lg border text-center focus:outline-none focus:ring-2 focus:ring-blue-500 ${inputClassForFlag(pctFlag)}`}
                    />
                  )}
                </div>
                <div className="col-span-4">
                  {absTest && (
                    <input
                      type="text"
                      value={getVal(d.absCode)}
                      onKeyDown={onKeyDownEnter}
                      onChange={(e) => onValueChange(absTest, e.target.value)}
                      className={`result-entry-input w-full px-2 py-1 text-xs rounded-lg border text-center focus:outline-none focus:ring-2 focus:ring-blue-500 ${inputClassForFlag(absFlag)}`}
                    />
                  )}
                </div>
              </div>
            );
          })}
          {/* Other Cells indicator matching RealLab frmCBC */}
          <div className="grid grid-cols-12 items-center gap-1.5 pt-1 border-t border-slate-100">
            <span className="col-span-4 text-xs font-bold text-slate-600">Other Cells</span>
            <div className="col-span-4 text-center px-2 py-0.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-mono font-bold text-slate-700">
              {diffMainSum > 0 ? diffRemainder : '—'}
            </div>
            <span className="col-span-4 text-[10px] text-slate-400 text-center">Balance %</span>
          </div>
        </div>

        {/* Right: Platelet Indices + Manual Smear Cells (Image 653240d6) */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-3 shadow-2xs space-y-2.5">
          <div className="space-y-1.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-1">
              Platelet Indices
            </div>
            {['PCT', 'MPV', 'PDW'].map((code) => {
              const t = testByCode.get(code);
              if (!t) return null;
              const flag = getFlag(code);
              return (
                <div key={code} className="grid grid-cols-12 items-center gap-1.5">
                  <span className="col-span-4 text-xs font-bold text-slate-700">{code}</span>
                  <input
                    type="text"
                    value={getVal(code)}
                    onKeyDown={onKeyDownEnter}
                    onChange={(e) => onValueChange(t, e.target.value)}
                    className={`result-entry-input col-span-5 px-2 py-1 text-xs rounded-lg border text-center focus:outline-none focus:ring-2 focus:ring-blue-500 ${inputClassForFlag(flag)}`}
                  />
                  <span className="col-span-3 text-[10px] font-mono text-slate-500 text-right">
                    {t.unit || ''}
                  </span>
                </div>
              );
            })}
          </div>

          {smearCells.some((sc) => testByCode.has(sc.code)) && (
            <div className="pt-2 border-t border-slate-100 space-y-1.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                Immature / Manual Cells
              </div>
              {smearCells.map((sc) => {
                const t = testByCode.get(sc.code);
                if (!t) return null;
                return (
                  <div key={sc.code} className="grid grid-cols-12 items-center gap-1.5">
                    <span className="col-span-7 text-[11px] font-semibold text-slate-700 truncate">
                      {sc.label}
                    </span>
                    <input
                      type="text"
                      value={getVal(sc.code)}
                      onKeyDown={onKeyDownEnter}
                      onChange={(e) => onValueChange(t, e.target.value)}
                      className="result-entry-input col-span-5 px-2 py-0.5 text-xs rounded-lg border border-slate-300 bg-white text-center font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Auto Comment & Comment Editor (Image 653240d6: Enable auto comment + By MCHC) */}
      {commentTest && (
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs space-y-2" dir="rtl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableAutoComment}
                  onChange={(e) => setEnableAutoComment(e.target.checked)}
                  className="accent-blue-600 rounded"
                />
                <Microscope className="w-3.5 h-3.5 text-slate-600" />
                <span>تفعيل التعليق التلقائي (Enable auto comment)</span>
              </label>

              <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={byMchc}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setByMchc(next);
                    if (enableAutoComment && getVal('CBC_COMMENT')) {
                      handleGenerateAutoComment(next);
                    }
                  }}
                  className="accent-blue-600 rounded"
                />
                <span className="font-mono">By MCHC</span>
              </label>
            </div>

            <button
              type="button"
              onClick={() => handleGenerateAutoComment(byMchc)}
              className="px-3 py-1 rounded-pill bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>توليد الكومنت من القيم الآن</span>
            </button>
          </div>

          <input
            type="text"
            dir="ltr"
            value={getVal('CBC_COMMENT')}
            onKeyDown={onKeyDownEnter}
            onChange={(e) => onValueChange(commentTest, e.target.value)}
            placeholder="Optional manual CBC comment (leave blank to use Auto Comment on report)..."
            className="result-entry-input w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      )}
    </div>
  );
}
