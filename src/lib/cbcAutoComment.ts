import { selectMatchingReferenceRange } from '@/lib/referenceRangeHelper';

function toNum(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const n = Number.parseFloat(String(v).replace(/,/g, '').trim());
  return Number.isFinite(n) ? n : null;
}

/**
 * Generates an automated clinical morphology/count comment matching RealLab's
 * HEMATOLOGY REPORT auto-comment engine (`cbctable` rules in real lab system.exe).
 */
export function computeRealLabCbcComment(
  cbcTests: any[],
  testResults: any[],
  gender?: string | null,
  ageYears?: number | null,
  options?: { byMchc?: boolean; ageValue?: number | null; ageUnit?: string | null }
): string | null {
  const byCode = new Map<string, { val: number | null; low: number | null; high: number | null }>();

  for (const t of cbcTests || []) {
    const code = String(t.code || '').toUpperCase();
    const res = (testResults || []).find((r: any) => r.testDefinitionId === t.id);
    const val = toNum(res?.resultValue);
    const range = selectMatchingReferenceRange(
      t.referenceRanges,
      gender,
      ageYears,
      options?.ageValue,
      options?.ageUnit
    );
    byCode.set(code, {
      val,
      low: range?.lowValue ?? null,
      high: range?.highValue ?? null,
    });
  }

  const parts: string[] = [];

  // 1. RBCs & Hemoglobin
  const hgb = byCode.get('HGB');
  const rbc = byCode.get('RBC');
  const mcv = byCode.get('MCV');
  const mch = byCode.get('MCH');
  const mchc = byCode.get('MCHC');
  const rdw = byCode.get('RDW_CV');
  const judgeByMchc = options?.byMchc !== false;

  if (hgb?.val !== null && hgb?.val !== undefined) {
    const hgbLow = hgb.low ?? (String(gender).toLowerCase() === 'female' ? 11.5 : 13.0);
    const hgbHigh = hgb.high ?? 17.5;
    const rbcHigh = rbc?.high ?? 5.9;

    if (hgb.val < hgbLow) {
      const severity =
        hgb.val >= 10
          ? 'mild'
          : hgb.val >= 8
          ? 'moderate'
          : hgb.val >= 6.5
          ? 'severe'
          : 'extreme';
      const mcvLow = mcv?.low ?? 80;
      const mcvHigh = mcv?.high ?? 100;
      const mcvType =
        mcv?.val !== null && mcv?.val !== undefined
          ? mcv.val < mcvLow
            ? 'Microcytic'
            : mcv.val > mcvHigh
            ? 'Macrocytic'
            : 'Normocytic'
          : 'Normocytic';

      const mchcLow = mchc?.low ?? 32;
      const mchcHigh = mchc?.high ?? 37;
      const mchLow = mch?.low ?? 27;
      const chromia = judgeByMchc
        ? mchc?.val !== null && mchc?.val !== undefined
          ? mchc.val < mchcLow
            ? 'Hypochromic'
            : mchc.val > mchcHigh
            ? 'Normochromic'
            : 'Normochromic'
          : 'Normochromic'
        : mch?.val !== null && mch?.val !== undefined
        ? mch.val < mchLow
          ? 'Hypochromic'
          : 'Normochromic'
        : mchc?.val !== null && mchc?.val !== undefined && mchc.val < mchcLow
        ? 'Hypochromic'
        : 'Normochromic';

      const aniso =
        rdw?.val !== null && rdw?.val !== undefined && rdw.val > (rdw.high ?? 14.5)
          ? ' with anisopoikilocytosis'
          : '';
      parts.push(`RBCs show ${severity} ${mcvType} ${chromia} Anemia${aniso}`);
    } else if (
      hgb.val > hgbHigh ||
      (rbc?.val !== null && rbc?.val !== undefined && rbc.val > rbcHigh)
    ) {
      parts.push('RBCs show Polycythaemia');
    } else {
      parts.push('RBCs show normal size and shape');
    }
  }

  // 2. WBCs & Differential
  const wbc = byCode.get('WBC');
  const wbcSub: string[] = [];
  if (wbc?.val !== null && wbc?.val !== undefined) {
    const wbcLow = wbc.low ?? 4.0;
    const wbcHigh = wbc.high ?? 11.0;
    if (wbc.val < wbcLow) {
      const sev = wbc.val < 2 ? 'Marked' : wbc.val < 3 ? 'Moderate' : 'Mild';
      wbcSub.push(`${sev} Leucopenia`);
    } else if (wbc.val > wbcHigh) {
      const sev = wbc.val > 30 ? 'Extreme' : wbc.val > 20 ? 'Marked' : wbc.val > 14 ? 'Moderate' : 'Mild';
      wbcSub.push(`${sev} Leucocytosis`);
    }
  }

  const diffChecks: Array<[string, string, string, string, number, number, number, number]> = [
    ['NEU_PCT', 'NEU_ABS', 'Neutropenia', 'Neutrophilia', 35, 80, 1.8, 7.7],
    ['LYM_PCT', 'LYM_ABS', 'Lymphopenia', 'Lymphocytosis', 18, 44, 0.8, 4.8],
    ['MON_PCT', 'MON_ABS', 'Monopenia', 'Monocytosis', 0, 10, 0.2, 0.9],
    ['EOS_PCT', 'EOS_ABS', 'Eosinopenia', 'Eosinophilia', 0, 6, 0, 0.8],
    ['BAS_PCT', 'BAS_ABS', 'Basopenia', 'Basophilia', 0, 2, 0, 0.2],
  ];

  const band = byCode.get('BAND_PCT');
  const bandHigh = band?.high ?? 6;
  const shiftToLeft = band?.val !== null && band?.val !== undefined && band.val > bandHigh;

  for (const [pctCode, absCode, lowTerm, highTerm, defLowPct, defHighPct, defLowAbs, defHighAbs] of diffChecks) {
    const pct = byCode.get(pctCode);
    const absEntry = byCode.get(absCode);
    const computedAbs =
      absEntry?.val !== null && absEntry?.val !== undefined
        ? absEntry.val
        : wbc?.val !== null && wbc?.val !== undefined && pct?.val !== null && pct?.val !== undefined
        ? (wbc.val * pct.val) / 100
        : null;

    if (pct?.val !== null && pct?.val !== undefined) {
      const pLow = pct.low ?? defLowPct;
      const pHigh = pct.high ?? defHighPct;
      if (pct.val < pLow && pLow > 0) wbcSub.push(`Relative ${lowTerm}`);
      else if (pct.val > pHigh) wbcSub.push(`Relative ${highTerm}`);
    }
    if (computedAbs !== null) {
      const aLow = absEntry?.low ?? defLowAbs;
      const aHigh = absEntry?.high ?? defHighAbs;
      if (computedAbs < aLow && aLow > 0) wbcSub.push(`Absolute ${lowTerm}`);
      else if (computedAbs > aHigh) wbcSub.push(`Absolute ${highTerm}`);
    }

    if (pctCode === 'NEU_PCT' && shiftToLeft) {
      wbcSub.push('PMN show shift to left');
    }
  }

  if (wbcSub.length > 0) {
    parts.push(`WBCs show ${wbcSub.join(', ')}`);
  } else if (wbc?.val !== null && wbc?.val !== undefined) {
    parts.push('WBCs are normal in total and differential counts');
  }

  // 3. Platelets
  const plt = byCode.get('PLT');
  if (plt?.val !== null && plt?.val !== undefined) {
    const pltLow = plt.low ?? 150;
    const pltHigh = plt.high ?? 450;
    if (plt.val < pltLow) {
      const sev = plt.val < 20 ? 'Extreme' : plt.val < 50 ? 'Severe' : plt.val < 100 ? 'Moderate' : 'Mild';
      parts.push(`PLTs show ${sev} Thrombocytopenia`);
    } else if (plt.val > pltHigh) {
      const sev = plt.val > 1000 ? 'Extreme' : plt.val > 700 ? 'Marked' : 'Mild';
      parts.push(`PLTs show ${sev} Thrombocytosis`);
    } else {
      parts.push('PLTs are adequate in number and well aggregated');
    }
  }

  if (parts.length === 0) return null;
  if (parts.every((p) => p.includes('normal') || p.includes('adequate'))) {
    return `${parts.join(', ')} (No significant abnormality).`;
  }
  return parts.join(', ');
}
