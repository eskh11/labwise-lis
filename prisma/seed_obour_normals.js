const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

/**
 * Exact Reference Ranges & Units from El-Obour Hospital PDF (3 pages)
 * Format uses clean "Normal: ..." for unified ranges and explicit sex/phase/child splits
 * only where the hospital reference sheet specifies distinct intervals.
 */
const OBOUR_PDF_RANGES = {
  // === Page 1: Biochemistry, Liver, Kidney, Lipids, Cardiac, Iron, Electrolytes ===
  FBG: {
    unit: 'mg/dL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 70, highValue: 110, displayText: 'Normal: 70 - 110 mg/dL' },
    ],
  },
  GLUCOSE_FAST_IR: {
    unit: 'mg/dL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 70, highValue: 110, displayText: 'Normal: 70 - 110 mg/dL' },
    ],
  },
  OGTT_FASTING: {
    unit: 'mg/dL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 70, highValue: 110, displayText: 'Normal: 70 - 110 mg/dL' },
    ],
  },
  PPBG: {
    unit: 'mg/dL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 80, highValue: 140, displayText: 'Normal: 80 - 140 mg/dL' },
    ],
  },
  ALT: {
    unit: 'U/L',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: 41, displayText: 'Normal: Up to 41 U/L' },
    ],
  },
  AST: {
    unit: 'U/L',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: 40, displayText: 'Normal: Up to 40 U/L' },
    ],
  },
  T_BIL: {
    unit: 'mg/dL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: 1.0, displayText: 'Normal: Up to 1.0 mg/dL' },
    ],
  },
  D_BIL: {
    unit: 'mg/dL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: 0.25, displayText: 'Normal: Up to 0.25 mg/dL' },
    ],
  },
  ALB: {
    unit: 'g/dL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 3.5, highValue: 5.5, displayText: 'Normal: 3.5 - 5.5 g/dL' },
    ],
  },
  ALP: {
    unit: 'U/L',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 35, highValue: 129, displayText: 'Normal: 35 - 129 U/L' },
    ],
  },
  CREAT: {
    unit: 'mg/dL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 0.6, highValue: 1.3, displayText: 'Normal: 0.6 - 1.3 mg/dL' },
    ],
  },
  UREA: {
    unit: 'mg/dL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 15, highValue: 45, displayText: 'Normal: 15 - 45 mg/dL' },
    ],
  },
  URIC: {
    unit: 'mg/dL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 3.5, highValue: 7.0, displayText: 'Normal: 3.5 - 7.0 mg/dL' },
    ],
  },
  CHOL: {
    unit: 'mg/dL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: 200, displayText: 'Normal: Up to 200 mg/dL' },
    ],
  },
  TRIG: {
    unit: 'mg/dL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: 150, displayText: 'Normal: Up to 150 mg/dL' },
    ],
  },
  HDL: {
    unit: 'mg/dL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 40, highValue: 60, displayText: 'Normal: 40 - 60 mg/dL' },
    ],
  },
  LDL: {
    unit: 'mg/dL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: 100, displayText: 'Normal: Up to 100 mg/dL' },
    ],
  },
  VLDL: {
    unit: 'mg/dL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: 30, displayText: 'Normal: Up to 30 mg/dL' },
    ],
  },
  LDH: {
    unit: 'U/L',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 135, highValue: 225, displayText: 'Normal: 135 - 225 U/L' },
    ],
  },
  IRON_SERUM: {
    unit: 'ug/dL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 33, highValue: 193, displayText: 'Normal: 33 - 193 ug/dL' },
    ],
  },
  TIBC: {
    unit: 'ug/dL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 250, highValue: 450, displayText: 'Normal: 250 - 450 ug/dL' },
    ],
  },
  CA_TOT: {
    unit: 'mg/dL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 8.6, highValue: 10.3, displayText: 'Normal: 8.6 - 10.3 mg/dL' },
    ],
  },
  PHOS: {
    unit: 'mg/dL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 2.5, highValue: 5.0, displayText: 'Normal: 2.5 - 5.0 mg/dL' },
    ],
  },

  // === Page 2: Thyroid, PTH, Ferritin, Vitamin D, Tumor Markers, Testosterone ===
  TSH: {
    unit: 'uIU/mL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 0.4, highValue: 3.5, displayText: 'Normal: 0.4 - 3.5 uIU/mL' },
    ],
  },
  TT3: {
    unit: 'ng/mL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 0.8, highValue: 1.6, displayText: 'Normal: 0.8 - 1.6 ng/mL' },
    ],
  },
  TT4: {
    unit: 'ug/dL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 4.0, highValue: 11.0, displayText: 'Normal: 4.0 - 11.0 ug/dL' },
    ],
  },
  FT3: {
    unit: 'pg/mL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 2.1, highValue: 3.8, displayText: 'Normal: 2.1 - 3.8 pg/mL' },
    ],
  },
  FT4: {
    unit: 'ng/dL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 0.8, highValue: 2.0, displayText: 'Normal: 0.8 - 2.0 ng/dL' },
    ],
  },
  PTH: {
    unit: 'pg/mL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 7.5, highValue: 76, displayText: 'Normal: 7.5 - 76 pg/mL' },
    ],
  },
  FERRITIN: {
    unit: 'ng/mL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 25, highValue: 280, displayText: 'Normal: 25 - 280 ng/mL' },
    ],
  },
  VIT_D: {
    unit: 'ng/mL',
    ranges: [
      {
        gender: 'both',
        ageMin: 0,
        ageMax: 120,
        ageUnit: 'years',
        lowValue: 30,
        highValue: 100,
        displayText:
          'Deficiency: < 20 ng/mL\nInsufficient: 20 - 29 ng/mL\nSufficient: 30 - 100 ng/mL\nToxic: > 100 ng/mL',
      },
    ],
  },
  AFP: {
    unit: 'ng/mL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: 10, displayText: 'Normal: Up to 10 ng/mL' },
    ],
  },
  CEA: {
    unit: 'ng/mL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: 10, displayText: 'Normal: Up to 10 ng/mL' },
    ],
  },
  CA_199: {
    unit: 'U/mL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: 37, displayText: 'Normal: Up to 37 U/mL' },
    ],
  },
  CA_125: {
    unit: 'U/mL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: 37, displayText: 'Normal: Up to 37 U/mL' },
    ],
  },
  CA_153: {
    unit: 'U/mL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: 23, displayText: 'Normal: Up to 23 U/mL' },
    ],
  },
  PSA_TOT: {
    unit: 'ng/mL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: 4.5, displayText: 'Normal: Up to 4.5 ng/mL' },
    ],
  },
  PSA_FREE: {
    unit: 'ng/mL',
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: 0.25, displayText: 'Normal: Up to 0.25 ng/mL' },
    ],
  },
  TESTO: {
    unit: 'ng/dL',
    ranges: [
      { gender: 'male', ageMin: 15, ageMax: 120, ageUnit: 'years', lowValue: 300, highValue: 1000, displayText: 'Adult Male: 300 - 1000 ng/dL' },
      { gender: 'female', ageMin: 15, ageMax: 120, ageUnit: 'years', lowValue: 15, highValue: 70, displayText: 'Adult Female: 15 - 70 ng/dL' },
      { gender: 'male', ageMin: 0, ageMax: 14.99, ageUnit: 'years', lowValue: null, highValue: 30, displayText: 'Male (Child): < 30 ng/dL' },
      { gender: 'female', ageMin: 0, ageMax: 14.99, ageUnit: 'years', lowValue: null, highValue: 20, displayText: 'Female (Child): < 20 ng/dL' },
    ],
  },

  // === Page 3: Fertility Hormones ===
  FSH: {
    unit: 'mIU/mL',
    ranges: [
      { gender: 'male', ageMin: 15, ageMax: 120, ageUnit: 'years', lowValue: 1.5, highValue: 12.4, displayText: 'Adult Male: 1.5 - 12.4 mIU/mL' },
      {
        gender: 'female',
        ageMin: 15,
        ageMax: 120,
        ageUnit: 'years',
        lowValue: null,
        highValue: null,
        displayText:
          'Female:\nFollicular phase: 3 - 12 mIU/mL\nOvulation: 8 - 22 mIU/mL\nLuteal Phase: 2 - 8 mIU/mL\nPost menopause: 25 - 135 mIU/mL',
      },
      { gender: 'both', ageMin: 0, ageMax: 14.99, ageUnit: 'years', lowValue: null, highValue: 4, displayText: 'Children: < 4 mIU/mL' },
    ],
  },
  LH: {
    unit: 'mIU/mL',
    ranges: [
      { gender: 'male', ageMin: 15, ageMax: 120, ageUnit: 'years', lowValue: 1.7, highValue: 8.6, displayText: 'Adult Male: 1.7 - 8.6 mIU/mL' },
      {
        gender: 'female',
        ageMin: 15,
        ageMax: 120,
        ageUnit: 'years',
        lowValue: null,
        highValue: null,
        displayText:
          'Female:\nFollicular Phase: 2 - 12 mIU/mL\nOvulation Peak: 14 - 96 mIU/mL\nLuteal Phase: 1 - 11 mIU/mL\nPost menopause: 7 - 58 mIU/mL',
      },
      { gender: 'both', ageMin: 0, ageMax: 14.99, ageUnit: 'years', lowValue: null, highValue: 4, displayText: 'Children: < 4 mIU/mL' },
    ],
  },
  PRL: {
    unit: 'ng/mL',
    ranges: [
      { gender: 'male', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 2, highValue: 18, displayText: 'Adult Male: 2 - 18 ng/mL' },
      {
        gender: 'female',
        ageMin: 0,
        ageMax: 120,
        ageUnit: 'years',
        lowValue: null,
        highValue: null,
        displayText:
          'Adult Female:\nNon-pregnant: 2 - 29 ng/mL\nPregnancy: 10 - 209 ng/mL\nPost menopause: 2 - 20 ng/mL',
      },
    ],
  },
  E2: {
    unit: 'pg/mL',
    ranges: [
      { gender: 'male', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 10, highValue: 40, displayText: 'Adult Male: 10 - 40 pg/mL' },
      {
        gender: 'female',
        ageMin: 0,
        ageMax: 120,
        ageUnit: 'years',
        lowValue: null,
        highValue: null,
        displayText:
          'Female:\nFollicular Phase: 20 - 150 pg/mL\nOvulation: 150 - 750 pg/mL\nLuteal Phase: 30 - 350 pg/mL\nPost menopause: < 20 pg/mL\nPregnancy: 200 - 25000 pg/mL',
      },
    ],
  },
};

