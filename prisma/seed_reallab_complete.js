const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const QUALITATIVE_NEG_POS = JSON.stringify([
  'Negative',
  'Positive',
  'Weak Positive',
  'Strong Positive',
  'Borderline',
]);

const REACTIVE_OPTIONS = JSON.stringify([
  'Non-reactive',
  'Reactive',
  'Negative',
  'Positive',
  'Equivocal',
]);

const ALLERGY_CLASS_OPTIONS = JSON.stringify([
  'Class 0 (Negative / < 0.35 IU/mL)',
  'Class 1 (Low / 0.35 - 0.69 IU/mL)',
  'Class 2 (Moderate / 0.70 - 3.49 IU/mL)',
  'Class 3 (High / 3.50 - 17.4 IU/mL)',
  'Class 4 (Very High / 17.5 - 49.9 IU/mL)',
  'Class 5 (Ultra High / 50 - 100 IU/mL)',
  'Class 6 (> 100 IU/mL)',
]);

const NEW_CATEGORIES = [
  {
    code: 'ALLERGY',
    name: 'Allergy Screen (IgE Panels)',
    nameAr: 'اختبارات الحساسية الشاملة (IgE)',
    department: 'immunology',
    reportTitle: 'IMMUNOGLOBULIN E - ALLERGY SCREEN',
    sortOrder: 33,
  },
  {
    code: 'CYTOPATH',
    name: 'Cytopathology & Pap Smear',
    nameAr: 'تحاليل الخلايا والأنسجة (LBC / Pap)',
    department: 'special',
    reportTitle: 'CYTOPATHOLOGY REPORT',
    sortOrder: 48,
  },
  {
    code: 'PROSTATA',
    name: 'Prostatic Secretion Examination',
    nameAr: 'فحص إفرازات البروستاتا',
    department: 'microbiology',
    reportTitle: 'PROSTATIC DISCHARGE EXAMINATION',
    sortOrder: 49,
  },
  {
    code: 'AMINOGRAM',
    name: 'Amino Acids & Metabolic Screen',
    nameAr: 'فحص الأحماض الأمينية (Aminogram)',
    department: 'special',
    reportTitle: 'AMINOGRAM REPORT',
    sortOrder: 50,
  },
  {
    code: 'WBCS_FUNC',
    name: 'WBCs Function & Phagocytosis',
    nameAr: 'اختبار وظائف خلايا الدم البيضاء',
    department: 'hematology',
    reportTitle: 'HEMATOLOGY REPORT',
    sortOrder: 51,
  },
];

// All 18 RealLab Culture & Sensitivity Profiles (Data/100.ini .. 117.ini)
const CULTURE_TESTS = [
  { code: 'CULT_100', name: 'Urine Culture', nameAr: 'مزرعة بول (كلشر بول)', sampleType: 'urine', price: 180, sortOrder: 10 },
  { code: 'CULT_101', name: 'Stool Culture', nameAr: 'مزرعة براز (كلشر براز)', sampleType: 'stool', price: 180, sortOrder: 11 },
  { code: 'CULT_102', name: 'Blood Culture', nameAr: 'مزرعة دم (كلشر دم)', sampleType: 'blood', price: 280, sortOrder: 12 },
  { code: 'CULT_103', name: 'Semen Culture', nameAr: 'مزرعة سائل منوي (كلشر سائل منوي)', sampleType: 'semen', price: 200, sortOrder: 13 },
  { code: 'CULT_104', name: 'Eye Culture', nameAr: 'مزرعة مسحة عين (كلشر عين)', sampleType: 'swab', price: 180, sortOrder: 14 },
  { code: 'CULT_105', name: 'Ear Discharge Culture', nameAr: 'مزرعة إفرازات أذن (كلشر أذن)', sampleType: 'swab', price: 180, sortOrder: 15 },
  { code: 'CULT_106', name: 'Pus / Wound Swab Culture', nameAr: 'مزرعة صديد / جروح (كلشر صديد)', sampleType: 'swab', price: 180, sortOrder: 16 },
  { code: 'CULT_107', name: 'Nasal Swab Culture', nameAr: 'مزرعة مسحة أنف (كلشر أنف)', sampleType: 'swab', price: 180, sortOrder: 17 },
  { code: 'CULT_108', name: 'Throat Swab Culture', nameAr: 'مزرعة مسحة حلق (كلشر حلق)', sampleType: 'swab', price: 180, sortOrder: 18 },
  { code: 'CULT_109', name: 'Sputum Culture', nameAr: 'مزرعة بصاق (كلشر بصاق)', sampleType: 'sputum', price: 190, sortOrder: 19 },
  { code: 'CULT_110', name: 'Prostatic Secretion Culture', nameAr: 'مزرعة سائل بروستاتا (كلشر بروستاتا)', sampleType: 'other', price: 200, sortOrder: 20 },
  { code: 'CULT_111', name: 'Vaginal Swab Culture', nameAr: 'مزرعة مسحة مهبلية (كلشر مهبل)', sampleType: 'swab', price: 190, sortOrder: 21 },
  { code: 'CULT_112', name: 'Conjunctival Swab Culture', nameAr: 'مزرعة ملتحمة العين (كلشر ملتحمة)', sampleType: 'swab', price: 180, sortOrder: 22 },
  { code: 'CULT_113', name: 'Gum Discharge Culture', nameAr: 'مزرعة إفرازات لثة (كلشر لثة)', sampleType: 'swab', price: 180, sortOrder: 23 },
  { code: 'CULT_114', name: 'Synovial Fluid Culture', nameAr: 'مزرعة سائل مفصلي (كلشر سائل مفصلي)', sampleType: 'other', price: 220, sortOrder: 24 },
  { code: 'CULT_115', name: 'Breast Discharge Culture', nameAr: 'مزرعة إفرازات ثدي (كلشر ثدي)', sampleType: 'other', price: 190, sortOrder: 25 },
  { code: 'CULT_116', name: 'Cervical Swab Culture', nameAr: 'مزرعة عنق الرحم (كلشر عنق الرحم)', sampleType: 'swab', price: 190, sortOrder: 26 },
  { code: 'CULT_117', name: 'Urethral Discharge Culture', nameAr: 'مزرعة مجرى البول / مسحة إحليل (كلشر)', sampleType: 'swab', price: 190, sortOrder: 27 },
  { code: 'CULT_118', name: 'Fluid', nameAr: 'مزرعة سائل (Fluid)', sampleType: 'other', price: 200, sortOrder: 28 },
];

