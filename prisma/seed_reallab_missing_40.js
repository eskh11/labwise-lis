const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const QUAL_NEG_POS = JSON.stringify([
  'Negative',
  'Positive',
  'Weak Positive',
  'Strong Positive',
  'Borderline',
]);

const QUAL_NEG_POS_EQUIV = JSON.stringify([
  'Negative',
  'Positive',
  'Equivocal',
  'Grey Zone',
]);

const QUAL_REACTIVE = JSON.stringify([
  'Non-reactive',
  'Reactive',
  'Negative',
  'Positive',
  'Indeterminate',
]);

const QUAL_NORMAL_ABNORMAL = JSON.stringify([
  'Normal',
  'Reduced / Abnormal',
  'Impaired',
]);

const NEW_CATEGORIES = [
  {
    code: 'FLOWCYTO',
    name: 'Flow Cytometry & CD Markers',
    nameAr: 'علامات الخلايا (CD Markers)',
    department: 'hematology',
    reportTitle: 'FLOW CYTOMETRY / IMMUNOPHENOTYPING REPORT',
    sortOrder: 61,
  },
  {
    code: 'SPECIAL_CHEM',
    name: 'Special Chemistry & Proteins',
    nameAr: 'كيمياء وبروتينات خاصة',
    department: 'special',
    reportTitle: 'SPECIAL CHEMISTRY REPORT',
    sortOrder: 62,
  },
];

// 10 urine tests previously tagged with sampleType: 'blood' in dev.db
const URINE_SAMPLE_TYPE_FIX_CODES = [
  'RENAL_MICROALBUMIN',
  'RENAL_ACR',
  'MICROALB',
  'RENAL_24H_PROTEIN',
  'PR_CR_RATIO',
  'BENCE_JONES',
  'CREAT_URINE_24H',
  'CA_CR_RATIO',
  'UA_CR_RATIO',
  'RENAL_URINE_VOL',
];

