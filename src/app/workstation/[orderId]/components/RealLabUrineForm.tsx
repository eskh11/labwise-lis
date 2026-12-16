'use client';

import React, { useMemo, useState } from 'react';
import { Check, RotateCcw, Microscope } from 'lucide-react';
import WheelSelect from '@/components/ui/WheelSelect';

interface ResultStateEntry {
  value: string;
  flag: string;
  comment: string;
}

interface RealLabUrineFormProps {
  tests: any[];
  patientGender?: string | null;
  results: Record<string, ResultStateEntry>;
  onUpdateField: (test: any, value: string, flag?: string, comment?: string) => void;
  onResetDefaults: () => void;
  isVerified?: boolean;
  isPrintSelected?: boolean;
  onToggleVerified?: () => void;
  onTogglePrintSelected?: () => void;
}

// Section grouping matching RealLab URINE.ini & Urine Examination window
const PHYSICAL_CODES = ['U_VOL', 'U_COL', 'U_ODOR', 'U_ASP', 'U_DEP'];
const CHEMICAL_CODES = [
  'U_PH',
  'U_ALB',
  'U_GLU',
  'U_ACET',
  'U_NIT',
  'U_SG',
  'U_BIL',
  'U_URO',
  'U_LEUC',
  'U_BLD',
];
const MICRO_LEFT_CODES = [
  'U_PUS',
  'U_RBC',
  'U_EPI',
  'U_CAST',
  'U_CRYS',
  'U_AMORPH',
  'U_OVA',
];
const MICRO_RIGHT_CODES = [
  'U_SPERM',
  'U_MUCUS',
  'U_ARTIF',
  'U_FUNGI',
  'U_BACT',
];

const QUANTITY_MODIFIERS = ['Few', '+', '++', '+++', '++++', 'Some', 'Many', 'Seen'];
const MODIFIER_CODES = new Set(['U_CAST', 'U_CRYS', 'U_OVA', 'U_ARTIF', 'U_FUNGI', 'U_BACT', 'U_SPERM']);
const ACIDIC_CRYSTALS = ['Absent', 'Uric Acid', 'Amorphous Urates', 'Calcium oxalate', 'Cysteine', 'Cholesterol', 'Leucine', 'Tyrosine', 'Urates'];
const ALKALINE_CRYSTALS = ['Absent', 'Ammonium Urates', 'Amorphous Phosphates', 'Triple phosphates', 'Calcium oxalate'];

function isAbnormalUrineValue(code: string, val: string): boolean {
  const v = String(val || '').trim().toLowerCase();
  if (!v) return false;
  if (code === 'U_VOL') return v.includes('24');
  if (code === 'U_COL') return !['amber yellow', 'yellow', 'pale yellow'].includes(v);
  if (code === 'U_ODOR') return v !== 'aromatic';
  if (code === 'U_ASP') return v !== 'clear';
  if (code === 'U_SG') {
    const n = parseFloat(v);
    return !Number.isNaN(n) && (n < 1015 || n > 1025);
  }
  if (code === 'U_PH') return false;
  if (code === 'U_URO') return v !== 'normal';
  if (code === 'U_PUS' || code === 'U_RBC') {
    if (v === 'absent') return false;
    if (v.includes('over')) return true;
    const nums = v.match(/\d+/g)?.map((n) => parseInt(n, 10)) || [];
    const maxLim = code === 'U_PUS' ? 5 : 3;
    return nums.some((n) => n > maxLim);
  }
  return v !== 'absent' && v !== 'nil' && v !== 'negative' && v !== 'few';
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

function parseValueAndModifier(val: string): { base: string; modifier: string } {
  const raw = String(val || '').trim();
  const match = raw.match(/^(.*?)\s*\(([^)]+)\)$/);
  if (match) {
    return { base: match[1].trim(), modifier: match[2].trim() };
  }
  return { base: raw, modifier: '' };
}