// Additional RealLab MDF & INI Tests mapped to exact category codes
const MISSING_TESTS_BY_CATEGORY = {
  ALLERGY: [
    {
      code: 'ALLERGY_FOOD',
      name: 'Food Allergy Panel (20 Causes)',
      nameAr: 'لوحة حساسية الطعام الشاملة (20 نوع)',
      unit: 'IU/mL',
      resultType: 'select',
      sampleType: 'serum',
      selectOptions: ALLERGY_CLASS_OPTIONS,
      price: 650,
      sortOrder: 1,
      ranges: [{ gender: 'both', normalText: 'Negative', displayText: '< 0.35 IU/mL (Class 0)' }],
    },
    {
      code: 'ALLERGY_INHALANT',
      name: 'Inhalant Allergy Panel (20 Causes)',
      nameAr: 'لوحة حساسية الاستنشاق الشاملة (20 نوع)',
      unit: 'IU/mL',
      resultType: 'select',
      sampleType: 'serum',
      selectOptions: ALLERGY_CLASS_OPTIONS,
      price: 650,
      sortOrder: 2,
      ranges: [{ gender: 'both', normalText: 'Negative', displayText: '< 0.35 IU/mL (Class 0)' }],
    },
    {
      code: 'ALLERGY_MIXED',
      name: 'Mixed Allergy Panel (Food & Inhalant - 40 Causes)',
      nameAr: 'لوحة الحساسية المختلطة (طعام واستنشاق - 40 نوع)',
      unit: 'IU/mL',
      resultType: 'select',
      sampleType: 'serum',
      selectOptions: ALLERGY_CLASS_OPTIONS,
      price: 950,
      sortOrder: 3,
      ranges: [{ gender: 'both', normalText: 'Negative', displayText: '< 0.35 IU/mL (Class 0)' }],
    },
    {
      code: 'ALLERGY_PEDIATRIC',
      name: 'Pediatric Allergy Panel (20 Causes)',
      nameAr: 'لوحة حساسية الأطفال الشاملة (20 نوع)',
      unit: 'IU/mL',
      resultType: 'select',
      sampleType: 'serum',
      selectOptions: ALLERGY_CLASS_OPTIONS,
      price: 650,
      sortOrder: 4,
      ranges: [{ gender: 'both', normalText: 'Negative', displayText: '< 0.35 IU/mL (Class 0)' }],
    },
    {
      code: 'IGE_SPECIFIC',
      name: 'Specific Allergen IgE',
      nameAr: 'حساسية نوع محدد Specific IgE',
      unit: 'IU/mL',
      resultType: 'numeric',
      sampleType: 'serum',
      price: 220,
      sortOrder: 5,
      ranges: [{ gender: 'both', lowValue: 0, highValue: 0.35, displayText: '< 0.35 IU/mL' }],
    },
  ],
  CYTOPATH: [
    {
      code: 'LBC_PAP',
      name: 'Liquid Based Cytology (LBC / SurePath / Pap)',
      nameAr: 'فحص خلايا عنق الرحم السائل (LBC)',
      unit: '',
      resultType: 'text',
      sampleType: 'other',
      price: 450,
      sortOrder: 1,
      ranges: [{ gender: 'female', normalText: 'Negative for intraepithelial lesion', displayText: 'Negative for intraepithelial lesion or malignancy' }],
    },
  ],
  PROSTATA: [
    {
      code: 'PROST_DISCHARGE',
      name: 'Prostatic Discharge Examination',
      nameAr: 'فحص إفرازات البروستاتا المجهري',
      unit: '',
      resultType: 'text',
      sampleType: 'other',
      price: 120,
      sortOrder: 1,
      ranges: [{ gender: 'male', normalText: 'Pus < 5/HPF', displayText: 'Pus Cells: 0-5 / HPF • Lecithin Granules: +++' }],
    },
  ],
  AMINOGRAM: [
    {
      code: 'AMINOGRAM_SCREEN',
      name: 'Aminogram (Plasma / Urine Amino Acids Profile)',
      nameAr: 'فحص الأحماض الأمينية في الدم أو البول',
      unit: '',
      resultType: 'text',
      sampleType: 'plasma',
      price: 600,
      sortOrder: 1,
      ranges: [{ gender: 'both', normalText: 'Normal profile', displayText: 'Normal amino acid pattern' }],
    },
  ],
  WBCS_FUNC: [
    {
      code: 'NBT_TEST',
      name: 'Nitroblue Tetrazolium (NBT) Phagocytosis Test',
      nameAr: 'اختبار وظائف الخلايا البيضاء (NBT)',
      unit: '%',
      resultType: 'numeric',
      sampleType: 'blood',
      price: 280,
      sortOrder: 1,
      ranges: [{ gender: 'both', lowValue: 10, highValue: 100, displayText: 'Unstimulated < 10% • Stimulated > 90%' }],
    },
  ],
  MOLECULAR: [
    {
      code: 'HCV_GENOTYPE',
      name: 'HCV Genotyping (PCR)',
      nameAr: 'التنميط الجيني لفيروس سي (HCV Genotyping)',
      unit: '',
      resultType: 'text',
      sampleType: 'serum',
      price: 900,
      sortOrder: 8,
      ranges: [{ gender: 'both', displayText: 'Genotype 1 - 6 / Subtype' }],
    },
    {
      code: 'HLA_CLASS_I',
      name: 'HLA Class I (A, B, C) Typing',
      nameAr: 'تحليل تطابق الأنسجة HLA Class I',
      unit: '',
      resultType: 'text',
      sampleType: 'blood',
      price: 1200,
      sortOrder: 9,
      ranges: [{ gender: 'both', displayText: 'Molecular Allele Result' }],
    },
    {
      code: 'HLA_CLASS_II',
      name: 'HLA Class II (DR / DQ) by PCR',
      nameAr: 'تحليل تطابق الأنسجة HLA Class II',
      unit: '',
      resultType: 'text',
      sampleType: 'blood',
      price: 1200,
      sortOrder: 10,
      ranges: [{ gender: 'both', displayText: 'Molecular Allele Result' }],
    },
  ],
  TRACE: [
    { code: 'TRACE_SELENIUM', name: 'Serum Selenium', nameAr: 'السيلينيوم في الدم', unit: 'ug/L', resultType: 'numeric', sampleType: 'serum', price: 250, sortOrder: 6, ranges: [{ gender: 'both', lowValue: 70, highValue: 150, displayText: '70 - 150 ug/L' }] },
    { code: 'U_ALUMINIUM', name: 'Aluminium (Urine)', nameAr: 'الألمنيوم في البول', unit: 'ug/L', resultType: 'numeric', sampleType: 'urine', price: 220, sortOrder: 7, ranges: [{ gender: 'both', lowValue: 0, highValue: 10, displayText: '< 10 ug/L' }] },
    { code: 'U_ARSENIC', name: 'Arsenic (Urine)', nameAr: 'الزرنيخ في البول', unit: 'ug/L', resultType: 'numeric', sampleType: 'urine', price: 250, sortOrder: 8, ranges: [{ gender: 'both', lowValue: 0, highValue: 35, displayText: '< 35 ug/L' }] },
    { code: 'U_CADMIUM', name: 'Cadmium (Urine)', nameAr: 'الكادميوم في البول', unit: 'ug/L', resultType: 'numeric', sampleType: 'urine', price: 220, sortOrder: 9, ranges: [{ gender: 'both', lowValue: 0, highValue: 2, displayText: '< 2.0 ug/L' }] },
    { code: 'U_CHROMIUM', name: 'Chromium (Urine)', nameAr: 'الكروميوم في البول', unit: 'ug/L', resultType: 'numeric', sampleType: 'urine', price: 220, sortOrder: 10, ranges: [{ gender: 'both', lowValue: 0, highValue: 5, displayText: '< 5.0 ug/L' }] },
    { code: 'U_COBALT', name: 'Cobalt (Urine)', nameAr: 'الكوبالت في البول', unit: 'ug/L', resultType: 'numeric', sampleType: 'urine', price: 220, sortOrder: 11, ranges: [{ gender: 'both', lowValue: 0, highValue: 2, displayText: '< 2.0 ug/L' }] },
    { code: 'U_COPPER', name: 'Copper (Urine)', nameAr: 'النحاس في البول (24 ساعة)', unit: 'ug/24h', resultType: 'numeric', sampleType: 'urine', price: 180, sortOrder: 12, ranges: [{ gender: 'both', lowValue: 15, highValue: 60, displayText: '15 - 60 ug/24h' }] },
    { code: 'U_LEAD', name: 'Lead (Urine)', nameAr: 'الرصاص في البول', unit: 'ug/L', resultType: 'numeric', sampleType: 'urine', price: 180, sortOrder: 13, ranges: [{ gender: 'both', lowValue: 0, highValue: 50, displayText: '< 50 ug/L' }] },
    { code: 'U_MERCURY', name: 'Mercury (Urine)', nameAr: 'الزئبق في البول', unit: 'ug/L', resultType: 'numeric', sampleType: 'urine', price: 250, sortOrder: 14, ranges: [{ gender: 'both', lowValue: 0, highValue: 20, displayText: '< 20 ug/L' }] },
    { code: 'U_NICKEL', name: 'Nickel (Urine)', nameAr: 'النيكل في البول', unit: 'ug/L', resultType: 'numeric', sampleType: 'urine', price: 220, sortOrder: 15, ranges: [{ gender: 'both', lowValue: 0, highValue: 6, displayText: '< 6.0 ug/L' }] },
    { code: 'U_ZINC', name: 'Zinc (Urine)', nameAr: 'الزنك في البول', unit: 'ug/24h', resultType: 'numeric', sampleType: 'urine', price: 180, sortOrder: 16, ranges: [{ gender: 'both', lowValue: 150, highValue: 1200, displayText: '150 - 1200 ug/24h' }] },
    { code: 'U_SELENIUM', name: 'Selenium (Urine)', nameAr: 'السيلينيوم في البول', unit: 'ug/L', resultType: 'numeric', sampleType: 'urine', price: 250, sortOrder: 17, ranges: [{ gender: 'both', lowValue: 7, highValue: 160, displayText: '7 - 160 ug/L' }] },
  ],
  DRUGS: [
    { code: 'DRUG_PHENOBARBITONE', name: 'Phenobarbitone (Phenobarbital)', nameAr: 'مستوى دواء فينوباربيتال بالدم', unit: 'ug/mL', resultType: 'numeric', sampleType: 'serum', price: 220, sortOrder: 7, ranges: [{ gender: 'both', lowValue: 15, highValue: 40, criticalHigh: 60, displayText: '15 - 40 ug/mL' }] },
    { code: 'DRUG_TACROLIMUS', name: 'Tacrolimus (FK506)', nameAr: 'مستوى دواء تاكروليمس', unit: 'ng/mL', resultType: 'numeric', sampleType: 'blood', price: 380, sortOrder: 8, ranges: [{ gender: 'both', lowValue: 5, highValue: 15, criticalHigh: 25, displayText: '5.0 - 15.0 ng/mL' }] },
    { code: 'DRUG_CYCLOSPORIN', name: 'Cyclosporin A', nameAr: 'مستوى دواء سيكلوسبورين', unit: 'ng/mL', resultType: 'numeric', sampleType: 'blood', price: 350, sortOrder: 9, ranges: [{ gender: 'both', lowValue: 100, highValue: 400, displayText: 'Trough: 100 - 400 ng/mL' }] },
    { code: 'DRUG_METHOTREXATE', name: 'Methotrexate Level', nameAr: 'مستوى دواء ميثوتريكسات', unit: 'umol/L', resultType: 'numeric', sampleType: 'serum', price: 350, sortOrder: 10, ranges: [{ gender: 'both', lowValue: 0, highValue: 0.1, displayText: '< 0.1 umol/L (72h post-dose)' }] },
    { code: 'DRUG_VANCOMYCIN', name: 'Vancomycin Level (Trough / Peak)', nameAr: 'مستوى دواء فانكومايسين', unit: 'ug/mL', resultType: 'numeric', sampleType: 'serum', price: 280, sortOrder: 11, ranges: [{ gender: 'both', lowValue: 10, highValue: 20, criticalHigh: 35, displayText: 'Trough: 10 - 20 ug/mL' }] },
    { code: 'DRUG_IMIPRAMINE', name: 'Imipramine Level', nameAr: 'مستوى دواء إيميبرامين', unit: 'ng/mL', resultType: 'numeric', sampleType: 'serum', price: 280, sortOrder: 12, ranges: [{ gender: 'both', lowValue: 150, highValue: 250, displayText: '150 - 250 ng/mL' }] },
    { code: 'DRUG_SIROLIMUS', name: 'Sirolimus Level', nameAr: 'مستوى دواء سيروليمس', unit: 'ng/mL', resultType: 'numeric', sampleType: 'blood', price: 380, sortOrder: 13, ranges: [{ gender: 'both', lowValue: 4, highValue: 12, displayText: '4.0 - 12.0 ng/mL' }] },
  ],
  ABUSE: [
    { code: 'ABUSE_ECSTASY', name: 'Ecstasy (MDMA)', nameAr: 'فحص مخدر إكستاسي (MDMA)', unit: '', resultType: 'select', sampleType: 'urine', selectOptions: QUALITATIVE_NEG_POS, price: 90, sortOrder: 7, ranges: [{ gender: 'both', normalText: 'Negative', displayText: 'Negative' }] },
    { code: 'ABUSE_COCAINE', name: 'Cocaine (COC)', nameAr: 'فحص الكوكايين في البول', unit: '', resultType: 'select', sampleType: 'urine', selectOptions: QUALITATIVE_NEG_POS, price: 90, sortOrder: 8, ranges: [{ gender: 'both', normalText: 'Negative', displayText: 'Negative' }] },
    { code: 'ABUSE_PCP', name: 'Phencyclidine (PCP)', nameAr: 'فحص فينسيكليدين (PCP)', unit: '', resultType: 'select', sampleType: 'urine', selectOptions: QUALITATIVE_NEG_POS, price: 90, sortOrder: 9, ranges: [{ gender: 'both', normalText: 'Negative', displayText: 'Negative' }] },
    { code: 'ABUSE_METHADONE', name: 'Methadone (MTD)', nameAr: 'فحص الميثادون في البول', unit: '', resultType: 'select', sampleType: 'urine', selectOptions: QUALITATIVE_NEG_POS, price: 90, sortOrder: 10, ranges: [{ gender: 'both', normalText: 'Negative', displayText: 'Negative' }] },
  ],
  COAG: [
    { code: 'PLASMINOGEN', name: 'Plasminogen Activity', nameAr: 'نشاط البلازمينوجين', unit: '%', resultType: 'numeric', sampleType: 'plasma', price: 280, sortOrder: 12, ranges: [{ gender: 'both', lowValue: 75, highValue: 140, displayText: '75 - 140 %' }] },
    { code: 'VWF', name: 'von Willebrand Factor (vWF Antigen)', nameAr: 'عامل فون ويليبراند (vWF)', unit: '%', resultType: 'numeric', sampleType: 'plasma', price: 320, sortOrder: 13, ranges: [{ gender: 'both', lowValue: 50, highValue: 160, displayText: '50 - 160 %' }] },
  ],
  HEMA_SPECIAL: [
    { code: 'OSMOTIC_FRAGILITY', name: 'Osmotic Fragility Test (OFT)', nameAr: 'اختبار هشاشة كرات الدم الحمراء', unit: '% NaCl', resultType: 'text', sampleType: 'blood', price: 180, sortOrder: 6, ranges: [{ gender: 'both', normalText: 'Normal lysis', displayText: 'Initial lysis: 0.45% - Complete lysis: 0.30% NaCl' }] },
    { code: 'HAPTOGLOBIN', name: 'Serum Haptoglobin', nameAr: 'هابتوجلوبين بالدم', unit: 'mg/dL', resultType: 'numeric', sampleType: 'serum', price: 220, sortOrder: 7, ranges: [{ gender: 'both', lowValue: 30, highValue: 200, displayText: '30 - 200 mg/dL' }] },
    { code: 'RH_TITRE', name: 'Rh Antibody Titre (Anti-D Titre)', nameAr: 'تتر أجسام مضادة Rh (حامل)', unit: 'Titre', resultType: 'text', sampleType: 'serum', price: 150, sortOrder: 8, ranges: [{ gender: 'both', normalText: 'Negative', displayText: 'Negative / Safe < 1:16' }] },
  ],
  LIVER: [
    { code: 'CERULOPLASMIN', name: 'Serum Ceruloplasmin', nameAr: 'السيرولوبلازمين (مرض ويلسون)', unit: 'mg/dL', resultType: 'numeric', sampleType: 'serum', price: 240, sortOrder: 17, ranges: [{ gender: 'both', lowValue: 20, highValue: 60, displayText: '20 - 60 mg/dL' }] },
    { code: 'ALPHA1_ANTITRYPSIN', name: 'Alpha-1 Antitrypsin (AAT)', nameAr: 'ألفا-1 أنتي تريبسين', unit: 'mg/dL', resultType: 'numeric', sampleType: 'serum', price: 260, sortOrder: 18, ranges: [{ gender: 'both', lowValue: 90, highValue: 200, displayText: '90 - 200 mg/dL' }] },
    { code: 'CHOLINESTERASE', name: 'Serum Pseudocholinesterase', nameAr: 'إنزيم كولين استريز بالدم', unit: 'U/L', resultType: 'numeric', sampleType: 'serum', price: 180, sortOrder: 19, ranges: [{ gender: 'both', lowValue: 5300, highValue: 12900, displayText: '5300 - 12900 U/L' }] },
  ],
  ELECTROLYTES: [
    { code: 'BICARBONATE_SERUM', name: 'Serum Bicarbonate (HCO3-)', nameAr: 'البيكربونات في الدم', unit: 'mEq/L', resultType: 'numeric', sampleType: 'serum', price: 90, sortOrder: 9, ranges: [{ gender: 'both', lowValue: 22, highValue: 29, criticalLow: 12, criticalHigh: 40, displayText: '22 - 29 mEq/L' }] },
    { code: 'LACTATE', name: 'Plasma Lactate (Lactic Acid)', nameAr: 'حمض اللاكتيك بالدم', unit: 'mmol/L', resultType: 'numeric', sampleType: 'plasma', price: 150, sortOrder: 10, ranges: [{ gender: 'both', lowValue: 0.5, highValue: 2.2, criticalHigh: 4.0, displayText: '0.5 - 2.2 mmol/L' }] },
    { code: 'DOPAMINE_BETA_OH', name: 'Dopamine Beta-Hydroxylase', nameAr: 'إنزيم دوبامين بيتا هيدروكسيلاز', unit: 'IU/L', resultType: 'numeric', sampleType: 'serum', price: 320, sortOrder: 11, ranges: [{ gender: 'both', lowValue: 10, highValue: 65, displayText: '10 - 65 IU/L' }] },
  ],
  GLUCOSE: [
    { code: 'FRUCTOSAMINE', name: 'Serum Fructosamine', nameAr: 'فركتوزامين (متوسط السكر أسبوعين)', unit: 'umol/L', resultType: 'numeric', sampleType: 'serum', price: 140, sortOrder: 5, ranges: [{ gender: 'both', lowValue: 205, highValue: 285, displayText: '205 - 285 umol/L' }] },
  ],
  THYROID: [
    { code: 'GROWTH_HORMONE', name: 'Growth Hormone (GH / hGH)', nameAr: 'هرمون النمو (GH)', unit: 'ng/mL', resultType: 'numeric', sampleType: 'serum', price: 240, sortOrder: 13, ranges: [{ gender: 'both', lowValue: 0.06, highValue: 5.0, displayText: '0.06 - 5.0 ng/mL' }] },
    { code: 'IGF_1', name: 'IGF-1 (Somatomedin C)', nameAr: 'عامل النمو الشبيه بالأنسولين IGF-1', unit: 'ng/mL', resultType: 'numeric', sampleType: 'serum', price: 320, sortOrder: 14, ranges: [{ gender: 'both', lowValue: 80, highValue: 350, displayText: '80 - 350 ng/mL (Age-dependent)' }] },
    { code: 'PBI', name: 'Protein Bound Iodine (PBI)', nameAr: 'اليود المرتبط بالبروتين', unit: 'ug/dL', resultType: 'numeric', sampleType: 'serum', price: 150, sortOrder: 15, ranges: [{ gender: 'both', lowValue: 4.0, highValue: 8.0, displayText: '4.0 - 8.0 ug/dL' }] },
  ],
  FERTILITY: [
    { code: 'ESTRONE_E1', name: 'Estrone (E1)', nameAr: 'هرمون الإسترون (E1)', unit: 'pg/mL', resultType: 'numeric', sampleType: 'serum', price: 240, sortOrder: 14, ranges: [{ gender: 'female', lowValue: 17, highValue: 200, displayText: 'Follicular: 17-200 pg/mL' }] },
    { code: 'ESTRIOL_E3', name: 'Estriol (E3 - Unconjugated)', nameAr: 'هرمون الإستريول (E3 للحوامل)', unit: 'ng/mL', resultType: 'numeric', sampleType: 'serum', price: 240, sortOrder: 15, ranges: [{ gender: 'female', lowValue: 0, highValue: 25, displayText: 'Non-pregnant: < 2.0 ng/mL' }] },
  ],
  SUPRARENAL: [
    { code: 'CATECHOLAMINES_URINE', name: 'Catecholamines (24h Urine)', nameAr: 'الكاتيكولامينات في بول 24 ساعة', unit: 'ug/24h', resultType: 'numeric', sampleType: 'urine', price: 380, sortOrder: 10, ranges: [{ gender: 'both', lowValue: 0, highValue: 100, displayText: '< 100 ug/24h' }] },
    { code: 'ADRENALINE', name: 'Plasma Adrenaline (Epinephrine)', nameAr: 'هرمون الأدرينالين بالدم', unit: 'pg/mL', resultType: 'numeric', sampleType: 'plasma', price: 320, sortOrder: 11, ranges: [{ gender: 'both', lowValue: 0, highValue: 110, displayText: 'Supine: < 110 pg/mL' }] },
    { code: 'NORADRENALINE', name: 'Plasma Noradrenaline (Norepinephrine)', nameAr: 'هرمون النورأدرينالين بالدم', unit: 'pg/mL', resultType: 'numeric', sampleType: 'plasma', price: 320, sortOrder: 12, ranges: [{ gender: 'both', lowValue: 70, highValue: 750, displayText: 'Supine: 70 - 750 pg/mL' }] },
    { code: 'DOPAMINE_PLASMA', name: 'Plasma Dopamine', nameAr: 'الدوبامين في البلازما', unit: 'pg/mL', resultType: 'numeric', sampleType: 'plasma', price: 320, sortOrder: 13, ranges: [{ gender: 'both', lowValue: 0, highValue: 30, displayText: '< 30 pg/mL' }] },
    { code: 'METANEPHRINES_URINE', name: 'Metanephrines Fractionated (Urine)', nameAr: 'الميتانيفرين في البول', unit: 'ug/24h', resultType: 'numeric', sampleType: 'urine', price: 420, sortOrder: 14, ranges: [{ gender: 'both', lowValue: 50, highValue: 400, displayText: '50 - 400 ug/24h' }] },
  ],
  PANCREAS: [
    { code: 'INSULIN_180', name: 'Serum Insulin (180 Min)', nameAr: 'أنسولين بعد 3 ساعات', unit: 'uIU/mL', resultType: 'numeric', sampleType: 'serum', price: 150, sortOrder: 6, ranges: [{ gender: 'both', lowValue: 2.6, highValue: 25, displayText: '2.6 - 25.0 uIU/mL' }] },
    { code: 'GLUCAGON', name: 'Plasma Glucagon', nameAr: 'هرمون الجلوكاجون بالدم', unit: 'pg/mL', resultType: 'numeric', sampleType: 'plasma', price: 340, sortOrder: 7, ranges: [{ gender: 'both', lowValue: 50, highValue: 150, displayText: '50 - 150 pg/mL' }] },
  ],
  IRON: [
    { code: 'TRANSFERRIN', name: 'Serum Transferrin', nameAr: 'بروتين الترانسفيرين الناقل للحديد', unit: 'mg/dL', resultType: 'numeric', sampleType: 'serum', price: 180, sortOrder: 6, ranges: [{ gender: 'both', lowValue: 200, highValue: 360, displayText: '200 - 360 mg/dL' }] },
  ],
  SEROLOGY: [
    { code: 'WEIL_FELIX', name: 'Weil-Felix Test (Rickettsia)', nameAr: 'اختبار وايل فيلكس للتيفوس', unit: 'Titre', resultType: 'select', sampleType: 'serum', selectOptions: QUALITATIVE_NEG_POS, price: 120, sortOrder: 15, ranges: [{ gender: 'both', normalText: 'Negative', displayText: 'Negative (< 1:80)' }] },
    { code: 'PAUL_BUNNELL', name: 'Paul-Bunnell Test (Heterophile Ab)', nameAr: 'اختبار بول بونل (EBV)', unit: '', resultType: 'select', sampleType: 'serum', selectOptions: QUALITATIVE_NEG_POS, price: 130, sortOrder: 16, ranges: [{ gender: 'both', normalText: 'Negative', displayText: 'Negative' }] },
    { code: 'CHLAMYDIA_IGG', name: 'Chlamydia Trachomatis IgG', nameAr: 'أجسام مضادة للكلاميديا IgG', unit: '', resultType: 'select', sampleType: 'serum', selectOptions: REACTIVE_OPTIONS, price: 180, sortOrder: 17, ranges: [{ gender: 'both', normalText: 'Negative', displayText: 'Negative (< 0.9 Index)' }] },
    { code: 'CHLAMYDIA_IGM', name: 'Chlamydia Trachomatis IgM', nameAr: 'أجسام مضادة للكلاميديا IgM', unit: '', resultType: 'select', sampleType: 'serum', selectOptions: REACTIVE_OPTIONS, price: 180, sortOrder: 18, ranges: [{ gender: 'both', normalText: 'Negative', displayText: 'Negative (< 0.9 Index)' }] },
    { code: 'CHLAMYDIA_AG', name: 'Chlamydia Antigen', nameAr: 'مستضد الكلاميديا', unit: '', resultType: 'select', sampleType: 'swab', selectOptions: QUALITATIVE_NEG_POS, price: 180, sortOrder: 19, ranges: [{ gender: 'both', normalText: 'Negative', displayText: 'Negative' }] },
  ],
  TORCH: [
    { code: 'TOXO_IHA', name: 'Toxoplasma Total Antibodies (IHA)', nameAr: 'توكسوبلازما الكلي (IHA)', unit: 'Titre', resultType: 'select', sampleType: 'serum', selectOptions: QUALITATIVE_NEG_POS, price: 150, sortOrder: 11, ranges: [{ gender: 'both', normalText: 'Negative', displayText: 'Negative (< 1:64)' }] },
  ],
  HELICOBACTER: [
    { code: 'HP_BIOPSY', name: 'H. pylori Biopsy (Rapid Urease)', nameAr: 'اختبار جرثومة المعدة من العينة (Biopsy)', unit: '', resultType: 'select', sampleType: 'other', selectOptions: QUALITATIVE_NEG_POS, price: 160, sortOrder: 4, ranges: [{ gender: 'both', normalText: 'Negative', displayText: 'Negative' }] },
    { code: 'HP_IGA_SERUM', name: 'H. pylori IgA (Serum)', nameAr: 'أجسام مضادة لجرثومة المعدة IgA', unit: '', resultType: 'select', sampleType: 'serum', selectOptions: REACTIVE_OPTIONS, price: 150, sortOrder: 5, ranges: [{ gender: 'both', normalText: 'Negative', displayText: 'Negative' }] },
    { code: 'HP_TOTAL_AB', name: 'H. pylori Total Antibodies (Serum)', nameAr: 'أجسام مضادة لجرثومة المعدة (كلي)', unit: '', resultType: 'select', sampleType: 'serum', selectOptions: REACTIVE_OPTIONS, price: 130, sortOrder: 6, ranges: [{ gender: 'both', normalText: 'Negative', displayText: 'Negative' }] },
  ],
  BILH: [
    { code: 'BILH_AG_SERUM', name: 'Bilharzias Antigen (Serum)', nameAr: 'مستضد البلهارسيا في الدم', unit: '', resultType: 'select', sampleType: 'serum', selectOptions: QUALITATIVE_NEG_POS, price: 140, sortOrder: 4, ranges: [{ gender: 'both', normalText: 'Negative', displayText: 'Negative' }] },
    { code: 'BILH_AG_URINE', name: 'Bilharzias Antigen (Urine)', nameAr: 'مستضد البلهارسيا في البول', unit: '', resultType: 'select', sampleType: 'urine', selectOptions: QUALITATIVE_NEG_POS, price: 140, sortOrder: 5, ranges: [{ gender: 'both', normalText: 'Negative', displayText: 'Negative' }] },
  ],
  WIDAL: [
    { code: 'WIDAL_PC_H', name: 'Salmonella Paratyphi C (H)', nameAr: 'تيفود باراتيفي سي (H)', unit: 'Titre', resultType: 'select', sampleType: 'serum', selectOptions: QUALITATIVE_NEG_POS, price: 40, sortOrder: 7, ranges: [{ gender: 'both', normalText: 'Negative', displayText: 'Negative (< 1/80)' }] },
  ],
  RENALF: [
    { code: 'RENAL_UREA_BEFORE', name: 'Urea Before Dialysis', nameAr: 'بولينا قبل جلسة الغسيل', unit: 'mg/dL', resultType: 'numeric', sampleType: 'serum', price: 45, sortOrder: 7, ranges: [{ gender: 'both', lowValue: 15, highValue: 45, displayText: 'Pre-dialysis baseline' }] },
    { code: 'RENAL_UREA_AFTER', name: 'Urea After Dialysis', nameAr: 'بولينا بعد جلسة الغسيل', unit: 'mg/dL', resultType: 'numeric', sampleType: 'serum', price: 45, sortOrder: 8, ranges: [{ gender: 'both', lowValue: 15, highValue: 45, displayText: 'URR > 65% reduction target' }] },
    { code: 'RENAL_CA', name: 'Renal Failure Serum Calcium', nameAr: 'كالسيوم مرضى الفشل الكلوي', unit: 'mg/dL', resultType: 'numeric', sampleType: 'serum', price: 50, sortOrder: 9, ranges: [{ gender: 'both', lowValue: 8.4, highValue: 10.2, displayText: '8.4 - 10.2 mg/dL' }] },
    { code: 'CYSTATIN_C', name: 'Serum Cystatin C', nameAr: 'سيستاتين سي (كفاءة الكلى الدقيق)', unit: 'mg/L', resultType: 'numeric', sampleType: 'serum', price: 260, sortOrder: 10, ranges: [{ gender: 'both', lowValue: 0.55, highValue: 1.03, displayText: '0.55 - 1.03 mg/L' }] },
  ],
  SEMEN: [
    { code: 'ALPHA_GLUCOSIDASE_SEM', name: 'Alpha-Glucosidase in Semen', nameAr: 'إنزيم ألفا جلوكوزيداز في السائل المنوي', unit: 'mU/ejaculate', resultType: 'numeric', sampleType: 'semen', price: 240, sortOrder: 55, ranges: [{ gender: 'male', lowValue: 20, highValue: 120, displayText: '>= 20 mU / ejaculate' }] },
  ],
  CARDIAC: [
    { code: 'OSTEOCALCIN', name: 'Serum Osteocalcin', nameAr: 'أوستيوكالسين (بناء العظام)', unit: 'ng/mL', resultType: 'numeric', sampleType: 'serum', price: 260, sortOrder: 8, ranges: [{ gender: 'both', lowValue: 11, highValue: 48, displayText: '11 - 48 ng/mL' }] },
    { code: 'MYOGLOBIN', name: 'Serum Myoglobin', nameAr: 'ميوغلوبين بالدم', unit: 'ng/mL', resultType: 'numeric', sampleType: 'serum', price: 220, sortOrder: 9, ranges: [{ gender: 'both', lowValue: 25, highValue: 72, displayText: '25 - 72 ng/mL' }] },
  ],
  TUMORS: [
    { code: 'CA_72_4', name: 'CA 72-4 (Gastric Tumor Marker)', nameAr: 'دلالات أورام المعدة CA 72-4', unit: 'U/mL', resultType: 'numeric', sampleType: 'serum', price: 280, sortOrder: 11, ranges: [{ gender: 'both', lowValue: 0, highValue: 6.9, displayText: '< 6.9 U/mL' }] },
    { code: 'CYFRA_21_1', name: 'CYFRA 21-1 (Lung Tumor Marker)', nameAr: 'دلالات أورام الرئة CYFRA 21-1', unit: 'ng/mL', resultType: 'numeric', sampleType: 'serum', price: 300, sortOrder: 12, ranges: [{ gender: 'both', lowValue: 0, highValue: 3.3, displayText: '< 3.3 ng/mL' }] },
    { code: 'NSE', name: 'Neuron Specific Enolase (NSE)', nameAr: 'دلالة أورام NSE', unit: 'ng/mL', resultType: 'numeric', sampleType: 'serum', price: 300, sortOrder: 13, ranges: [{ gender: 'both', lowValue: 0, highValue: 16.3, displayText: '< 16.3 ng/mL' }] },
    { code: 'CHROMOGRANIN_A', name: 'Chromogranin A (CgA)', nameAr: 'دلالة الأورام العصبية الصماء CgA', unit: 'ng/mL', resultType: 'numeric', sampleType: 'serum', price: 380, sortOrder: 14, ranges: [{ gender: 'both', lowValue: 0, highValue: 100, displayText: '< 100 ng/mL' }] },
    { code: 'HE4', name: 'HE4 (Ovarian Marker / ROMA)', nameAr: 'دلالات أورام المبيض HE4', unit: 'pmol/L', resultType: 'numeric', sampleType: 'serum', price: 320, sortOrder: 15, ranges: [{ gender: 'female', lowValue: 0, highValue: 70, displayText: 'Premenopausal < 70 • Postmenopausal < 140 pmol/L' }] },
  ],
  VITAMINS: [
    { code: 'VIT_C', name: 'Vitamin C (Ascorbic Acid)', nameAr: 'فيتامين سي (C)', unit: 'mg/dL', resultType: 'numeric', sampleType: 'plasma', price: 240, sortOrder: 7, ranges: [{ gender: 'both', lowValue: 0.4, highValue: 2.0, displayText: '0.4 - 2.0 mg/dL' }] },
    { code: 'VIT_B6', name: 'Vitamin B6 (Pyridoxine)', nameAr: 'فيتامين B6', unit: 'ng/mL', resultType: 'numeric', sampleType: 'plasma', price: 280, sortOrder: 8, ranges: [{ gender: 'both', lowValue: 5.0, highValue: 50.0, displayText: '5.0 - 50.0 ng/mL' }] },
    { code: 'VIT_B1', name: 'Vitamin B1 (Thiamine)', nameAr: 'فيتامين B1', unit: 'nmol/L', resultType: 'numeric', sampleType: 'blood', price: 280, sortOrder: 9, ranges: [{ gender: 'both', lowValue: 70, highValue: 180, displayText: '70 - 180 nmol/L' }] },
  ],
};