// 40 verified missing RealLab tests (from bin/Patients.mdb -> testtable & normalrange)
const MISSING_TESTS = [
  // ── Kidney / Urine / Pancreas / Diabetes (5) ──
  {
    categoryCode: 'KIDNEY',
    code: 'ALB_URINE',
    name: 'Albumin (Urine)',
    nameAr: 'زلال البول (Albumin in Urine)',
    unit: 'mg/24h',
    resultType: 'numeric',
    sampleType: 'urine',
    price: 75,
    sortOrder: 20,
    ranges: [
      {
        gender: 'both',
        ageMin: 0,
        ageMax: 120,
        ageUnit: 'years',
        lowValue: null,
        highValue: null,
        normalText: null,
        displayText: '24h Urine: < 30 mg/24h | Random: < 20 mg/L',
      },
    ],
  },
  {
    categoryCode: 'PANCREAS',
    code: 'CPEPTIDE_URINE',
    name: 'C-Peptide (Urine 24h)',
    nameAr: 'سي ببتيد في البول (24 ساعة)',
    unit: 'ug/day',
    resultType: 'numeric',
    sampleType: 'urine',
    price: 110,
    sortOrder: 25,
    ranges: [
      {
        gender: 'male',
        ageMin: 0,
        ageMax: 120,
        ageUnit: 'years',
        lowValue: 2.5,
        highValue: 249,
        normalText: null,
        displayText: '2.5 - 249.0 ug/day',
      },
      {
        gender: 'female',
        ageMin: 0,
        ageMax: 120,
        ageUnit: 'years',
        lowValue: 2.5,
        highValue: 249,
        normalText: null,
        displayText: '2.5 - 249.0 ug/day',
      },
    ],
  },
  {
    categoryCode: 'SUGARCURVE',
    code: 'OGTT_1_5HR',
    name: 'Blood Glucose after 1.5 Hours',
    nameAr: 'سكر الدم بعد ساعة ونصف (OGTT)',
    unit: 'mg/dL',
    resultType: 'numeric',
    sampleType: 'blood',
    price: 25,
    sortOrder: 3,
    ranges: [
      {
        gender: 'both',
        ageMin: 0,
        ageMax: 120,
        ageUnit: 'years',
        lowValue: 70,
        highValue: 180,
        normalText: null,
        displayText: 'Normal: < 180 mg/dL',
      },
    ],
  },
  {
    categoryCode: 'SUGARCURVE',
    code: 'OGTT_2_5HR',
    name: 'Blood Glucose after 2.5 Hours',
    nameAr: 'سكر الدم بعد ساعتين ونصف (OGTT)',
    unit: 'mg/dL',
    resultType: 'numeric',
    sampleType: 'blood',
    price: 25,
    sortOrder: 5,
    ranges: [
      {
        gender: 'both',
        ageMin: 0,
        ageMax: 120,
        ageUnit: 'years',
        lowValue: 70,
        highValue: 140,
        normalText: null,
        displayText: 'Normal: < 140 mg/dL',
      },
    ],
  },
  {
    categoryCode: 'GLUCOSE',
    code: 'EAG',
    name: 'eAG (Estimated Average Glucose)',
    nameAr: 'متوسط السكر التقديري (eAG)',
    unit: 'mg/dL',
    resultType: 'numeric',
    sampleType: 'blood',
    price: 0,
    sortOrder: 6,
    ranges: [
      {
        gender: 'both',
        ageMin: 0,
        ageMax: 120,
        ageUnit: 'years',
        lowValue: 70,
        highValue: 117,
        normalText: null,
        displayText: 'Normal: < 117 mg/dL (HbA1c < 5.7%)',
      },
    ],
  },

  // ── Hepatitis Markers (5) ──
  {
    categoryCode: 'HEPATITIS',
    code: 'HCV_IGM',
    name: 'HCV IgM Antibody',
    nameAr: 'الأجسام المضادة لفيروس سي (HCV IgM)',
    unit: '',
    resultType: 'select',
    selectOptions: QUAL_NEG_POS,
    sampleType: 'serum',
    price: 100,
    sortOrder: 30,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: null, normalText: 'Negative', displayText: 'Negative' },
    ],
  },
  {
    categoryCode: 'HEPATITIS',
    code: 'HDV_AB_TOTAL',
    name: 'HDV Antibody (Total)',
    nameAr: 'الأجسام المضادة لفيروس د الكلي (HDV Total)',
    unit: '',
    resultType: 'select',
    selectOptions: QUAL_NEG_POS,
    sampleType: 'serum',
    price: 65,
    sortOrder: 31,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: null, normalText: 'Negative', displayText: 'Negative' },
    ],
  },
  {
    categoryCode: 'HEPATITIS',
    code: 'HDV_IGM',
    name: 'HDV IgM Antibody',
    nameAr: 'الأجسام المضادة لفيروس د (HDV IgM)',
    unit: '',
    resultType: 'select',
    selectOptions: QUAL_NEG_POS,
    sampleType: 'serum',
    price: 65,
    sortOrder: 32,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: null, normalText: 'Negative', displayText: 'Negative' },
    ],
  },
  {
    categoryCode: 'HEPATITIS',
    code: 'HDV_IGG',
    name: 'HDV IgG Antibody',
    nameAr: 'الأجسام المضادة لفيروس د (HDV IgG)',
    unit: '',
    resultType: 'select',
    selectOptions: QUAL_NEG_POS,
    sampleType: 'serum',
    price: 65,
    sortOrder: 33,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: null, normalText: 'Negative', displayText: 'Negative' },
    ],
  },
  {
    categoryCode: 'HEPATITIS',
    code: 'HEV_IGG',
    name: 'HEV Antibody IgG',
    nameAr: 'الأجسام المضادة لفيروس هـ (HEV IgG)',
    unit: '',
    resultType: 'select',
    selectOptions: QUAL_NEG_POS,
    sampleType: 'serum',
    price: 110,
    sortOrder: 34,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: null, normalText: 'Negative', displayText: 'Negative' },
    ],
  },

  // ── Autoimmune & Immunoglobulins (7) ──
  {
    categoryCode: 'IMMUNOLOGY',
    code: 'ANTI_RNP',
    name: 'Anti-RNP Antibodies',
    nameAr: 'أجسام مضادة Anti-RNP',
    unit: '',
    resultType: 'select',
    selectOptions: QUAL_NEG_POS,
    sampleType: 'serum',
    price: 80,
    sortOrder: 30,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: null, normalText: 'Negative', displayText: 'Negative' },
    ],
  },
  {
    categoryCode: 'IMMUNOLOGY',
    code: 'ANTI_SCL70',
    name: 'Anti-Scl-70 Antibodies',
    nameAr: 'أجسام مضادة Anti-Scl-70',
    unit: 'U/mL',
    resultType: 'numeric',
    sampleType: 'serum',
    price: 90,
    sortOrder: 31,
    ranges: [
      {
        gender: 'both',
        ageMin: 0,
        ageMax: 120,
        ageUnit: 'years',
        lowValue: null,
        highValue: 10,
        normalText: null,
        displayText: 'Negative < 8 | Grey Zone 8 - 10 | Positive > 10 U/mL',
      },
    ],
  },
  {
    categoryCode: 'IMMUNOLOGY',
    code: 'ANTI_RETICULIN',
    name: 'Anti-Reticulin Antibodies',
    nameAr: 'أجسام مضادة Anti-Reticulin',
    unit: '',
    resultType: 'select',
    selectOptions: QUAL_NEG_POS,
    sampleType: 'serum',
    price: 90,
    sortOrder: 32,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: null, normalText: 'Negative', displayText: 'Negative' },
    ],
  },
  {
    categoryCode: 'IMMUNOLOGY',
    code: 'ANTI_JO1',
    name: 'Anti-Jo-1 Antibodies',
    nameAr: 'أجسام مضادة Anti-Jo-1',
    unit: '',
    resultType: 'select',
    selectOptions: QUAL_NEG_POS,
    sampleType: 'serum',
    price: 200,
    sortOrder: 33,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: null, normalText: 'Negative', displayText: 'Negative' },
    ],
  },
  {
    categoryCode: 'IMMUNOLOGY',
    code: 'ISLET_CELL_AB',
    name: 'Islet Cell Antibodies (ICA)',
    nameAr: 'أجسام مضادة لخلايا جزر لانجرهانز (ICA)',
    unit: '',
    resultType: 'select',
    selectOptions: QUAL_NEG_POS,
    sampleType: 'serum',
    price: 80,
    sortOrder: 34,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: null, normalText: 'Negative', displayText: 'Negative' },
    ],
  },
  {
    categoryCode: 'IMMUNOLOGY',
    code: 'ANTI_PARIETAL_AB',
    name: 'Anti-Parietal Cell Antibody (APA)',
    nameAr: 'أجسام مضادة للخلايا الجدارية للمعدة (APA)',
    unit: '',
    resultType: 'select',
    selectOptions: QUAL_NEG_POS,
    sampleType: 'serum',
    price: 50,
    sortOrder: 35,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: null, normalText: 'Negative', displayText: 'Negative' },
    ],
  },
  {
    categoryCode: 'IMMUNOGLOB',
    code: 'IGD',
    name: 'Immunoglobulin D (IgD)',
    nameAr: 'الأجسام المضادة IgD',
    unit: 'mg/dL',
    resultType: 'numeric',
    sampleType: 'serum',
    price: 50,
    sortOrder: 10,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 0.5, highValue: 3.0, normalText: null, displayText: 'Normal: 0.5 - 3.0 mg/dL' },
    ],
  },

  // ── Flow Cytometry / CD Markers (7) ──
  ...['3', '5', '7', '10', '19', '20', '34'].map((num, idx) => ({
    categoryCode: 'FLOWCYTO',
    code: `CD_${num}`,
    name: `CD ${num}`,
    nameAr: `علامة الخلايا CD${num}`,
    unit: '%',
    resultType: 'numeric',
    sampleType: 'blood',
    price: 250,
    sortOrder: idx + 1,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: null, normalText: null, displayText: 'See Flow Cytometry Reference' },
    ],
  })),

  // ── Coagulation Factors (3) ──
  {
    categoryCode: 'COFACTOR',
    code: 'FACTOR_X',
    name: 'Factor X (F.10) Activity',
    nameAr: 'نشاط عامل التجلط العاشر (Factor X)',
    unit: '%',
    resultType: 'numeric',
    sampleType: 'blood',
    price: 170,
    sortOrder: 20,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 70, highValue: 120, normalText: null, displayText: 'Normal: 70 - 120 %' },
    ],
  },
  {
    categoryCode: 'COFACTOR',
    code: 'FACTOR_XI',
    name: 'Factor XI (F.11) Activity',
    nameAr: 'نشاط عامل التجلط الحادي عشر (Factor XI)',
    unit: '%',
    resultType: 'numeric',
    sampleType: 'blood',
    price: 170,
    sortOrder: 21,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 70, highValue: 120, normalText: null, displayText: 'Normal: 70 - 120 %' },
    ],
  },
  {
    categoryCode: 'COFACTOR',
    code: 'FACTOR_XII',
    name: 'Factor XII (F.12) Activity',
    nameAr: 'نشاط عامل التجلط الثاني عشر (Factor XII)',
    unit: '%',
    resultType: 'numeric',
    sampleType: 'blood',
    price: 170,
    sortOrder: 22,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 50, highValue: 150, normalText: null, displayText: 'Normal: 50 - 150 %' },
    ],
  },

  // ── Molecular Biology & Confirmatory Virology (5) ──
  {
    categoryCode: 'MOLECULAR',
    code: 'HSV1_DNA_PCR',
    name: 'HSV (I) DNA by PCR',
    nameAr: 'تحليل فيروس الهربس النوع الأول (HSV-1 PCR)',
    unit: '',
    resultType: 'select',
    selectOptions: QUAL_NEG_POS,
    sampleType: 'blood',
    price: 500,
    sortOrder: 20,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: null, normalText: 'Negative', displayText: 'Negative' },
    ],
  },
  {
    categoryCode: 'MOLECULAR',
    code: 'HSV2_DNA_PCR',
    name: 'HSV (II) DNA by PCR',
    nameAr: 'تحليل فيروس الهربس النوع الثاني (HSV-2 PCR)',
    unit: '',
    resultType: 'select',
    selectOptions: QUAL_NEG_POS,
    sampleType: 'blood',
    price: 500,
    sortOrder: 21,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: null, normalText: 'Negative', displayText: 'Negative' },
    ],
  },
  {
    categoryCode: 'MOLECULAR',
    code: 'HGV_RNA_PCR',
    name: 'HGV-RNA by PCR',
    nameAr: 'تحليل فيروس الكبد G (HGV-RNA PCR)',
    unit: '',
    resultType: 'select',
    selectOptions: QUAL_NEG_POS,
    sampleType: 'blood',
    price: 400,
    sortOrder: 22,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: null, normalText: 'Negative', displayText: 'Negative' },
    ],
  },
  {
    categoryCode: 'MOLECULAR',
    code: 'HCV_BIOPSY_ISH',
    name: 'HCV in Liver Biopsy by ISH',
    nameAr: 'فيروس سي في عينة الكبد (ISH)',
    unit: '',
    resultType: 'select',
    selectOptions: QUAL_NEG_POS,
    sampleType: 'other',
    price: 450,
    sortOrder: 23,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: null, normalText: 'Negative', displayText: 'Negative' },
    ],
  },
  {
    categoryCode: 'MOLECULAR',
    code: 'HIV_WESTERN_BLOT',
    name: 'HIV by Western Blot',
    nameAr: 'اختبار الإيدز التأكيدي (HIV Western Blot)',
    unit: '',
    resultType: 'select',
    selectOptions: QUAL_REACTIVE,
    sampleType: 'serum',
    price: 425,
    sortOrder: 24,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: null, normalText: 'Negative', displayText: 'Negative' },
    ],
  },

  // ── Vitamins, Toxicology & Special Chemistry (8) ──
  {
    categoryCode: 'VITAMINS',
    code: 'VIT_K',
    name: 'Vitamin K (Phylloquinone)',
    nameAr: 'فيتامين ك (Vitamin K)',
    unit: 'ng/mL',
    resultType: 'numeric',
    sampleType: 'serum',
    price: 250,
    sortOrder: 20,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 0.2, highValue: 3.2, normalText: null, displayText: 'Normal: 0.2 - 3.2 ng/mL' },
    ],
  },
  {
    categoryCode: 'VITAMINS',
    code: 'VIT_B2',
    name: 'Vitamin B2 (Riboflavin)',
    nameAr: 'فيتامين ب2 (Riboflavin)',
    unit: 'ug/L',
    resultType: 'numeric',
    sampleType: 'serum',
    price: 250,
    sortOrder: 21,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: null, normalText: null, displayText: 'Normal: According to Assay Kit' },
    ],
  },
  {
    categoryCode: 'VITAMINS',
    code: 'BIOTIN',
    name: 'Biotin (Vitamin B7)',
    nameAr: 'البيوتين (فيتامين B7)',
    unit: 'ng/L',
    resultType: 'numeric',
    sampleType: 'serum',
    price: 250,
    sortOrder: 22,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: null, normalText: null, displayText: 'Normal: According to Assay Kit' },
    ],
  },
  {
    categoryCode: 'ABUSE',
    code: 'ALCOHOL_BLOOD',
    name: 'Alcohol (In Blood)',
    nameAr: 'نسبة الكحول في الدم',
    unit: '',
    resultType: 'select',
    selectOptions: QUAL_NEG_POS_EQUIV,
    sampleType: 'blood',
    price: 80,
    sortOrder: 20,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: null, normalText: 'Negative', displayText: 'Negative' },
    ],
  },
  {
    categoryCode: 'SPECIAL_CHEM',
    code: 'ALDOLASE',
    name: 'Aldolase',
    nameAr: 'إنزيم الألدولاز (Aldolase)',
    unit: 'U/L',
    resultType: 'numeric',
    sampleType: 'serum',
    price: 150,
    sortOrder: 1,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 1.0, highValue: 7.5, normalText: null, displayText: 'Normal: 1.0 - 7.5 U/L' },
    ],
  },
  {
    categoryCode: 'SPECIAL_CHEM',
    code: 'ALPHA2_MACROGLOBULIN',
    name: 'Alpha-2 Macroglobulin',
    nameAr: 'ألفا-2 ماكروجلوبيولين',
    unit: 'mg/dL',
    resultType: 'numeric',
    sampleType: 'serum',
    price: 150,
    sortOrder: 2,
    ranges: [
      { gender: 'male', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 130, highValue: 300, normalText: null, displayText: 'Normal: 130 - 300 mg/dL' },
      { gender: 'female', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 110, highValue: 250, normalText: null, displayText: 'Normal: 110 - 250 mg/dL' },
    ],
  },
  {
    categoryCode: 'SPECIAL_CHEM',
    code: 'CRYOGLOBULINS',
    name: 'Cryoglobulins',
    nameAr: 'الجلوبيولينات البردية (Cryoglobulins)',
    unit: '',
    resultType: 'select',
    selectOptions: QUAL_NEG_POS,
    sampleType: 'serum',
    price: 120,
    sortOrder: 3,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: null, normalText: 'Negative', displayText: 'Negative' },
    ],
  },
  {
    categoryCode: 'WBCS_FUNC',
    code: 'NEUTROPHIL_CHEMOTAXIS',
    name: 'Neutrophil Function (Chemotaxis)',
    nameAr: 'وظيفة الخلايا المتعادلة (الانجذاب الكيميائي)',
    unit: '',
    resultType: 'select',
    selectOptions: QUAL_NORMAL_ABNORMAL,
    sampleType: 'blood',
    price: 200,
    sortOrder: 2,
    ranges: [
      { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: null, highValue: null, normalText: 'Normal', displayText: 'Normal' },
    ],
  },
];

