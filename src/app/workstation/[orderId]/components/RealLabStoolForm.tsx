'use client';

import React, { useMemo } from 'react';
import { Microscope, RotateCcw } from 'lucide-react';
import WheelSelect from '@/components/ui/WheelSelect';

interface ResultStateEntry {
  value: string;
  flag: string;
  comment: string;
}

interface RealLabStoolFormProps {
  tests: any[];
  results: Record<string, ResultStateEntry>;
  onUpdateField: (test: any, value: string, flag?: string, comment?: string) => void;
  onResetDefaults: () => void;
}

const PHYSICAL_STOOL_CODES = ['S_COL', 'S_CONS', 'S_MUC', 'S_BLD', 'FOBT'];
const MICRO_STOOL_CODES = ['S_PUS', 'S_RBC', 'S_PARAS', 'S_HELM', 'S_FOOD'];

function isAbnormalStoolValue(code: string, val: string): boolean {
  const v = String(val || '').trim().toLowerCase();
  if (!v) return false;
  if (code === 'S_COL') return !['brown', 'brownish', 'dark brown', 'yellowish'].includes(v);
  if (code === 'S_CONS') return !['formed', 'semi-formed', 'soft'].includes(v);
  if (code === 'S_MUC' || code === 'S_FOOD') return !v.includes('absent') && !v.includes('few');
  if (code === 'S_BLD' || code === 'FOBT') return v.includes('positive') || v.includes('+');
  if (code === 'S_PARAS') return !v.includes('no parasite');
  if (code === 'S_HELM') return !v.includes('no helminth');
  if (code === 'S_PUS' || code === 'S_RBC') {
    if (v === 'absent') return false;
    if (v.includes('over')) return true;
    const nums = v.match(/\d+/g)?.map((n) => parseInt(n, 10)) || [];
    const maxLim = code === 'S_PUS' ? 10 : 5;
    return nums.some((n) => n > maxLim);
  }
  return v.includes('positive');
}

function parseDualRange(val: string): { min: string; max: string; special: string } {
  const raw = String(val || '').replace(/\s*\/\s*HPF/gi, '').trim();
  if (!raw) return { min: '', max: '', special: '' };
  if (/^(absent|over)/i.test(raw)) {
    return { min: '', max: '', special: raw };
  }
  const parts = raw.split(/\s*[-–]\s*/);
  if (parts.length >= 2) {
    return { min: parts[0].trim(), max: parts[1].trim(), special: '' };
  }
  return { min: raw, max: '', special: '' };
}