async function ensureCategory(spec) {
  const existing = await prisma.testCategory.findUnique({ where: { code: spec.code } });
  if (existing) return existing;
  return prisma.testCategory.create({ data: { ...spec, isActive: true } });
}

async function upsertMissingTest(categoryId, spec) {
  const existing = await prisma.testDefinition.findUnique({
    where: { code: spec.code },
    include: { referenceRanges: true },
  });

  if (existing) {
    await prisma.testDefinition.update({
      where: { id: existing.id },
      data: {
        name: spec.name,
        nameAr: spec.nameAr,
        sampleType: spec.sampleType || existing.sampleType,
        isActive: true,
      },
    });
    return { status: 'updated', id: existing.id };
  }

  const created = await prisma.testDefinition.create({
    data: {
      categoryId,
      code: spec.code,
      name: spec.name,
      nameAr: spec.nameAr,
      unit: spec.unit || '',
      resultType: spec.resultType || 'numeric',
      sampleType: spec.sampleType || 'serum',
      selectOptions: spec.selectOptions || null,
      price: spec.price || 100,
      sortOrder: spec.sortOrder || 50,
      isActive: true,
    },
  });

  if (Array.isArray(spec.ranges) && spec.ranges.length > 0) {
    for (const r of spec.ranges) {
      await prisma.referenceRange.create({
        data: {
          testDefinitionId: created.id,
          gender: r.gender || 'both',
          ageMin: r.ageMin ?? 0,
          ageMax: r.ageMax ?? 120,
          ageUnit: r.ageUnit || 'years',
          lowValue: r.lowValue ?? null,
          highValue: r.highValue ?? null,
          criticalLow: r.criticalLow ?? null,
          criticalHigh: r.criticalHigh ?? null,
          normalText: r.normalText ?? null,
          displayText: r.displayText || '',
        },
      });
    }
  }

  return { status: 'created', id: created.id };
}

