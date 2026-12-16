import React from 'react';
import type { HighlightStyle, SemenTemplateMode } from '@/lib/reportAppearance';
import { selectMatchingReferenceRange } from '@/lib/referenceRangeHelper';
import { hasEnteredResultValue } from '@/lib/reportHelpers';

interface ReportSemenSectionProps {
  order: any;
  category: any;
  tests: any[];
  mode: SemenTemplateMode;
  highlightStyle: HighlightStyle;
  showBulletSymbols: boolean;
  refRangeOverrides?: Record<string, string>;
  hiddenTestCodes?: Set<string>;
}

function getTestByCode(tests: any[], orderResults: any[]) {
  const map = new Map<string, { test: any; val: string; numeric: number | null; flag: string; ref: string }>();
  for (const t of tests || []) {
    const code = String(t.code || '').toUpperCase();
    const res = (orderResults || []).find((r: any) => r.testDefinitionId === t.id);
    const val = res && hasEnteredResultValue(res.resultValue) ? String(res.resultValue).trim() : '';
    const num = val ? Number.parseFloat(val) : NaN;
    const range = selectMatchingReferenceRange(t.referenceRanges, 'male', 30);
    map.set(code, {
      test: t,
      val,
      numeric: Number.isFinite(num) ? num : null,
      flag: String(res?.flag || 'normal').toLowerCase(),
      ref: range?.displayText || '',
    });
  }
  return map;
}

function formatMillionPerMl(conc: number | null, pct: number | null): string {
  if (conc === null || pct === null || Number.isNaN(conc) || Number.isNaN(pct)) return '';
  return `${((conc * pct) / 100).toFixed(1)} million/ml`;
}

function highlightClass(isAbn: boolean, style: HighlightStyle): string {
  if (!isAbn || style === 'none') return 'font-semibold text-slate-900';
  if (style === 'yellow') return 'bg-yellow-300 font-bold text-slate-950 px-2 py-0.5 rounded-[2px]';
  return 'bg-slate-200/90 font-bold text-slate-950 px-2 py-0.5 rounded-[2px]';
}