// Tests that legitimately retain sex-specific normal ranges & labels
const GENUINELY_SEX_SPECIFIC_CODES = new Set([
  'TESTO',
  'FSH',
  'LH',
  'PRL',
  'E2',
  'GGT',
  'CALCITONIN',
  'DHT',
  'TRANS_SAT',
  'TESTO_FREE',
  'BETA_HCG',
  'DHEA',
  'SHBG',
  'ESTRIOL_E3',
  'ESTRONE_E1',
  'HE4',
  'LBC_PAP',
  'PROST_DISCHARGE',
  'CREAT_URINE_24H',
  'HGB',
  'RBC',
  'HCT',
  'MCV',
  'MCH',
  'MCHC',
]);

const SKIP_NORMAL_PREFIX_CATEGORIES = new Set([
  'URINE',
  'STOOL',
  'SEMEN',
  'SEMEN5',
  'CULTURE',
  'MICROSCOPY',
  'CBC',
  'BONEMAR',
  'CSF',
  'FLUID',
]);

function stripSexPrefix(text) {
  return String(text || '')
    .trim()
    .replace(/^(Adult\s+)?(Males?|Men|Females?|Women)\s*:?\s*/i, '')
    .replace(/^:\s*/, '')
    .trim();
}

function formatAsNormalDisplay(rawText) {
  let s = String(rawText || '')
    .trim()
    .replace(/\bUp\s+To\b/g, 'Up to')
    .replace(/\bLess\s+Than\s*:\s*/gi, 'Less than ');
  if (!s) return s;

  // Normalize "Normal : ..." or "Normal ..." -> "Normal: ..."
  if (/^Normal\s*:/i.test(s)) {
    return s.replace(/^Normal\s*:\s*/i, 'Normal: ');
  }
  if (/^Normal\s+(?!(?:[0-9.]|\bUp|\bLess|<|>))/i.test(s)) {
    // e.g. "Normal 1-7 days: ..." keep bracketed age label clean
    return s;
  }
  if (/^Normal\s+/i.test(s)) {
    return s.replace(/^Normal\s+/i, 'Normal: ');
  }

  // Strip stray Male/Female prefixes on unified ranges
  s = stripSexPrefix(s);
  if (!s) return s;

  // If multi-line or structured phase text, avoid double-prefixing
  if (
    s.includes('\n') ||
    /\|/.test(s) ||
    /^(Adult|Child|Children|Newborn|Follicular|Ovulation|Luteal|Post|Pregnan|Deficiency|Insufficient|Sufficient|Toxic|Summer|Winter|Borderline|Equivocal|Positive:|Negative:|Non[- ]?toxic|Asthmatic|Neonatal|\d+\s*(?:d|day|days|y|yr|yrs|w|wk))/i.test(
      s
    )
  ) {
    return s;
  }

  return `Normal: ${s}`;
}