async function main() {
  console.log('Syncing complete RealLab catalog (18 Cultures + Missing MDF/INI Tests)...');

  let catsCreated = 0;
  for (const catSpec of NEW_CATEGORIES) {
    const before = await prisma.testCategory.findUnique({ where: { code: catSpec.code } });
    await ensureCategory(catSpec);
    if (!before) catsCreated++;
  }

  const allCats = await prisma.testCategory.findMany();
  const catByCode = new Map(allCats.map((c) => [c.code.toUpperCase(), c]));

  let testsCreated = 0;
  let testsUpdated = 0;

  // 1. Seed all 18 named cultures under CULTURE category
  const cultureCat = catByCode.get('CULTURE');
  if (cultureCat) {
    for (const c of CULTURE_TESTS) {
      const res = await upsertMissingTest(cultureCat.id, {
        ...c,
        unit: '',
        resultType: 'text',
        ranges: [{ gender: 'both', normalText: 'No growth', displayText: 'See Microbiology Report' }],
      });
      if (res.status === 'created') testsCreated++;
      else testsUpdated++;
    }
  }

  // 2. Seed all missing MDF & INI tests into existing + new categories
  for (const [catCode, items] of Object.entries(MISSING_TESTS_BY_CATEGORY)) {
    const cat = catByCode.get(catCode.toUpperCase());
    if (!cat) {
      console.warn(`Category ${catCode} not found, skipping.`);
      continue;
    }
    for (const spec of items) {
      const res = await upsertMissingTest(cat.id, spec);
      if (res.status === 'created') testsCreated++;
      else testsUpdated++;
    }
  }

  const [finalCats, finalDefs] = await Promise.all([
    prisma.testCategory.count(),
    prisma.testDefinition.count(),
  ]);

  console.log(
    `Done! Categories +${catsCreated} -> ${finalCats} total | Tests +${testsCreated} created, ${testsUpdated} updated -> ${finalDefs} total definitions.`
  );
}

main()
  .catch((e) => {
    console.error('Failed to seed complete RealLab catalog:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
