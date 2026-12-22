export interface AutoCalcOptions {
  patientGender?: string | null;
  patientAgeYears?: number | null;
  ptControlDefault?: number;
  ptIsiDefault?: number;
}

export interface AutoCalcResult {
  updates: Record<string, string>;
  notes: Record<string, string>;
}

function num(val: string | undefined): number | null {
  if (val === undefined || val === null) return null;
  const trimmed = String(val).trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function fmt(value: number, decimals: number): string {
  const factor = Math.pow(10, decimals);
  const rounded = Math.round((value + Number.EPSILON) * factor) / factor;
  return decimals === 0 ? String(rounded) : rounded.toFixed(decimals);
}

/**
 * Computes derived laboratory parameters (RealLab style) whenever an input parameter changes.
 * Returns only target test codes whose values should be updated (excluding the edited source itself).
 */
export function computeAutoCalculations(
  editedCode: string,
  valuesByCode: Record<string, string>,
  availableCodes: Set<string>,
  options: AutoCalcOptions = {}
): AutoCalcResult {
  const code = editedCode.toUpperCase();
  const updates: Record<string, string> = {};
  const notes: Record<string, string> = {};

  const has = (c: string) => availableCodes.has(c);
  const getNum = (c: string): number | null => {
    if (updates[c] !== undefined) return num(updates[c]);
    return num(valuesByCode[c]);
  };

  // 1. LIPID PROFILE: VLDL, Friedewald LDL, Non-HDL, Coronary Risk I & II
  if (['CHOL', 'TRIG', 'HDL', 'LDL'].includes(code)) {
    const chol = getNum('CHOL');
    const trig = getNum('TRIG');
    const hdl = getNum('HDL');

    if (code === 'TRIG' && trig !== null && trig > 0 && has('VLDL')) {
      updates.VLDL = fmt(trig / 5, 1);
    }

    if (
      ['CHOL', 'TRIG', 'HDL'].includes(code) &&
      chol !== null &&
      chol > 0 &&
      hdl !== null &&
      hdl >= 0 &&
      trig !== null &&
      trig > 0 &&
      has('LDL')
    ) {
      if (trig < 400) {
        const ldl = Math.max(0, chol - hdl - trig / 5);
        updates.LDL = fmt(ldl, 1);
      } else {
        notes.LDL = 'Triglycerides ≥ 400: يُرجى إدخال LDL مباشرة';
      }
    }

    if (
      ['CHOL', 'HDL'].includes(code) &&
      chol !== null &&
      chol > 0 &&
      hdl !== null &&
      hdl >= 0 &&
      has('NON_HDL')
    ) {
      updates.NON_HDL = fmt(Math.max(0, chol - hdl), 1);
    }

    if (
      ['CHOL', 'HDL'].includes(code) &&
      chol !== null &&
      chol > 0 &&
      hdl !== null &&
      hdl > 0 &&
      has('LIPID_RISK_1')
    ) {
      updates.LIPID_RISK_1 = fmt(chol / hdl, 2);
    }

    const effectiveLdl = getNum('LDL');
    if (
      effectiveLdl !== null &&
      effectiveLdl >= 0 &&
      hdl !== null &&
      hdl > 0 &&
      has('LIPID_RISK_2')
    ) {
      updates.LIPID_RISK_2 = fmt(effectiveLdl / hdl, 2);
    }
  }

  // 2. KIDNEY PROFILE: eGFR (CKD-EPI 2021) from Creatinine + Urea <-> BUN
  if (code === 'CREAT' || code === 'RENAL_CREAT_SERUM') {
    const creat = getNum(code);
    const age = options.patientAgeYears;
    if (has('EGFR') && creat !== null && creat > 0) {
      if (age !== null && age !== undefined && age >= 18) {
        const isFemale = String(options.patientGender || '').toLowerCase() === 'female';
        const kappa = isFemale ? 0.7 : 0.9;
        const alpha = isFemale ? -0.241 : -0.302;
        const ratio = creat / kappa;
        const egfr =
          142 *
          Math.pow(Math.min(ratio, 1), alpha) *
          Math.pow(Math.max(ratio, 1), -1.2) *
          Math.pow(0.9938, age) *
          (isFemale ? 1.012 : 1.0);
        updates.EGFR = fmt(egfr, 0);
      } else if (age === null || age === undefined) {
        notes.EGFR = 'أدخل سن المريض لحساب eGFR تلقائياً';
      } else {
        notes.EGFR = 'CKD-EPI للبالغين (≥ 18 سنة)';
      }
    }
  }

  if (code === 'UREA') {
    const urea = getNum('UREA');
    if (urea !== null && urea >= 0 && has('BUN')) {
      updates.BUN = fmt(urea * 0.467, 1);
    }
  } else if (code === 'BUN') {
    const bun = getNum('BUN');
    if (bun !== null && bun >= 0 && has('UREA')) {
      updates.UREA = fmt(bun * 2.1428, 1);
    }
  }

  // 3. COAGULATION: PT Control (13s default) -> Ratio, Concentration %, INR
  if (code === 'PT_PATIENT' || code === 'PT_CONTROL') {
    const ptPatient = getNum('PT_PATIENT');
    const ptControl = getNum('PT_CONTROL') ?? options.ptControlDefault ?? 13;
    const isi = options.ptIsiDefault ?? 1.0;

    if (ptPatient !== null && ptPatient > 0 && ptControl > 0) {
      const ratio = ptPatient / ptControl;
      if (has('PT_RATIO')) {
        updates.PT_RATIO = fmt(ratio, 2);
      }
      if (has('INR')) {
        updates.INR = fmt(Math.pow(ratio, isi), 2);
      }
      if (has('PT_CONC')) {
        const conc = Math.min(100, (ptControl / ptPatient) * 100);
        updates.PT_CONC = fmt(conc, 1);
      }
    }
  }

  // 4. IRON PROFILE: Iron + UIBC -> TIBC + Transferrin Saturation %
  if (['IRON_SERUM', 'UIBC', 'TIBC'].includes(code)) {
    const iron = getNum('IRON_SERUM');
    const uibc = getNum('UIBC');

    if (
      ['IRON_SERUM', 'UIBC'].includes(code) &&
      iron !== null &&
      iron >= 0 &&
      uibc !== null &&
      uibc >= 0 &&
      has('TIBC')
    ) {
      updates.TIBC = fmt(iron + uibc, 1);
    }

    const effectiveTibc = getNum('TIBC');
    if (
      iron !== null &&
      iron >= 0 &&
      effectiveTibc !== null &&
      effectiveTibc > 0 &&
      has('TRANS_SAT')
    ) {
      updates.TRANS_SAT = fmt((iron / effectiveTibc) * 100, 1);
    }
  }

  // 5. LIVER FUNCTION: Indirect Bilirubin, Globulin, A/G Ratio, AST/ALT Ratio
  if (code === 'T_BIL' || code === 'D_BIL') {
    const tBil = getNum('T_BIL');
    const dBil = getNum('D_BIL');
    if (tBil !== null && dBil !== null && has('I_BIL')) {
      updates.I_BIL = fmt(Math.max(0, tBil - dBil), 2);
    }
  }

  if (code === 'T_PROT' || code === 'ALB') {
    const tProt = getNum('T_PROT');
    const alb = getNum('ALB');
    if (tProt !== null && alb !== null && has('GLOBULIN')) {
      const glob = Math.max(0, tProt - alb);
      updates.GLOBULIN = fmt(glob, 2);
      if (glob > 0 && has('A_G_RATIO')) {
        updates.A_G_RATIO = fmt(alb / glob, 2);
      }
    }
  } else if (code === 'GLOBULIN') {
    const alb = getNum('ALB');
    const glob = getNum('GLOBULIN');
    if (alb !== null && glob !== null && glob > 0 && has('A_G_RATIO')) {
      updates.A_G_RATIO = fmt(alb / glob, 2);
    }
  }

  if (code === 'AST' || code === 'ALT') {
    const ast = getNum('AST');
    const alt = getNum('ALT');
    if (ast !== null && ast >= 0 && alt !== null && alt > 0 && has('AST_ALT_RATIO')) {
      updates.AST_ALT_RATIO = fmt(ast / alt, 2);
    }
  }

  // 6. TUMORS: Free / Total PSA Ratio %
  if (code === 'PSA_FREE' || code === 'PSA_TOT') {
    const free = getNum('PSA_FREE');
    const tot = getNum('PSA_TOT');
    if (free !== null && free >= 0 && tot !== null && tot > 0 && has('PSA_RATIO')) {
      updates.PSA_RATIO = fmt((free / tot) * 100, 1);
    }
  }

  // 7. INSULIN RESISTANCE: HOMA-IR
  if (code === 'INSULIN_FASTING' || code === 'GLUCOSE_FAST_IR') {
    const ins = getNum('INSULIN_FASTING');
    const glu = getNum('GLUCOSE_FAST_IR');
    if (ins !== null && ins > 0 && glu !== null && glu > 0 && has('HOMA_IR')) {
      updates.HOMA_IR = fmt((ins * glu) / 405, 2);
    }
  }

  // 8. CBC: Hgb %, Mentzer Index & Differential Absolute Counts
  if (code === 'HGB') {
    const hgb = getNum('HGB');
    if (hgb !== null && hgb > 0 && has('HGB_PCT')) {
      updates.HGB_PCT = fmt((hgb / 16) * 100, 2);
    }
  }

  if (code === 'MCV' || code === 'RBC') {
    const mcv = getNum('MCV');
    const rbc = getNum('RBC');
    if (mcv !== null && mcv > 0 && rbc !== null && rbc > 0 && has('MENTZER_INDEX')) {
      updates.MENTZER_INDEX = fmt(mcv / rbc, 1);
    }
  }

  const diffPairs: Array<[string, string]> = [
    ['NEU_PCT', 'NEU_ABS'],
    ['LYM_PCT', 'LYM_ABS'],
    ['MON_PCT', 'MON_ABS'],
    ['EOS_PCT', 'EOS_ABS'],
    ['BAS_PCT', 'BAS_ABS'],
    ['BAND_PCT', 'BAND_ABS'],
    ['SEGM_PCT', 'SEGM_ABS'],
  ];
  if (code === 'WBC' || diffPairs.some(([pct]) => pct === code)) {
    const wbc = getNum('WBC');
    if (wbc !== null && wbc > 0) {
      for (const [pctCode, absCode] of diffPairs) {
        if ((code === 'WBC' || code === pctCode) && has(absCode)) {
          const pct = getNum(pctCode);
          if (pct !== null && pct >= 0) {
            updates[absCode] = fmt((wbc * pct) / 100, 2);
          }
        }
      }
    }
  }

  // 9. SEMEN / SEMEN5: Total Count, Immotile %, Abnormal %
  if (code === 'SEM_VOL' || code === 'SEM_CONC') {
    const vol = getNum('SEM_VOL');
    const conc = getNum('SEM_CONC');
    if (vol !== null && vol > 0 && conc !== null && conc >= 0 && has('SEM_TOT')) {
      updates.SEM_TOT = fmt(vol * conc, 1);
    }
  }
  if (code === 'SEM_PR' || code === 'SEM_NP') {
    const pr = getNum('SEM_PR');
    const np = getNum('SEM_NP');
    if (pr !== null && np !== null && pr >= 0 && np >= 0 && pr + np <= 100 && has('SEM_IM')) {
      updates.SEM_IM = fmt(100 - pr - np, 0);
    }
  }
  if (code === 'SEM_NORM') {
    const norm = getNum('SEM_NORM');
    if (norm !== null && norm >= 0 && norm <= 100 && has('SEM_ABN')) {
      updates.SEM_ABN = fmt(100 - norm, 0);
    }
  }

  if (code === 'SEMEN_VOL' || code === 'SEMEN_CONC') {
    const vol = getNum('SEMEN_VOL');
    const conc = getNum('SEMEN_CONC');
    if (vol !== null && vol > 0 && conc !== null && conc >= 0 && has('SEMEN_TOTAL_COUNT')) {
      updates.SEMEN_TOTAL_COUNT = fmt(vol * conc, 1);
    }
  }
  if (code === 'SEMEN_PR_MOT' || code === 'SEMEN_NP_MOT') {
    const pr = getNum('SEMEN_PR_MOT');
    const np = getNum('SEMEN_NP_MOT');
    if (pr !== null && np !== null && pr >= 0 && np >= 0 && pr + np <= 100 && has('SEMEN_IM_MOT')) {
      updates.SEMEN_IM_MOT = fmt(100 - pr - np, 0);
    }
  }

  return { updates, notes };
}

export interface AutoCalcMeta {
  code: string;
  label: string;
  group: string;
  formula?: string;
}

export const AUTO_CALCULATED_GROUPS: Array<{
  id: string;
  title: string;
  items: AutoCalcMeta[];
}> = [
  {
    id: 'lipids',
    title: 'الدهون (Lipid Profile)',
    items: [
      { code: 'VLDL', label: 'VLDL Cholesterol', group: 'lipids', formula: 'Trig / 5' },
      { code: 'LDL', label: 'LDL Cholesterol (Friedewald)', group: 'lipids', formula: 'Chol − HDL − Trig/5' },
      { code: 'NON_HDL', label: 'Non-HDL Cholesterol', group: 'lipids', formula: 'Chol − HDL' },
      { code: 'LIPID_RISK_1', label: 'Coronary Risk Factor I', group: 'lipids', formula: 'Chol / HDL' },
      { code: 'LIPID_RISK_2', label: 'Coronary Risk Factor II', group: 'lipids', formula: 'LDL / HDL' },
    ],
  },
  {
    id: 'liver',
    title: 'وظائف الكبد (Liver Function)',
    items: [
      { code: 'I_BIL', label: 'Indirect Bilirubin', group: 'liver', formula: 'Total − Direct Bilirubin' },
      { code: 'GLOBULIN', label: 'Globulin', group: 'liver', formula: 'Total Protein − Albumin' },
      { code: 'A_G_RATIO', label: 'A/G Ratio', group: 'liver', formula: 'Albumin / Globulin' },
      { code: 'AST_ALT_RATIO', label: 'AST / ALT Ratio', group: 'liver', formula: 'AST / ALT' },
    ],
  },
  {
    id: 'kidney',
    title: 'وظائف الكلى (Kidney Function)',
    items: [
      { code: 'BUN', label: 'BUN (Blood Urea Nitrogen)', group: 'kidney', formula: 'Urea × 0.467' },
      { code: 'EGFR', label: 'eGFR (CKD-EPI 2021)', group: 'kidney', formula: 'Creatinine, Age, Sex' },
    ],
  },
  {
    id: 'coag',
    title: 'السيولة والتجلط (Coagulation)',
    items: [
      { code: 'PT_RATIO', label: 'PT Ratio', group: 'coag', formula: 'PT / Control' },
      { code: 'INR', label: 'INR', group: 'coag', formula: 'Ratio^ISI' },
      { code: 'PT_CONC', label: 'PT Concentration %', group: 'coag', formula: 'Control / PT × 100' },
    ],
  },
  {
    id: 'iron',
    title: 'الحديد (Iron Profile)',
    items: [
      { code: 'TIBC', label: 'TIBC', group: 'iron', formula: 'Iron + UIBC' },
      { code: 'TRANS_SAT', label: 'Transferrin Saturation %', group: 'iron', formula: 'Iron / TIBC × 100' },
    ],
  },
  {
    id: 'other',
    title: 'الأورام ومقاومة الإنسولين (Other)',
    items: [
      { code: 'PSA_RATIO', label: 'Free / Total PSA Ratio %', group: 'other', formula: 'Free / Total × 100' },
      { code: 'HOMA_IR', label: 'HOMA-IR', group: 'other', formula: 'Insulin × Glucose / 405' },
    ],
  },
  {
    id: 'cbc',
    title: 'صورة الدم الكاملة (CBC)',
    items: [
      { code: 'HGB_PCT', label: 'Hgb %', group: 'cbc', formula: 'Hgb / 16 × 100' },
      { code: 'MENTZER_INDEX', label: 'Mentzer Index', group: 'cbc', formula: 'MCV / RBC' },
      { code: 'NEU_ABS', label: 'Neutrophils Absolute', group: 'cbc', formula: 'WBC × %' },
      { code: 'SEGM_ABS', label: 'Segmented Absolute', group: 'cbc', formula: 'WBC × %' },
      { code: 'BAND_ABS', label: 'Band Absolute', group: 'cbc', formula: 'WBC × %' },
      { code: 'LYM_ABS', label: 'Lymphocytes Absolute', group: 'cbc', formula: 'WBC × %' },
      { code: 'MON_ABS', label: 'Monocytes Absolute', group: 'cbc', formula: 'WBC × %' },
      { code: 'EOS_ABS', label: 'Eosinophils Absolute', group: 'cbc', formula: 'WBC × %' },
      { code: 'BAS_ABS', label: 'Basophils Absolute', group: 'cbc', formula: 'WBC × %' },
    ],
  },
  {
    id: 'semen',
    title: 'السائل المنوي (Semen Analysis)',
    items: [
      { code: 'SEM_TOT', label: 'Total Count (WHO-4)', group: 'semen', formula: 'Volume × Conc' },
      { code: 'SEM_IM', label: 'Immotile % (WHO-4)', group: 'semen', formula: '100 − PR − NP' },
      { code: 'SEM_ABN', label: 'Abnormal Forms % (WHO-4)', group: 'semen', formula: '100 − Normal' },
      { code: 'SEMEN_TOTAL_COUNT', label: 'Total Count (WHO-5)', group: 'semen', formula: 'Volume × Conc' },
      { code: 'SEMEN_IM_MOT', label: 'Immotile % (WHO-5)', group: 'semen', formula: '100 − PR − NP' },
    ],
  },
];

export const DEFAULT_HIDDEN_AUTO_CALC_CODES = ['LIPID_RISK_1', 'LIPID_RISK_2'] as const;

export const AUTO_CALCULATED_META_BY_CODE = new Map<string, AutoCalcMeta>(
  AUTO_CALCULATED_GROUPS.flatMap((g) => g.items.map((item) => [item.code, item]))
);

export const AUTO_CALCULATED_TARGET_CODES = new Set(
  AUTO_CALCULATED_GROUPS.flatMap((g) => g.items.map((item) => item.code))
);