async function main() {
  console.log('Syncing 40 missing RealLab tests and fixing urine sampleType flags...');

  // 1. Ensure new categories exist
  const catByCode = new Map(
    (await prisma.testCategory.findMany()).map((c) => [c.code.toUpperCase(), c])
  );
  let catsCreated = 0;
  for (const catSpec of NEW_CATEGORIES) {
    if (!catByCode.has(catSpec.code)) {
      const created = await prisma.testCategory.create({ data: catSpec });
      catByCode.set(created.code.toUpperCase(), created);
      catsCreated++;
    }
  }

  // 2. Fix sampleType on the 10 urine tests wrongly marked 'blood'
  const fixedRes = await prisma.testDefinition.updateMany({
    where: {
      code: { in: URINE_SAMPLE_TYPE_FIX_CODES },
      sampleType: { not: 'urine' },
    },
    data: { sampleType: 'urine' },
  });

  // 3. Keep SUGARCURVE chronological sortOrder clean (0, 30m, 1h, 1.5h, 2h, 2.5h, 3h, Urine Sugar)
  const sugarOrder = [
    ['OGTT_FASTING', 0],
    ['OGTT_30MIN', 1],
    ['OGTT_1HR', 2],
    ['OGTT_1_5HR', 3],
    ['OGTT_2HR', 4],
    ['OGTT_2_5HR', 5],
    ['OGTT_3HR', 6],
    ['OGTT_URINE_SUGAR', 7],
  ];
  for (const [code, sortOrder] of sugarOrder) {
    await prisma.testDefinition.updateMany({ where: { code }, data: { sortOrder } });
  }

  // 4. Insert missing tests idempotently (skip if code already exists)
  let testsCreated = 0;
  let testsSkipped = 0;
  let rangesCreated = 0;

  for (const spec of MISSING_TESTS) {
    const cat = catByCode.get(spec.categoryCode.toUpperCase());
    if (!cat) {
      console.warn(`Category ${spec.categoryCode} not found — skipping ${spec.code}`);
      continue;
    }

    const existing = await prisma.testDefinition.findUnique({ where: { code: spec.code } });
    if (existing) {
      testsSkipped++;
      continue;
    }

    const created = await prisma.testDefinition.create({
      data: {
        categoryId: cat.id,
        code: spec.code,
        name: spec.name,
        nameAr: spec.nameAr,
        unit: spec.unit || '',
        resultType: spec.resultType || 'numeric',
        sampleType: spec.sampleType || 'serum',
        selectOptions: spec.selectOptions || null,
        price: spec.price ?? 0,
        sortOrder: spec.sortOrder ?? 100,
        isActive: true,
      },
    });
    testsCreated++;

    for (const r of spec.ranges || []) {
      await prisma.referenceRange.create({
        data: {
          testDefinitionId: created.id,
          gender: r.gender || 'both',
          ageMin: r.ageMin ?? 0,
          ageMax: r.ageMax ?? 120,
          ageUnit: r.ageUnit || 'years',
          lowValue: r.lowValue ?? null,
          highValue: r.highValue ?? null,
          normalText: r.normalText ?? null,
          displayText: r.displayText || '',
        },
      });
      rangesCreated++;
    }
  }

  console.log({
    catsCreated,
    urineSampleTypeFixed: fixedRes.count,
    testsCreated,
    testsSkipped,
    rangesCreated,
    expectedMissingListSize: MISSING_TESTS.length,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