export default function RealLabUrineForm({
  tests,
  patientGender,
  results,
  onUpdateField,
  onResetDefaults,
  isVerified,
  isPrintSelected,
  onToggleVerified,
  onTogglePrintSelected,
}: RealLabUrineFormProps) {
  const testByCode = useMemo(() => {
    const m = new Map<string, any>();
    for (const t of tests) m.set(String(t.code).toUpperCase(), t);
    return m;
  }, [tests]);

  const reactionVal = useMemo(() => {
    const phTest = testByCode.get('U_PH');
    return phTest ? results[phTest.id]?.value || '' : '';
  }, [testByCode, results]);

  const primaryCommentTest = testByCode.get('U_OTHER') || testByCode.get('U_VOL') || tests[0];
  const [commentEnabled, setCommentEnabled] = useState<boolean>(() =>
    Boolean(primaryCommentTest && results[primaryCommentTest.id]?.comment)
  );
  const [outsideHint, setOutsideHint] = useState<boolean>(() =>
    Boolean(
      primaryCommentTest &&
        results[primaryCommentTest.id]?.comment?.includes('Sample taken outside')
    )
  );

  const isFemale = String(patientGender || '').toLowerCase() === 'female';

  const getOptions = (test: any): string[] => {
    if (test.code === 'U_CRYS') {
      const rLow = reactionVal.toLowerCase();
      if (rLow.includes('alkal')) return ALKALINE_CRYSTALS;
      if (rLow.includes('acid')) return ACIDIC_CRYSTALS;
    }
    if (test.selectOptions) {
      try {
        const parsed = JSON.parse(test.selectOptions);
        if (Array.isArray(parsed)) return parsed;
      } catch {}
    }
    return [];
  };

  const renderFieldRow = (code: string) => {
    const test = testByCode.get(code);
    if (!test) return null;
    const entry = results[test.id] || { value: '', flag: 'normal', comment: '' };
    const checked = Boolean(entry.value && entry.value.trim().length > 0);
    const isRangeCell = code === 'U_PUS' || code === 'U_RBC';
    const isAbnormal = isAbnormalUrineValue(code, entry.value);
    const labelText =
      code === 'U_SPERM' && isFemale ? 'Trophozoite / Cells' : test.name;

    const handleToggleCheck = () => {
      if (checked) {
        onUpdateField(test, '', 'normal');
      } else {
        const def =
          test.defaultValues ||
          (code === 'U_PH' ? 'Acidic / pH 6' : 'Absent');
        onUpdateField(test, def, isAbnormalUrineValue(code, def) ? 'high' : 'normal');
      }
    };

    if (isRangeCell) {
      const parsed = parseDualRange(entry.value);
      const isSpecial = Boolean(parsed.special);
      return (
        <div
          key={test.id}
          className="grid grid-cols-12 items-center gap-2 py-1 border-b border-slate-100 last:border-b-0"
        >
          <div className="col-span-5 flex items-center gap-2 min-w-0">
            <input
              type="checkbox"
              checked={checked}
              onChange={handleToggleCheck}
              className="rounded border-slate-300 text-sky-600 h-4 w-4 shrink-0"
            />
            <span
              className={`text-xs font-bold truncate ${
                isAbnormal ? 'text-rose-700' : 'text-slate-800'
              }`}
              title={`${test.name}${test.nameAr ? ` (${test.nameAr})` : ''}`}
            >
              {labelText}
            </span>
          </div>

          <div className="col-span-7 flex items-center gap-1.5">
            {isSpecial ? (
              <div className="flex-1 flex items-center gap-1">
                <input
                  type="text"
                  value={parsed.special}
                  onChange={(e) => {
                    const nv = e.target.value;
                    onUpdateField(test, nv, isAbnormalUrineValue(code, nv) ? 'high' : 'normal');
                  }}
                  className="flex-1 px-2 py-1 text-xs font-bold border border-slate-300 rounded-md bg-white"
                />
                <button
                  type="button"
                  onClick={() => onUpdateField(test, '0 - 2', 'normal')}
                  className="text-[10px] px-1.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold"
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
                      minVal && parsed.max
                        ? `${minVal} - ${parsed.max}`
                        : minVal || parsed.max;
                    onUpdateField(
                      test,
                      combined,
                      isAbnormalUrineValue(code, combined) ? 'high' : 'normal'
                    );
                  }}
                  className={`semantic-field w-14 px-2 py-1 text-xs font-mono font-bold text-center border rounded-md ${
                    isAbnormal
                      ? 'border-rose-400 bg-rose-50 text-rose-900'
                      : 'border-slate-300 bg-white text-slate-800'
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
                      parsed.min && maxVal
                        ? `${parsed.min} - ${maxVal}`
                        : parsed.min || maxVal;
                    onUpdateField(
                      test,
                      combined,
                      isAbnormalUrineValue(code, combined) ? 'high' : 'normal'
                    );
                  }}
                  className={`semantic-field w-14 px-2 py-1 text-xs font-mono font-bold text-center border rounded-md ${
                    isAbnormal
                      ? 'border-rose-400 bg-rose-50 text-rose-900'
                      : 'border-slate-300 bg-white text-slate-800'
                  }`}
                />
                <span className="text-[10px] text-slate-400 font-mono shrink-0">/HPF</span>
                <button
                  type="button"
                  onClick={() => onUpdateField(test, 'Over 100', 'high')}
                  className="text-[10px] px-1.5 py-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold cursor-pointer"
                  title="Set Over 100 /HPF"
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
    const hasMod = MODIFIER_CODES.has(code);
    const supportsDual = code === 'U_CRYS' || code === 'U_CAST';
    const splitParts = supportsDual
      ? String(entry.value || '')
          .split(/\s*;\s*/)
          .filter(Boolean)
      : [String(entry.value || '')];
    const { base, modifier } = parseValueAndModifier(splitParts[0] || '');
    const secondParsed = parseValueAndModifier(splitParts[1] || '');
    const showModifier = hasMod && base && base.toLowerCase() !== 'absent';

    const combineDual = (b1: string, m1: string, b2: string, m2: string) => {
      const p1 = b1 ? (m1 && b1.toLowerCase() !== 'absent' ? `${b1} (${m1})` : b1) : '';
      const p2 =
        supportsDual && b2 && b2.toLowerCase() !== 'absent'
          ? m2
            ? `${b2} (${m2})`
            : b2
          : '';
      return [p1, p2].filter(Boolean).join(' ; ');
    };

    return (
      <div
        key={test.id}
        className="grid grid-cols-12 items-start gap-2 py-1 border-b border-slate-100 last:border-b-0"
      >
        <div className="col-span-5 flex items-center gap-2 pt-1 min-w-0">
          <input
            type="checkbox"
            checked={checked}
            onChange={handleToggleCheck}
            className="rounded border-slate-300 text-sky-600 h-4 w-4 shrink-0"
          />
          <span
            className={`text-xs font-bold truncate ${
              isAbnormal ? 'text-rose-700' : 'text-slate-800'
            }`}
            title={`${test.name}${test.nameAr ? ` (${test.nameAr})` : ''}`}
          >
            {labelText}
          </span>
        </div>

        <div className="col-span-7 space-y-1">
          {opts.length > 0 ? (
            <WheelSelect
              value={opts.includes(base) ? base : base || ''}
              options={opts}
              placeholderOption="-- Select --"
              onChangeValue={(nv) => {
                const combined = supportsDual
                  ? combineDual(nv, nv.toLowerCase() === 'absent' ? '' : modifier, nv.toLowerCase() === 'absent' ? '' : secondParsed.base, secondParsed.modifier)
                  : nv;
                onUpdateField(test, combined, isAbnormalUrineValue(code, combined) ? 'high' : 'normal');
              }}
              className={`semantic-field w-full py-1.5 text-xs font-semibold text-center border rounded-xl transition-colors ${
                isAbnormal
                  ? 'border-rose-400 bg-rose-50 text-rose-900 focus:ring-rose-400'
                  : 'border-slate-300 bg-white text-slate-900 focus:ring-blue-500'
              }`}
            />
          ) : (
            <input
              type="text"
              value={entry.value}
              onChange={(e) => {
                const nv = e.target.value;
                onUpdateField(test, nv, isAbnormalUrineValue(code, nv) ? 'high' : 'normal');
              }}
              className="w-full px-2.5 py-1.5 text-xs text-center border border-slate-300 rounded-xl bg-white"
            />
          )}

          {showModifier && (
            <WheelSelect
              value={modifier}
              options={QUANTITY_MODIFIERS}
              placeholderOption="+ Grade / Count (Few, +, ++...)"
              onChangeValue={(mod) => {
                const combined = supportsDual
                  ? combineDual(base, mod, secondParsed.base, secondParsed.modifier)
                  : mod
                  ? `${base} (${mod})`
                  : base;
                onUpdateField(test, combined, 'high');
              }}
              className="semantic-field w-full py-1 text-[11px] text-center bg-blue-50 border border-blue-200 rounded-xl text-blue-900 font-semibold focus:ring-blue-500"
            />
          )}

          {supportsDual && showModifier && opts.length > 0 && (
            <div className="pt-1 border-t border-dashed border-slate-200 space-y-1">
              <WheelSelect
                value={secondParsed.base || ''}
                options={opts.filter((o) => o.toLowerCase() !== 'absent')}
                placeholderOption="+ Secondary Finding (Optional)..."
                onChangeValue={(b2) => {
                  const combined = combineDual(base, modifier, b2, b2 ? secondParsed.modifier : '');
                  onUpdateField(test, combined, 'high');
                }}
                className="semantic-field w-full py-1 text-[11px] text-center border border-slate-300 bg-slate-50 rounded-xl text-slate-800 font-semibold"
              />
              {secondParsed.base && (
                <WheelSelect
                  value={secondParsed.modifier}
                  options={QUANTITY_MODIFIERS}
                  placeholderOption="+ 2nd Grade / Count..."
                  onChangeValue={(m2) => {
                    const combined = combineDual(base, modifier, secondParsed.base, m2);
                    onUpdateField(test, combined, 'high');
                  }}
                  className="semantic-field w-full py-1 text-[11px] text-center bg-blue-50/70 border border-blue-200 rounded-xl text-blue-900 font-semibold"
                />
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  const commentText = primaryCommentTest ? results[primaryCommentTest.id]?.comment || '' : '';

  const updateSharedComment = (txt: string) => {
    if (!primaryCommentTest) return;
    const cur = results[primaryCommentTest.id] || { value: primaryCommentTest.defaultValues || '', flag: 'normal', comment: '' };
    onUpdateField(primaryCommentTest, cur.value, cur.flag, txt);
  };

  return (
    <div className="p-4 sm:p-5 space-y-4 bg-slate-50/40">
      {/* Header hint */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-700">
        <div className="flex items-center gap-2 font-semibold">
          <Microscope className="w-4 h-4 text-slate-600 shrink-0" />
          <span>
            وضع RealLab السريع: القيم الطبيعية الافتراضية (<code className="font-mono font-bold">Absent / Normal / Clear</code>) جاهزة — عدّل فقط ما رأيته تحت الميكروسكوب أو بالشريط.
          </span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {onToggleVerified && (
            <label className="inline-flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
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
            <label className="inline-flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isPrintSelected !== false}
                onChange={onTogglePrintSelected}
                className="rounded border-slate-300 text-sky-600 h-4 w-4"
              />
              <span>Print</span>
            </label>
          )}
          <button
            type="button"
            onClick={onResetDefaults}
            className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>إعادة ضبط القيم الطبيعية</span>
          </button>
        </div>
      </div>

      {/* 2-Column Organized Sections mirroring RealLab screenshot */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* LEFT COLUMN: Physical Examination + Microscopic Examination */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-3.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-800 border-b border-slate-100 pb-1.5 mb-2 flex items-center justify-between">
              <span>Physical Examination</span>
              <span className="font-arabic text-slate-500 font-semibold">الفحص الفيزيائي</span>
            </div>
            <div className="space-y-0.5">{PHYSICAL_CODES.map((c) => renderFieldRow(c))}</div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-3.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-800 border-b border-slate-100 pb-1.5 mb-2 flex items-center justify-between">
              <span>Microscopic Examination</span>
              <span className="font-arabic text-slate-500 font-semibold">الفحص الميكروسكوبي</span>
            </div>
            <div className="space-y-0.5">{MICRO_LEFT_CODES.map((c) => renderFieldRow(c))}</div>
          </div>
        </div>

        {/* RIGHT COLUMN: Chemical Examination + Microscopic Findings */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-3.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-800 border-b border-slate-100 pb-1.5 mb-2 flex items-center justify-between">
              <span>Chemical Examination</span>
              <span className="font-arabic text-slate-500 font-semibold">الفحص الكيميائي (الشريط)</span>
            </div>
            <div className="space-y-0.5">{CHEMICAL_CODES.map((c) => renderFieldRow(c))}</div>
          </div>

          <div className="bg-white rounded-xl border border-dashed border-slate-300 shadow-2xs p-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600 border-b border-slate-100 pb-1.5 mb-2 flex items-center justify-between">
              <span>Additional Microscopic Findings</span>
              <span className="font-arabic text-slate-500">فطريات وبكتيريا وإضافات</span>
            </div>
            <div className="space-y-0.5">{MICRO_RIGHT_CODES.map((c) => renderFieldRow(c))}</div>
          </div>
        </div>
      </div>

      {/* Bottom Comment + Outside Sample Hint */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={commentEnabled || Boolean(commentText)}
              onChange={(e) => {
                setCommentEnabled(e.target.checked);
                if (!e.target.checked) updateSharedComment('');
              }}
              className="rounded border-slate-300 text-sky-600"
            />
            <span>Comment / ملاحظات التقرير</span>
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={outsideHint}
              onChange={(e) => {
                const next = e.target.checked;
                setOutsideHint(next);
                setCommentEnabled(true);
                const tag = 'Sample taken outside lab.';
                if (next && !commentText.includes(tag)) {
                  updateSharedComment(commentText ? `${commentText} | ${tag}` : tag);
                } else if (!next) {
                  updateSharedComment(commentText.replace(/\s*\|?\s*Sample taken outside lab\.?/g, '').trim());
                }
              }}
              className="rounded border-slate-300 text-sky-600"
            />
            <span>Sample taken outside lab hint</span>
          </label>
        </div>

        {(commentEnabled || commentText) && (
          <input
            type="text"
            placeholder="Write urine report comment..."
            value={commentText}
            onChange={(e) => updateSharedComment(e.target.value)}
            className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-slate-50 focus:bg-white"
          />
        )}
      </div>
    </div>
  );
}