export default function RealLabStoolForm({
  tests,
  results,
  onUpdateField,
  onResetDefaults,
}: RealLabStoolFormProps) {
  const testByCode = useMemo(() => {
    const m = new Map<string, any>();
    for (const t of tests) m.set(String(t.code).toUpperCase(), t);
    return m;
  }, [tests]);

  const getOptions = (test: any): string[] => {
    if (test.selectOptions) {
      try {
        const parsed = JSON.parse(test.selectOptions);
        if (Array.isArray(parsed)) return parsed;
      } catch {}
    }
    return [];
  };

  const renderRow = (code: string) => {
    const test = testByCode.get(code);
    if (!test) return null;
    const entry = results[test.id] || { value: '', flag: 'normal', comment: '' };
    const isAbnormal = isAbnormalStoolValue(code, entry.value);
    const isRangeCell = code === 'S_PUS' || code === 'S_RBC';

    if (isRangeCell) {
      const parsed = parseDualRange(entry.value);
      const isSpecial = Boolean(parsed.special);
      return (
        <div
          key={test.id}
          className="grid grid-cols-12 items-center gap-2 py-1.5 border-b border-slate-100 last:border-b-0"
        >
          <div className="col-span-5 min-w-0">
            <div className={`text-xs font-bold truncate ${isAbnormal ? 'text-rose-700' : 'text-slate-800'}`}>
              {test.name}
            </div>
            {test.nameAr && (
              <div className="text-[10px] text-slate-500 font-arabic truncate">{test.nameAr}</div>
            )}
          </div>
          <div className="col-span-7 flex items-center gap-1.5">
            {isSpecial ? (
              <div className="flex-1 flex items-center gap-1">
                <input
                  type="text"
                  value={parsed.special}
                  onChange={(e) => {
                    const nv = e.target.value;
                    onUpdateField(test, nv, isAbnormalStoolValue(code, nv) ? 'high' : 'normal');
                  }}
                  className="flex-1 px-2.5 py-1 text-xs font-bold border border-slate-300 rounded-xl bg-white"
                />
                <button
                  type="button"
                  onClick={() => onUpdateField(test, '0 - 2', 'normal')}
                  className="text-[10px] px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Range
                </button>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  placeholder="Min"
                  value={parsed.min}
                  onChange={(e) => {
                    const minVal = e.target.value.trim();
                    const combined =
                      minVal && parsed.max ? `${minVal} - ${parsed.max}` : minVal || parsed.max;
                    onUpdateField(test, combined, isAbnormalStoolValue(code, combined) ? 'high' : 'normal');
                  }}
                  className={`semantic-field w-14 px-2 py-1 text-xs font-mono font-bold text-center border rounded-xl ${
                    isAbnormal ? 'border-rose-400 bg-rose-50 text-rose-900' : 'border-slate-300 bg-white'
                  }`}
                />
                <span className="text-xs font-bold text-slate-400">-</span>
                <input
                  type="text"
                  placeholder="Max"
                  value={parsed.max}
                  onChange={(e) => {
                    const maxVal = e.target.value.trim();
                    const combined =
                      parsed.min && maxVal ? `${parsed.min} - ${maxVal}` : parsed.min || maxVal;
                    onUpdateField(test, combined, isAbnormalStoolValue(code, combined) ? 'high' : 'normal');
                  }}
                  className={`semantic-field w-14 px-2 py-1 text-xs font-mono font-bold text-center border rounded-xl ${
                    isAbnormal ? 'border-rose-400 bg-rose-50 text-rose-900' : 'border-slate-300 bg-white'
                  }`}
                />
                <span className="text-[10px] text-slate-400 font-mono shrink-0">/HPF</span>
                <button
                  type="button"
                  onClick={() => onUpdateField(test, 'Over 100', 'high')}
                  className="text-[10px] px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold"
                >
                  Over
                </button>
              </>
            )}
          </div>
        </div>
      );
    }

    const opts = getOptions(test);
    return (
      <div
        key={test.id}
        className="grid grid-cols-12 items-center gap-2 py-1.5 border-b border-slate-100 last:border-b-0"
      >
        <div className="col-span-5 min-w-0">
          <div className={`text-xs font-bold truncate ${isAbnormal ? 'text-rose-700' : 'text-slate-800'}`}>
            {test.name}
          </div>
          {test.nameAr && (
            <div className="text-[10px] text-slate-500 font-arabic truncate">{test.nameAr}</div>
          )}
        </div>
        <div className="col-span-7">
          {opts.length > 0 ? (
            <WheelSelect
              value={entry.value}
              options={opts}
              placeholderOption="-- اختر --"
              onChangeValue={(nv) =>
                onUpdateField(test, nv, isAbnormalStoolValue(code, nv) ? 'high' : 'normal')
              }
              className={`semantic-field w-full px-2.5 py-1.5 text-xs font-semibold border rounded-xl transition-colors ${
                isAbnormal
                  ? 'border-rose-400 bg-rose-50 text-rose-900 focus:ring-rose-400'
                  : 'border-slate-300 bg-white text-slate-800 focus:ring-emerald-500'
              }`}
            />
          ) : (
            <input
              type="text"
              value={entry.value}
              onChange={(e) => {
                const nv = e.target.value;
                onUpdateField(test, nv, isAbnormalStoolValue(code, nv) ? 'high' : 'normal');
              }}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-xl bg-white"
            />
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="p-4 sm:p-5 space-y-4 bg-emerald-50/25">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2 text-xs text-emerald-900">
        <div className="flex items-center gap-2 font-semibold">
          <Microscope className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>
            نموذج RealLab لفحص البراز: مرر عجلة الماوس على أي قائمة للتبديل السريع بين الخيارات.
          </span>
        </div>
        <button
          type="button"
          onClick={onResetDefaults}
          className="px-2.5 py-1 rounded-lg bg-white border border-emerald-300 hover:bg-emerald-100 text-emerald-800 font-bold flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>تعبئة القيم الطبيعية</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-emerald-200/80 shadow-2xs p-3.5">
          <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-800 border-b border-emerald-100 pb-1.5 mb-2 flex items-center justify-between">
            <span>Physical Examination</span>
            <span className="font-arabic text-slate-500 font-semibold">الفحص الفيزيائي</span>
          </div>
          <div>{PHYSICAL_STOOL_CODES.map((c) => renderRow(c))}</div>
        </div>

        <div className="bg-white rounded-2xl border border-teal-200/80 shadow-2xs p-3.5">
          <div className="text-xs font-extrabold uppercase tracking-wider text-teal-800 border-b border-teal-100 pb-1.5 mb-2 flex items-center justify-between">
            <span>Microscopic Examination</span>
            <span className="font-arabic text-slate-500 font-semibold">الفحص الميكروسكوبي</span>
          </div>
          <div>{MICRO_STOOL_CODES.map((c) => renderRow(c))}</div>
        </div>
      </div>
    </div>
  );
}