async function main() {
  console.log('=== Syncing El-Obour Hospital PDF Reference Ranges & Unified Normal Labels ===');

  let pdfUpdated = 0;
  for (const [code, spec] of Object.entries(OBOUR_PDF_RANGES)) {
    const test = await prisma.testDefinition.findUnique({ where: { code } });
    if (!test) {
      console.warn(`! Test code not found: ${code}`);
      continue;
    }

    await prisma.$transaction(async (tx) => {
      if (spec.unit !== undefined && test.unit !== spec.unit) {
        await tx.testDefinition.update({
          where: { id: test.id },
          data: { unit: spec.unit },
        });
      }
      await tx.referenceRange.deleteMany({ where: { testDefinitionId: test.id } });
      await tx.referenceRange.createMany({
        data: spec.ranges.map((r) => ({
          testDefinitionId: test.id,
          gender: r.gender,
          ageMin: r.ageMin,
          ageMax: r.ageMax,
          ageUnit: r.ageUnit || 'years',
          lowValue: r.lowValue ?? null,
          highValue: r.highValue ?? null,
          criticalLow: r.criticalLow ?? null,
          criticalHigh: r.criticalHigh ?? null,
          displayText: r.displayText,
        })),
      });
    });
    pdfUpdated++;
  }
  console.log(`✓ Updated ${pdfUpdated} exact El-Obour Hospital PDF tests.`);

  // Fix known typo in TRANS_SAT female range ("Male: 20 – 35 %" -> "Female: 20 - 35 %")
  const transSat = await prisma.testDefinition.findUnique({
    where: { code: 'TRANS_SAT' },
    include: { referenceRanges: true },
  });
  if (transSat) {
    for (const r of transSat.referenceRanges) {
      if (r.gender === 'female' && /Male:/i.test(r.displayText || '')) {
        await prisma.referenceRange.update({
          where: { id: r.id },
          data: { displayText: 'Female: 20 - 35 %' },
        });
      }
    }
  }

  // Unify redundant male/female identical rows & normalize "Normal: ..." across remaining chemistry/serology tests
  const pdfCodeSet = new Set(Object.keys(OBOUR_PDF_RANGES));
  const otherTests = await prisma.testDefinition.findMany({
    where: { code: { notIn: Array.from(pdfCodeSet) } },
    include: { referenceRanges: true, category: true },
  });

  let unifiedCount = 0;
  let cleanedLabelCount = 0;

  for (const t of otherTests) {
    if (GENUINELY_SEX_SPECIFIC_CODES.has(t.code)) continue;
    const catCode = String(t.category?.code || '').toUpperCase();
    const ranges = t.referenceRanges || [];
    if (ranges.length === 0) continue;

    // Group by age bracket to collapse identical male+female duplicate rows into gender:'both'
    const groups = new Map();
    for (const r of ranges) {
      const key = `${r.ageMin ?? 0}|${r.ageMax ?? 120}|${r.ageUnit || 'years'}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(r);
    }

    let canRebuild = false;
    const rebuiltRows = [];

    for (const bracketRows of groups.values()) {
      const males = bracketRows.filter((r) => r.gender === 'male');
      const females = bracketRows.filter((r) => r.gender === 'female');
      const boths = bracketRows.filter((r) => r.gender !== 'male' && r.gender !== 'female');

      if (males.length === 1 && females.length === 1 && boths.length === 0) {
        const m = males[0];
        const f = females[0];
        const mText = stripSexPrefix(m.displayText);
        const fText = stripSexPrefix(f.displayText);
        if (m.lowValue === f.lowValue && m.highValue === f.highValue && mText === fText) {
          canRebuild = true;
          const nextDt = SKIP_NORMAL_PREFIX_CATEGORIES.has(catCode)
            ? mText
            : formatAsNormalDisplay(mText);
          rebuiltRows.push({
            testDefinitionId: t.id,
            gender: 'both',
            ageMin: m.ageMin ?? 0,
            ageMax: m.ageMax ?? 120,
            ageUnit: m.ageUnit || 'years',
            lowValue: m.lowValue ?? null,
            highValue: m.highValue ?? null,
            criticalLow: m.criticalLow ?? null,
            criticalHigh: m.criticalHigh ?? null,
            displayText: nextDt,
          });
          continue;
        }
      }

      for (const r of bracketRows) {
        let nextDt = r.displayText || '';
        let nextGender = r.gender;
        if (!SKIP_NORMAL_PREFIX_CATEGORIES.has(catCode)) {
          const stripped = stripSexPrefix(nextDt);
          // Only re-format if it's general range or started with Male/Female erroneously on a shared bracket
          if (/^(Males?|Men|Females?|Women)\b/i.test(nextDt.trim()) && r.gender !== 'male' && r.gender !== 'female') {
            nextDt = formatAsNormalDisplay(stripped);
          } else if (r.gender === 'both') {
            nextDt = formatAsNormalDisplay(nextDt);
          } else if (males.length === 0 && females.length === 1 && boths.length === 0 && /^Female/i.test(nextDt)) {
            // Single non-sex-specific row mislabeled female
          } else if (females.length === 0 && males.length === 1 && boths.length === 0 && /^(Male|Men)\b/i.test(nextDt)) {
            // e.g. Men only dummy row from RealLab export
          }
        }
        if (nextDt !== (r.displayText || '') || nextGender !== r.gender) {
          canRebuild = true;
        }
        rebuiltRows.push({
          testDefinitionId: t.id,
          gender: nextGender,
          ageMin: r.ageMin ?? 0,
          ageMax: r.ageMax ?? 120,
          ageUnit: r.ageUnit || 'years',
          lowValue: r.lowValue ?? null,
          highValue: r.highValue ?? null,
          criticalLow: r.criticalLow ?? null,
          criticalHigh: r.criticalHigh ?? null,
          displayText: nextDt,
        });
      }
    }

    if (canRebuild && rebuiltRows.length > 0) {
      await prisma.$transaction(async (tx) => {
        await tx.referenceRange.deleteMany({ where: { testDefinitionId: t.id } });
        await tx.referenceRange.createMany({ data: rebuiltRows });
      });
      if (rebuiltRows.length < ranges.length) unifiedCount++;
      else cleanedLabelCount++;
    }
  }

  console.log(
    `✓ Unified ${unifiedCount} redundant Male/Female tests into "both" with "Normal: ...", normalized ${cleanedLabelCount} additional tests.`
  );
}

main()
  .catch((err) => {
    console.error('❌ Error syncing Obour normals:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