function MiniBarChart({
  bars,
  legend,
}: {
  bars: Array<{ label: string; value: number; color: string }>;
  legend?: boolean;
}) {
  return (
    <div className="inline-flex items-start gap-2.5 border border-slate-400 bg-white px-2.5 py-2 rounded-[2px]">
      <svg width="118" height="82" viewBox="0 0 118 82" className="shrink-0">
        {[0, 20, 40, 60, 80, 100].map((tick) => {
          const y = 70 - (tick / 100) * 60;
          return (
            <g key={tick}>
              <line x1="20" y1={y} x2="112" y2={y} stroke="#e2e8f0" strokeWidth="0.8" />
              <text x="17" y={y + 3} fontSize="7" textAnchor="end" fill="#475569">
                {tick}
              </text>
            </g>
          );
        })}
        <line x1="20" y1="10" x2="20" y2="70" stroke="#334155" strokeWidth="1" />
        <line x1="20" y1="70" x2="112" y2="70" stroke="#334155" strokeWidth="1" />
        {bars.map((b, i) => {
          const clamped = Math.max(0, Math.min(100, b.value || 0));
          const h = (clamped / 100) * 60;
          const bw = 16;
          const x = 25 + i * 21;
          const y = 70 - h;
          return (
            <rect
              key={b.label}
              x={x}
              y={y}
              width={bw}
              height={h}
              fill={b.color}
              stroke="#1e293b"
              strokeWidth="0.6"
            />
          );
        })}
      </svg>
      {legend && (
        <div className="space-y-1 text-[9px] text-slate-700 pt-1">
          {bars.map((b) => (
            <div key={b.label} className="flex items-center gap-1">
              <span
                className="inline-block w-2.5 h-2.5 border border-slate-500"
                style={{ backgroundColor: b.color }}
              />
              <span>{b.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MotilityCurveChart({ points }: { points: Array<{ label: string; value: number }> }) {
  return (
    <div className="inline-block border border-slate-400 bg-white px-2.5 py-2 rounded-[2px]">
      <svg width="215" height="92" viewBox="0 0 215 92">
        {[0, 20, 40, 60, 80, 100].map((tick) => {
          const y = 74 - (tick / 100) * 62;
          return (
            <g key={tick}>
              <line
                x1="24"
                y1={y}
                x2="205"
                y2={y}
                stroke={tick === 60 ? '#0f172a' : '#e2e8f0'}
                strokeDasharray={tick === 60 ? '2 2' : undefined}
                strokeWidth="0.8"
              />
              <text x="20" y={y + 3} fontSize="7" textAnchor="end" fill="#475569">
                {tick}
              </text>
            </g>
          );
        })}
        <text x="204" y="34" fontSize="7" textAnchor="end" fontWeight="bold" fill="#15803d">
          Normal &gt;= 60
        </text>
        <line x1="24" y1="12" x2="24" y2="74" stroke="#334155" strokeWidth="1" />
        <line x1="24" y1="74" x2="205" y2="74" stroke="#334155" strokeWidth="1" />
        {points.map((pt, idx) => {
          const h = (Math.max(0, Math.min(100, pt.value || 0)) / 100) * 62;
          const x = 32 + idx * 42;
          const y = 74 - h;
          return (
            <g key={pt.label}>
              <rect x={x} y={y} width="32" height={h} fill="#15803d" stroke="#14532d" strokeWidth="0.7" />
              <text x={x + 16} y="85" fontSize="8" textAnchor="middle" fill="#1e293b">
                {pt.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function MorphologySvgBox({
  pct,
  variant,
}: {
  pct: string;
  variant: 'motility' | 'head' | 'mid' | 'tail' | 'micro';
}) {
  return (
    <div className="border border-slate-300 bg-white rounded-[2px] p-1.5 relative w-[160px] h-[72px] flex items-center justify-center shrink-0">
      <span className="absolute top-1 left-1.5 text-[9px] font-bold text-slate-900 bg-slate-100 border border-slate-300 px-1 rounded-[2px]">
        {pct || '0'} %
      </span>
      <svg width="136" height="58" viewBox="0 0 136 58">
        {variant === 'motility' && (
          <>
            <ellipse cx="32" cy="20" rx="8" ry="5" fill="#16a34a" stroke="#1e293b" />
            <path d="M40 20 Q56 14 70 22" fill="none" stroke="#1e293b" strokeWidth="1.4" />
            <ellipse cx="92" cy="18" rx="8" ry="5" fill="#22c55e" stroke="#1e293b" />
            <path d="M100 18 Q114 24 128 16" fill="none" stroke="#1e293b" strokeWidth="1.4" />
            <ellipse cx="48" cy="42" rx="8" ry="5" fill="#16a34a" stroke="#1e293b" />
            <path d="M56 42 Q74 48 92 40" fill="none" stroke="#1e293b" strokeWidth="1.4" />
          </>
        )}
        {variant === 'head' && (
          <>
            {/* Tapered, Pyriform, Round, Amorphous */}
            <ellipse cx="26" cy="18" rx="10" ry="3.5" fill="#f59e0b" stroke="#1e293b" />
            <line x1="36" y1="18" x2="58" y2="18" stroke="#1e293b" strokeWidth="1.2" />
            <circle cx="84" cy="18" r="7" fill="#ef4444" stroke="#1e293b" />
            <line x1="91" y1="18" x2="118" y2="18" stroke="#1e293b" strokeWidth="1.2" />
            <path d="M22 42 Q32 32 42 40 Q35 50 22 42 Z" fill="#0ea5e9" stroke="#1e293b" />
            <line x1="42" y1="41" x2="72" y2="41" stroke="#1e293b" strokeWidth="1.2" />
            <ellipse cx="92" cy="42" rx="9" ry="5.5" fill="#8b5cf6" stroke="#1e293b" />
            <circle cx="90" cy="41" r="1.5" fill="#fff" />
            <line x1="101" y1="42" x2="124" y2="42" stroke="#1e293b" strokeWidth="1.2" />
          </>
        )}
        {variant === 'mid' && (
          <>
            <ellipse cx="28" cy="20" rx="8" ry="5" fill="#16a34a" stroke="#1e293b" />
            <path d="M36 20 L42 29 L68 25" fill="none" stroke="#ef4444" strokeWidth="2.2" />
            <ellipse cx="92" cy="20" rx="8" ry="5" fill="#22c55e" stroke="#1e293b" />
            <path d="M98 24 L108 16 L128 22" fill="none" stroke="#0284c7" strokeWidth="2" />
            <ellipse cx="44" cy="44" rx="8" ry="5" fill="#16a34a" stroke="#1e293b" />
            <rect x="52" y="40" width="12" height="7" rx="3" fill="#f97316" stroke="#1e293b" />
            <line x1="64" y1="44" x2="96" y2="44" stroke="#1e293b" strokeWidth="1.2" />
          </>
        )}
        {variant === 'tail' && (
          <>
            <ellipse cx="24" cy="18" rx="7" ry="4.5" fill="#0ea5e9" stroke="#1e293b" />
            <line x1="31" y1="18" x2="45" y2="18" stroke="#ef4444" strokeWidth="1.6" />
            <ellipse cx="76" cy="18" rx="7" ry="4.5" fill="#0ea5e9" stroke="#1e293b" />
            <path d="M83 18 L98 18 L106 30" fill="none" stroke="#ef4444" strokeWidth="1.6" />
            <ellipse cx="38" cy="44" rx="7" ry="4.5" fill="#0ea5e9" stroke="#1e293b" />
            <path d="M45 44 C60 36 66 52 54 50 C48 48 56 38 66 44" fill="none" stroke="#ef4444" strokeWidth="1.5" />
          </>
        )}
        {variant === 'micro' && (
          <>
            <ellipse cx="30" cy="20" rx="4.5" ry="3" fill="#f43f5e" stroke="#1e293b" />
            <line x1="35" y1="20" x2="58" y2="20" stroke="#1e293b" strokeWidth="1.1" />
            <ellipse cx="86" cy="24" rx="4" ry="2.5" fill="#f43f5e" stroke="#1e293b" />
            <line x1="90" y1="24" x2="112" y2="24" stroke="#1e293b" strokeWidth="1.1" />
            <ellipse cx="52" cy="44" rx="4" ry="2.5" fill="#f43f5e" stroke="#1e293b" />
            <line x1="56" y1="44" x2="80" y2="44" stroke="#1e293b" strokeWidth="1.1" />
          </>
        )}
      </svg>
    </div>
  );
}

export default function ReportSemenSection({
  order,
  category,
  tests,
  mode,
  highlightStyle,
  showBulletSymbols,
  refRangeOverrides = {},
  hiddenTestCodes = new Set(),
}: ReportSemenSectionProps) {
  const map = getTestByCode(tests, order.testResults || []);

  const isWho5 =
    mode === 'who5' ||
    (mode === 'auto' && category.code === 'SEMEN5');

  const isCompact = mode === 'who4_compact';

  const getEntry = (...codes: string[]) => {
    for (const c of codes) {
      if (hiddenTestCodes.has(c)) continue;
      const item = map.get(c);
      if (item && item.val) return item;
    }
    return null;
  };

  const concEntry = getEntry('SEM_CONC', 'SEMEN_CONC');
  const concNum = concEntry?.numeric ?? null;

  const renderRow = (label: string, entry: ReturnType<typeof getEntry>, extraRight?: string) => {
    if (!entry) return null;
    const isAbn = entry.flag && entry.flag !== 'normal';
    const refText = refRangeOverrides[entry.test.id] ?? entry.ref;
    const unit = entry.test.unit ? ` ${entry.test.unit}` : '';
    const displayVal = entry.val.includes(entry.test.unit || '')
      ? entry.val
      : `${entry.val}${unit}`;

    return (
      <div key={entry.test.id} className="grid grid-cols-12 items-baseline py-0.5 text-[13px] print:text-[12px]">
        <div className="col-span-5 pl-4 text-slate-900 font-medium flex items-center gap-1.5">
          {showBulletSymbols && <span className="text-[11px] text-slate-600">•</span>}
          <span>{label}</span>
        </div>
        <div className="col-span-3 flex items-center gap-2">
          <span className="text-slate-600 font-bold">:</span>
          <span className={highlightClass(isAbn, highlightStyle)}>{displayVal}</span>
          {extraRight ? <span className="text-[11.5px] text-slate-600 font-mono">{extraRight}</span> : null}
        </div>
        <div className="col-span-4 text-slate-700 font-mono text-[12px] whitespace-pre-line">
          {refText}
        </div>
      </div>
    );
  };

  const renderSectionGroup = (title: string, rows: Array<React.ReactNode>) => {
    const nonNull = rows.filter(Boolean);
    if (nonNull.length === 0) return null;
    return (
      <div className="space-y-0.5">
        <div className="font-bold underline text-[14px] text-slate-900 pt-1.5">{title}</div>
        <div>{nonNull}</div>
      </div>
    );
  };

  if (isWho5) {
    const vitality = getEntry('SEMEN_VITALITY', 'SEM_VITALITY');
    const dead = getEntry('SEMEN_DEAD', 'SEM_DEAD');
    const pr = getEntry('SEMEN_PR_MOT', 'SEM_PR');
    const np = getEntry('SEMEN_NP_MOT', 'SEM_NP');
    const im = getEntry('SEMEN_IM_MOT', 'SEM_IM');
    const totalMot =
      pr?.numeric !== null && pr?.numeric !== undefined && np?.numeric !== null && np?.numeric !== undefined
        ? Math.round((pr.numeric + np.numeric) * 10) / 10
        : null;
    const normMorph = getEntry('SEMEN_NORMAL_KRUGER', 'SEM_NORM');
    const teratoVal =
      normMorph?.numeric !== null && normMorph?.numeric !== undefined
        ? Math.round((100 - normMorph.numeric) * 10) / 10
        : getEntry('SEM_ABN')?.numeric ?? null;

    return (
      <div className="space-y-2 pt-1" dir="ltr">
        <h3 className="text-center font-black underline text-lg sm:text-xl tracking-wide text-slate-900">
          SEMEN ANALYSIS
        </h3>

        <div className="grid grid-cols-12 text-[13.5px] font-bold underline text-slate-900">
          <div className="col-span-8" />
          <div className="col-span-4">Ref. value according to WHO</div>
        </div>

        {renderSectionGroup('Collection:', [
          renderRow('Method of Collection', getEntry('SEM_METHOD')),
          renderRow('Abstinence period', getEntry('SEMEN_ABSTINENCE', 'SEM_ABST')),
          renderRow('Time of collection', getEntry('SEM_TIME')),
        ])}

        {renderSectionGroup('Macroscopic Examination:', [
          renderRow('Volume', getEntry('SEMEN_VOL', 'SEM_VOL')),
          renderRow('Color', getEntry('SEMEN_COLOR', 'SEM_COL')),
          renderRow('Consistency', getEntry('SEMEN_CONSISTENCY', 'SEM_CONS')),
          renderRow('Liquefaction time', getEntry('SEMEN_LIQUEF', 'SEM_LIQ')),
          renderRow('Reaction', getEntry('SEMEN_PH', 'SEM_PH')),
          renderRow('Viscosity', getEntry('SEMEN_VISCOSITY', 'SEM_VISC')),
        ])}

        {renderSectionGroup('Microscopic Examination:', [
          renderRow('Concentration', concEntry),
          renderRow('Total spermatic count', getEntry('SEMEN_TOTAL_COUNT', 'SEM_TOT')),
          renderRow('Pus Cells', getEntry('SEMEN_PUS_CELLS', 'SEM_PUS')),
          renderRow('R.B.Cs', getEntry('SEMEN_RBC', 'SEM_RBC')),
          renderRow('Epithelial Cells', getEntry('SEMEN_EPITHELIAL', 'SEM_EPI')),
          renderRow('Sperm agglutination', getEntry('SEMEN_AGGLUTINATION', 'SEM_AGGLUT')),
          renderRow('Spermatogenic Cells', getEntry('SEMEN_SPERMATOGENIC', 'SEM_SPMAT')),
          renderRow('Fructose in semen', getEntry('SEMEN_FRUCTOSE', 'SEM_FRUCT')),
        ])}

        {(vitality || dead) && (
          <div className="space-y-0.5 pt-1">
            <div className="font-bold underline text-xs text-slate-900">Sperm Vitality:</div>
            {vitality && (
              <div className="grid grid-cols-12 items-center text-[11px]">
                <div className="col-span-4 pl-6 font-medium">Vitality</div>
                <div className="col-span-4 flex items-center gap-2">
                  <span>:</span>
                  <span className={highlightClass(vitality.flag !== 'normal', highlightStyle)}>
                    {vitality.val}%
                  </span>
                  <span className="text-[10px] font-mono text-slate-600">
                    {formatMillionPerMl(concNum, vitality.numeric)}
                  </span>
                </div>
                <div className="col-span-4">
                  <span className="bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold">
                    Normal: Vitality spermatic count &gt;= 58 %
                  </span>
                </div>
              </div>
            )}
            {dead && (
              <div className="grid grid-cols-12 items-center text-[11px]">
                <div className="col-span-4 pl-6 font-medium">Dead</div>
                <div className="col-span-4 flex items-center gap-2">
                  <span>:</span>
                  <span className="font-bold">{dead.val}%</span>
                  <span className="text-[10px] font-mono text-slate-600">
                    {formatMillionPerMl(concNum, dead.numeric)}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {(pr || np || im) && (
          <div className="space-y-0.5 pt-1">
            <div className="font-bold underline text-xs text-slate-900">Motility Profile :</div>
            {pr && (
              <div className="grid grid-cols-12 text-[11px]">
                <div className="col-span-4 pl-4 font-bold">Progressive motility (PR)</div>
                <div className="col-span-4 flex gap-3">
                  <span>: {pr.val}%</span>
                  <span className="text-slate-600 font-mono">{formatMillionPerMl(concNum, pr.numeric)}</span>
                </div>
              </div>
            )}
            {np && (
              <div className="grid grid-cols-12 text-[11px]">
                <div className="col-span-4 pl-4 font-bold">Non progressive (NP)</div>
                <div className="col-span-4 flex gap-3">
                  <span>: {np.val}%</span>
                  <span className="text-slate-600 font-mono">{formatMillionPerMl(concNum, np.numeric)}</span>
                </div>
              </div>
            )}
            {im && (
              <div className="grid grid-cols-12 text-[11px]">
                <div className="col-span-4 pl-4 font-bold">Immotile (IM)</div>
                <div className="col-span-4 flex gap-3">
                  <span>: {im.val}%</span>
                  <span className="text-slate-600 font-mono">{formatMillionPerMl(concNum, im.numeric)}</span>
                </div>
              </div>
            )}
            {totalMot !== null && (
              <div className="grid grid-cols-12 text-[11px]">
                <div className="col-span-4 pl-4 font-bold">Total motility (PR+NP)</div>
                <div className="col-span-4 font-bold">: {totalMot} %</div>
                <div className="col-span-4">
                  <span className="bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold">
                    Normal: PR &gt;= 32% or (PR+NP) &gt;= 40%
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {normMorph && (
          <div className="pt-2 space-y-1 text-[11px]">
            <div className="font-bold">
              <span className="underline mr-6">Normal Sperms (Morphology Index)</span>
              <span>{normMorph.val} %</span>
            </div>
            {teratoVal !== null && (
              <div>
                <div className="font-bold">
                  <span className="underline mr-6">Terato Sperms :</span>
                  <span>{teratoVal} %</span>
                </div>
                <div className="grid grid-cols-2 max-w-md pl-6 gap-x-8 gap-y-0.5 pt-1">
                  {getEntry('SEMEN_HEAD_DEFECTS', 'SEM_HEAD') && (
                    <div>Head Defects : {getEntry('SEMEN_HEAD_DEFECTS', 'SEM_HEAD')?.val}%</div>
                  )}
                  {getEntry('SEMEN_TAIL_DEFECTS', 'SEM_TAIL') && (
                    <div>Tail defects : {getEntry('SEMEN_TAIL_DEFECTS', 'SEM_TAIL')?.val}%</div>
                  )}
                  {getEntry('SEMEN_NECK_DEFECTS', 'SEM_MID') && (
                    <div>Mid piece defects : {getEntry('SEMEN_NECK_DEFECTS', 'SEM_MID')?.val}%</div>
                  )}
                  {getEntry('SEMEN_MICROS', 'SEM_MICRO') && (
                    <div>Micro spermia : {getEntry('SEMEN_MICROS', 'SEM_MICRO')?.val}%</div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // WHO-4 Detailed (2 pages) OR Compact (1 page without charts/diagrams)
  const mot30 = getEntry('SEM_MOT_30M');
  const mot1h = getEntry('SEM_MOT_1H', 'SEM_PR');
  const mot2h = getEntry('SEM_MOT_2H');
  const mot3h = getEntry('SEM_MOT_3H');
  const mot4h = getEntry('SEM_MOT_4H');

  const g1a = getEntry('SEM_1H_A');
  const g1b = getEntry('SEM_1H_B');
  const g1c = getEntry('SEM_1H_C');
  const g1d = getEntry('SEM_1H_D');
  const g1dead = getEntry('SEM_1H_DEAD');

  const g2a = getEntry('SEM_2H_A');
  const g2b = getEntry('SEM_2H_B');
  const g2c = getEntry('SEM_2H_C');
  const g2d = getEntry('SEM_2H_D');
  const g2dead = getEntry('SEM_2H_DEAD');

  const abnTotal = getEntry('SEM_ABN');
  const headTotal = getEntry('SEM_HEAD', 'SEMEN_HEAD_DEFECTS');
  const midTotal = getEntry('SEM_MID', 'SEMEN_NECK_DEFECTS');
  const tailTotal = getEntry('SEM_TAIL', 'SEMEN_TAIL_DEFECTS');
  const microTotal = getEntry('SEM_MICRO', 'SEMEN_MICROS');

  const hasSecondPageData = Boolean(
    g1a || g1b || g1c || g1d || g2a || g2b || g2c || g2d || abnTotal || headTotal || midTotal || tailTotal
  );

  const g1Conc =
    concNum !== null && mot1h?.numeric !== null && mot1h?.numeric !== undefined
      ? (concNum * mot1h.numeric) / 100
      : concNum;
  const g2Conc =
    concNum !== null && mot2h?.numeric !== null && mot2h?.numeric !== undefined
      ? (concNum * mot2h.numeric) / 100
      : concNum;

  return (
    <div className="space-y-3 pt-1" dir="ltr">
      <h3 className="text-center font-black underline text-lg sm:text-xl tracking-wide text-slate-900">
        SEMEN ANALYSIS
      </h3>

      <div className="grid grid-cols-12 text-[13.5px] font-bold underline text-slate-900">
        <div className="col-span-8" />
        <div className="col-span-4">Ref. value according to WHO</div>
      </div>

      {renderSectionGroup('Collection:', [
        renderRow('Method of Collection', getEntry('SEM_METHOD')),
        renderRow('Abstinence period', getEntry('SEM_ABST', 'SEMEN_ABSTINENCE')),
        renderRow('Time of collection', getEntry('SEM_TIME')),
      ])}

      {renderSectionGroup('Macroscopic Examination:', [
        renderRow('Volume', getEntry('SEM_VOL', 'SEMEN_VOL')),
        renderRow('Color', getEntry('SEM_COL', 'SEMEN_COLOR')),
        renderRow('Consistency', getEntry('SEM_CONS', 'SEMEN_CONSISTENCY')),
        renderRow('Liquefaction time', getEntry('SEM_LIQ', 'SEMEN_LIQUEF')),
        renderRow('Reaction', getEntry('SEM_PH', 'SEMEN_PH')),
        renderRow('Viscosity', getEntry('SEM_VISC', 'SEMEN_VISCOSITY')),
      ])}

      {renderSectionGroup('Microscopic Examination:', [
        renderRow('Concentration', concEntry),
        renderRow('Total spermatic count', getEntry('SEM_TOT', 'SEMEN_TOTAL_COUNT')),
        renderRow('Pus Cells', getEntry('SEM_PUS', 'SEMEN_PUS_CELLS')),
        renderRow('R.B.Cs', getEntry('SEM_RBC', 'SEMEN_RBC')),
        renderRow('Epithelial Cells', getEntry('SEM_EPI', 'SEMEN_EPITHELIAL')),
        renderRow('Sperm agglutination', getEntry('SEM_AGGLUT', 'SEMEN_AGGLUTINATION')),
        renderRow('Spermatogenic Cells', getEntry('SEM_SPMAT', 'SEMEN_SPERMATOGENIC')),
        renderRow('Fructose in semen', getEntry('SEM_FRUCT', 'SEMEN_FRUCTOSE')),
      ])}

      {(mot30 || mot1h || mot2h || mot3h || mot4h) && (
        <div className="space-y-1 pt-1">
          <div className="font-bold underline text-[14px] text-slate-900">Sperm Vitality:</div>
          <div className="space-y-0.5 text-[13px] print:text-[12px]">
            {[
              { lbl: 'After 30 min', ent: mot30 },
              { lbl: 'After 1 Hour', ent: mot1h },
              { lbl: 'After 2 Hour', ent: mot2h },
              { lbl: 'After 3 Hour', ent: mot3h },
              { lbl: 'After 4 Hour', ent: mot4h },
            ].map(
              (row) =>
                row.ent && (
                  <div key={row.lbl} className="grid grid-cols-12 items-center">
                    <div className="col-span-5 pl-6 flex justify-between pr-4">
                      <span className="font-bold">{row.lbl === 'After 30 min' ? 'Motility' : ''}</span>
                      <span>{row.lbl}</span>
                    </div>
                    <div className="col-span-3 flex items-center gap-2">
                      <span>:</span>
                      <span className={highlightClass(row.ent.flag !== 'normal', highlightStyle)}>
                        {row.ent.val} %
                      </span>
                    </div>
                    <div className="col-span-4 font-mono text-[10px] text-slate-700">
                      {formatMillionPerMl(concNum, row.ent.numeric)}
                    </div>
                  </div>
                )
            )}
          </div>
          <div className="inline-block bg-slate-200 px-2 py-0.5 text-[10px] font-bold italic text-slate-900">
            Normal: motile spermatic count in first hour &gt;= 60 %
          </div>

          {!isCompact && (
            <div className="pt-2 flex flex-wrap items-center justify-around gap-4">
              <MorphologySvgBox pct={mot1h?.val || '0'} variant="motility" />
              <MotilityCurveChart
                points={[
                  { label: '1st', value: mot1h?.numeric ?? 0 },
                  { label: '2nd', value: mot2h?.numeric ?? 0 },
                  { label: '3rd', value: mot3h?.numeric ?? 0 },
                  { label: '4th', value: mot4h?.numeric ?? 0 },
                ]}
              />
            </div>
          )}
        </div>
      )}

      {/* Page 2 Details (Images 9) */}
      {hasSecondPageData && (
        <div className={`${!isCompact ? 'break-before-page pt-4' : 'pt-2'} space-y-4`}>
          {(g1a || g1b || g1c || g1d) && (
            <div className="grid grid-cols-12 gap-3 items-start">
              <div className={isCompact ? 'col-span-12 space-y-0.5' : 'col-span-8 space-y-0.5'}>
                <div className="font-bold underline text-xs text-slate-900">First Hour Profile:</div>
                {[
                  { name: 'Grade A', desc: '(rapid linear progression)', ent: g1a },
                  { name: 'Grade B', desc: '(slow linear or non-linear)', ent: g1b },
                  { name: 'Grade C', desc: '(non-progressive mobility)', ent: g1c },
                  { name: 'Grade D', desc: '(immotile spermatozoa)', ent: g1d },
                ].map(
                  (r) =>
                    r.ent && (
                      <div key={r.name} className="grid grid-cols-12 text-[11px] pl-3">
                        <span className="col-span-3">{r.name}</span>
                        <span className="col-span-4 text-slate-600">{r.desc}</span>
                        <span className="col-span-2 font-bold">: {r.ent.val} %</span>
                        <span className="col-span-3 font-mono text-[10px]">
                          {formatMillionPerMl(g1Conc, r.ent.numeric)}
                        </span>
                      </div>
                    )
                )}
                {g1a?.numeric !== null && g1a?.numeric !== undefined && g1b?.numeric !== null && g1b?.numeric !== undefined && (
                  <div className="grid grid-cols-12 text-[11px] pl-3 font-bold">
                    <span className="col-span-3">Grade A+B</span>
                    <span className="col-span-4">(forward progression)</span>
                    <span className="col-span-5">: {g1a.numeric + g1b.numeric} %</span>
                  </div>
                )}
                <div className="inline-block bg-slate-200 px-2 py-0.5 text-[10px] italic font-bold">
                  Normal: Grade A &gt; 25% or Grade (A+B) &gt;= 50%
                </div>
                {g1dead && (
                  <div className="text-[11px] font-bold pt-0.5">
                    <span className="underline mr-3">Dead Forms In First Hour:</span>
                    <span className="border border-slate-300 px-2 py-0.5">{g1dead.val} %</span>
                  </div>
                )}
              </div>

              {!isCompact && (
                <div className="col-span-4 flex justify-end">
                  <MiniBarChart
                    legend
                    bars={[
                      { label: 'Grade A', value: g1a?.numeric ?? 0, color: '#16a34a' },
                      { label: 'Grade B', value: g1b?.numeric ?? 0, color: '#facc15' },
                      { label: 'Grade C', value: g1c?.numeric ?? 0, color: '#f59e0b' },
                      { label: 'Grade D', value: g1d?.numeric ?? 0, color: '#dc2626' },
                    ]}
                  />
                </div>
              )}
            </div>
          )}

          {(g2a || g2b || g2c || g2d) && (
            <div className="grid grid-cols-12 gap-3 items-start">
              <div className={isCompact ? 'col-span-12 space-y-0.5' : 'col-span-8 space-y-0.5'}>
                <div className="font-bold underline text-xs text-slate-900">Second Hour Profile:</div>
                {[
                  { name: 'Grade A', desc: '(rapid linear progression)', ent: g2a },
                  { name: 'Grade B', desc: '(slow linear or non-linear)', ent: g2b },
                  { name: 'Grade C', desc: '(non-progressive mobility)', ent: g2c },
                  { name: 'Grade D', desc: '(immotile spermatozoa)', ent: g2d },
                ].map(
                  (r) =>
                    r.ent && (
                      <div key={r.name} className="grid grid-cols-12 text-[11px] pl-3">
                        <span className="col-span-3">{r.name}</span>
                        <span className="col-span-4 text-slate-600">{r.desc}</span>
                        <span className="col-span-2 font-bold">: {r.ent.val} %</span>
                        <span className="col-span-3 font-mono text-[10px]">
                          {formatMillionPerMl(g2Conc, r.ent.numeric)}
                        </span>
                      </div>
                    )
                )}
                {g2a?.numeric !== null && g2a?.numeric !== undefined && g2b?.numeric !== null && g2b?.numeric !== undefined && (
                  <div className="grid grid-cols-12 text-[11px] pl-3 font-bold">
                    <span className="col-span-3">Grade A+B</span>
                    <span className="col-span-4">(forward progression)</span>
                    <span className="col-span-5">: {g2a.numeric + g2b.numeric} %</span>
                  </div>
                )}
                <div className="inline-block bg-slate-200 px-2 py-0.5 text-[10px] italic font-bold">
                  Normal: Grade (A+B) more than or equal 50%
                </div>
                {g2dead && (
                  <div className="text-[11px] font-bold pt-0.5">
                    <span className="underline mr-3">Dead Forms In Second Hour:</span>
                    <span className="border border-slate-300 px-2 py-0.5">{g2dead.val} %</span>
                  </div>
                )}
              </div>

              {!isCompact && (
                <div className="col-span-4 flex justify-end">
                  <MiniBarChart
                    legend
                    bars={[
                      { label: 'Grade A', value: g2a?.numeric ?? 0, color: '#16a34a' },
                      { label: 'Grade B', value: g2b?.numeric ?? 0, color: '#facc15' },
                      { label: 'Grade C', value: g2c?.numeric ?? 0, color: '#f59e0b' },
                      { label: 'Grade D', value: g2d?.numeric ?? 0, color: '#dc2626' },
                    ]}
                  />
                </div>
              )}
            </div>
          )}

          {(abnTotal || headTotal || midTotal || tailTotal || microTotal) && (
            <div className="space-y-2">
              <div className="grid grid-cols-12 gap-3 items-start">
                <div className={isCompact ? 'col-span-12 space-y-0.5' : 'col-span-8 space-y-0.5'}>
                  <div className="text-xs font-bold text-slate-900">
                    <span className="underline mr-3">Abnormal Forms:</span>
                    {abnTotal && (
                      <span className="border border-slate-300 px-2 py-0.5">{abnTotal.val} %</span>
                    )}
                  </div>
                  {[
                    { lbl: 'Head Defects', ent: headTotal },
                    { lbl: 'Mid piece defects', ent: midTotal },
                    { lbl: 'Tail defects', ent: tailTotal },
                    { lbl: 'Micro spermia', ent: microTotal },
                  ].map(
                    (d) =>
                      d.ent && (
                        <div key={d.lbl} className="grid grid-cols-12 text-[11px] pl-3">
                          <span className="col-span-5">{d.lbl}</span>
                          <span className="col-span-4 font-bold">: {d.ent.val} %</span>
                        </div>
                      )
                  )}
                </div>

                {!isCompact && (
                  <div className="col-span-4 flex justify-end">
                    <MiniBarChart
                      legend
                      bars={[
                        { label: 'Head', value: headTotal?.numeric ?? 0, color: '#b91c1c' },
                        { label: 'Mid', value: midTotal?.numeric ?? 0, color: '#dc2626' },
                        { label: 'Tail', value: tailTotal?.numeric ?? 0, color: '#db2777' },
                        { label: 'Micro', value: microTotal?.numeric ?? 0, color: '#fb923c' },
                      ]}
                    />
                  </div>
                )}
              </div>

              {!isCompact && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  {headTotal && (
                    <div className="flex items-start gap-2">
                      <MorphologySvgBox pct={headTotal.val} variant="head" />
                      <div className="text-[10px] space-y-0.5">
                        {[
                          { lbl: 'Tapered', ent: getEntry('SEM_HEAD_TAPERED') },
                          { lbl: 'Pyriform', ent: getEntry('SEM_HEAD_PYRIFORM') },
                          { lbl: 'Round', ent: getEntry('SEM_HEAD_ROUND') },
                          { lbl: 'Amorphous', ent: getEntry('SEM_HEAD_AMORPHOUS') },
                          { lbl: 'Vacuolated', ent: getEntry('SEM_HEAD_VACUOLATED') },
                        ].map(
                          (sub) =>
                            sub.ent && (
                              <div key={sub.lbl}>
                                {sub.ent.val} % <span className="text-slate-600">{sub.lbl}</span>
                              </div>
                            )
                        )}
                      </div>
                    </div>
                  )}

                  {midTotal && (
                    <div className="flex items-start gap-2">
                      <MorphologySvgBox pct={midTotal.val} variant="mid" />
                      <div className="text-[10px] space-y-0.5">
                        {[
                          { lbl: 'Bent neck', ent: getEntry('SEM_MID_BENTNECK') },
                          { lbl: 'Asymmetrical', ent: getEntry('SEM_MID_ASYM') },
                          { lbl: 'Thick insertion', ent: getEntry('SEM_MID_THICK') },
                        ].map(
                          (sub) =>
                            sub.ent && (
                              <div key={sub.lbl}>
                                {sub.ent.val} % <span className="text-slate-600">{sub.lbl}</span>
                              </div>
                            )
                        )}
                      </div>
                    </div>
                  )}

                  {tailTotal && (
                    <div className="flex items-start gap-2">
                      <MorphologySvgBox pct={tailTotal.val} variant="tail" />
                      <div className="text-[10px] space-y-0.5">
                        {[
                          { lbl: 'Short', ent: getEntry('SEM_TAIL_SHORT') },
                          { lbl: 'Bent', ent: getEntry('SEM_TAIL_BENT') },
                          { lbl: 'Coiled', ent: getEntry('SEM_TAIL_COILED') },
                        ].map(
                          (sub) =>
                            sub.ent && (
                              <div key={sub.lbl}>
                                {sub.ent.val} % <span className="text-slate-600">{sub.lbl}</span>
                              </div>
                            )
                        )}
                      </div>
                    </div>
                  )}

                  {microTotal && (
                    <div className="flex items-start gap-2">
                      <MorphologySvgBox pct={microTotal.val} variant="micro" />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
