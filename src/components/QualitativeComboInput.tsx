'use client';

import React from 'react';
import WheelSelect from '@/components/ui/WheelSelect';

export const TITER_PRESETS_STANDARD = [
  '1/40',
  '1/80',
  '1/160',
  '1/320',
  '1/640',
  '1/1280',
];

export const TITER_PRESETS_LATEX = [
  '1/12',
  '1/24',
  '1/48',
  '1/96',
  '1/192',
  '1/384',
  '1/512',
];

export const TITER_PRESETS_ASO = ['200', '400', '600', '800', '1000'];

export const TITER_PRESETS_BILH = [
  '1/80',
  '1/160',
  '1/320',
  '1/512',
  '1/640',
  '1/1280',
  '1/2560',
];

export const COMBO_ELIGIBLE_CATEGORIES = new Set([
  'HEPATITIS',
  'TORCH',
  'WIDAL',
  'BRUCELLA',
  'BILH',
  'HELICOBACTER',
  'SEROLOGY',
  'PREGNANCY',
  'ABUSE',
  'MOLECULAR',
]);

export function parseQualitativeComboValue(
  raw: string,
  options: string[]
): { status: string; extra: string } {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return { status: '', extra: '' };

  // If the full value matches one of the dropdown options verbatim (e.g. legacy "Negative (Non-Reactive)")
  const exact = options.find((o) => o.toLowerCase() === trimmed.toLowerCase());
  if (exact) {
    return { status: exact, extra: '' };
  }

  const parenMatch = trimmed.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
  if (parenMatch) {
    const basePart = parenMatch[1].trim();
    const extraPart = parenMatch[2].trim();
    const matchedOpt = options.find((o) => o.toLowerCase() === basePart.toLowerCase());
    if (matchedOpt) {
      return { status: matchedOpt, extra: extraPart };
    }
  }

  // If it looks like a pure number/titer (e.g. "1.85" or "1/160" or "> 100")
  if (/^[<>≤≥]?\s*\d+([.,/]\d+)?$/.test(trimmed)) {
    return { status: '', extra: trimmed };
  }

  return { status: trimmed, extra: '' };
}

export function formatQualitativeComboValue(status: string, extra: string): string {
  const s = status.trim();
  const e = extra.trim();
  if (s && e) return `${s} (${e})`;
  if (s) return s;
  if (e) return e;
  return '';
}

export function getTiterPresetsForTest(categoryCode: string, testCode: string): string[] | null {
  const cat = categoryCode.toUpperCase();
  const code = testCode.toUpperCase();

  if (cat === 'WIDAL' || cat === 'BRUCELLA') return TITER_PRESETS_STANDARD;
  if (cat === 'BILH') return TITER_PRESETS_BILH;
  if (code === 'ASO_LATEX') return TITER_PRESETS_ASO;
  if (['CRP_LATEX', 'RF_LATEX', 'ROSE_WAALER'].includes(code)) return TITER_PRESETS_LATEX;
  if (cat === 'TORCH') return TITER_PRESETS_STANDARD;
  return null;
}

interface QualitativeComboInputProps {
  testId: string;
  categoryCode: string;
  testCode: string;
  value: string;
  options: string[];
  flag: string;
  unit?: string | null;
  onChangeValue: (nextValue: string) => void;
  onKeyDownEnter?: (e: React.KeyboardEvent<HTMLElement>) => void;
}

/**
 * RealLab-style paired input: Wheel-scrollable qualitative result dropdown
 * alongside a numeric COI/Index/Titer input (e.g. "Weak Positive (1.85)").
 */
export default function QualitativeComboInput({
  testId,
  categoryCode,
  testCode,
  value,
  options,
  flag,
  unit,
  onChangeValue,
  onKeyDownEnter,
}: QualitativeComboInputProps) {
  const { status, extra } = parseQualitativeComboValue(value, options);
  const titerPresets = getTiterPresetsForTest(categoryCode, testCode);
  const datalistId = titerPresets ? `titer-presets-${testId}` : undefined;

  const isAbnormal = flag === 'high' || flag.includes('critical');
  const selectColorClass = isAbnormal
    ? 'border-rose-400 bg-rose-50/90 text-rose-900 font-bold focus:ring-rose-400'
    : status
    ? 'border-blue-300 bg-blue-50/60 text-blue-950 font-semibold focus:ring-blue-500'
    : 'border-slate-300 bg-white text-slate-900 focus:ring-blue-500';

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-1.5 w-full">
      <WheelSelect
        value={status}
        options={options}
        placeholderOption="-- اختر النتيجة --"
        onChangeValue={(nextStatus) =>
          onChangeValue(formatQualitativeComboValue(nextStatus, extra))
        }
        onKeyDown={onKeyDownEnter}
        wrapperClassName="flex-1 min-w-[140px]"
        className={`semantic-field result-entry-input w-full py-1.5 text-sm text-center border rounded-xl ${selectColorClass}`}
      />

      <div className="relative w-full sm:w-32 shrink-0">
        <input
          type="text"
          dir="ltr"
          list={datalistId}
          value={extra}
          onKeyDown={onKeyDownEnter}
          onChange={(e) =>
            onChangeValue(formatQualitativeComboValue(status, e.target.value))
          }
          placeholder={titerPresets ? 'Titer (1/80)' : unit ? `الرقم (${unit})` : 'الرقم / COI'}
          title="أدخل القيمة الرقمية أو الـ Titer بجانب النتيجة (اختياري)"
          className={`semantic-field result-entry-input w-full px-2.5 py-1.5 text-sm font-mono font-bold text-center rounded-xl border focus:outline-none focus:ring-2 transition-colors ${
            extra
              ? isAbnormal
                ? 'border-rose-400 bg-rose-50 text-rose-900 focus:ring-rose-400'
                : 'border-blue-400 bg-blue-50/70 text-blue-950 focus:ring-blue-500'
              : 'border-slate-300 bg-white text-slate-800 focus:border-blue-600 focus:ring-blue-500/20'
          }`}
        />
        {datalistId && titerPresets && (
          <datalist id={datalistId}>
            {titerPresets.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        )}
      </div>
    </div>
  );
}
