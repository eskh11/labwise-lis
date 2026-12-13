const crypto = require('crypto');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

function hashPasswordScrypt(plainPassword) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plainPassword, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

async function main() {
  console.log('Seeding El-Obour Lab (معمل مستشفي العبور)...');

  // 1. Lab Settings
  const settings = [
    { key: 'lab_name_en', value: 'El-Obour Hospital Laboratory', category: 'header' },
    { key: 'lab_name_ar', value: 'معمل مستشفي العبور للتحاليل الطبية', category: 'header' },
    { key: 'lab_address', value: 'El-Obour City, Cairo, Egypt', category: 'header' },
    { key: 'lab_phone', value: '+20 100 000 0000 / +20 120 000 0000', category: 'header' },
    { key: 'lab_email', value: 'info@elobourlab.com', category: 'header' },
    { key: 'lab_director', value: 'Dr. Lab Director', category: 'header' },
    { key: 'currency', value: 'EGP', category: 'billing' },
    { key: 'report_footer_notes', value: 'Tests performed with calibrated automated analyzers. Reference ranges are based on standard clinical guidelines.', category: 'footer' },
    { key: 'barcode_prefix', value: 'OBR', category: 'general' },
  ];

  for (const s of settings) {
    await prisma.labSetting.upsert({
      where: { key: s.key },
      update: { value: s.value, category: s.category },
      create: s,
    });
  }

  // 2. Users (hash passwords with scrypt at seed time; prefer LABWISE_SEED_*_PASSWORD env overrides)
  const usedFallbackDefaults =
    !process.env.LABWISE_SEED_ADMIN_PASSWORD ||
    !process.env.LABWISE_SEED_DOCTOR_PASSWORD ||
    !process.env.LABWISE_SEED_TECH_PASSWORD ||
    !process.env.LABWISE_SEED_RECEPTION_PASSWORD;

  const users = [
    {
      username: 'admin',
      password: hashPasswordScrypt(process.env.LABWISE_SEED_ADMIN_PASSWORD || 'admin123'),
      fullName: 'System Administrator',
      fullNameAr: 'مدير النظام',
      role: 'admin',
    },
    {
      username: 'doctor',
      password: hashPasswordScrypt(process.env.LABWISE_SEED_DOCTOR_PASSWORD || 'doctor123'),
      fullName: 'Dr. Consultant Pathologist',
      fullNameAr: 'د. استشاري التحاليل الطبية',
      role: 'doctor',
    },
    {
      username: 'tech',
      password: hashPasswordScrypt(process.env.LABWISE_SEED_TECH_PASSWORD || 'tech123'),
      fullName: 'Chief Medical Technologist',
      fullNameAr: 'أخصائي التحاليل الطبية',
      role: 'technician',
    },
    {
      username: 'reception',
      password: hashPasswordScrypt(process.env.LABWISE_SEED_RECEPTION_PASSWORD || 'rec123'),
      fullName: 'Receptionist',
      fullNameAr: 'موظف الاستقبال',
      role: 'receptionist',
    },
  ];

  if (usedFallbackDefaults) {
    console.warn('[SECURITY] Seeding fallback initial passwords. Rotate default passwords in Settings -> Security immediately.');
  }

  for (const u of users) {
    await prisma.user.upsert({
      where: { username: u.username },
      update: {
        fullName: u.fullName,
        fullNameAr: u.fullNameAr,
        role: u.role,
      },
      create: u,
    });
  }

  // 3. Test Categories & Definitions
  const categories = [
    // --- Hematology (Sysmex XN-550 & Celltac G MEK-9100) ---
    {
      code: 'CBC',
      name: 'Complete Blood Count (CBC)',
      nameAr: 'صورة دم كاملة',
      department: 'hematology',
      reportTitle: 'CBC',
      sortOrder: 1,
      tests: [
        { code: 'WBC', name: 'WBC (Total Leukocytic Count)', nameAr: 'كرات الدم البيضاء', unit: '×10³/µL', resultType: 'numeric', price: 10, refMale: [4.0, 11.0], refFemale: [4.0, 11.0] },
        { code: 'RBC', name: 'RBC (Red Blood Cell Count)', nameAr: 'كرات الدم الحمراء', unit: '×10⁶/µL', resultType: 'numeric', price: 10, refMale: [4.5, 5.9], refFemale: [4.0, 5.2] },
        { code: 'HGB', name: 'Hemoglobin (Hb)', nameAr: 'الهيموجلوبين', unit: 'g/dL', resultType: 'numeric', price: 10, refMale: [13.5, 17.5], refFemale: [12.0, 15.5] },
        { code: 'HCT', name: 'Hematocrit (PCV)', nameAr: 'الهيماتوكريت', unit: '%', resultType: 'numeric', price: 5, refMale: [41.0, 53.0], refFemale: [36.0, 46.0] },
        { code: 'MCV', name: 'MCV', nameAr: 'متوسط حجم الكرية', unit: 'fL', resultType: 'numeric', price: 5, refMale: [80.0, 100.0], refFemale: [80.0, 100.0] },
        { code: 'MCH', name: 'MCH', nameAr: 'متوسط هيموجلوبين الكرية', unit: 'pg', resultType: 'numeric', price: 5, refMale: [27.0, 33.0], refFemale: [27.0, 33.0] },
        { code: 'MCHC', name: 'MCHC', nameAr: 'تركيز هيموجلوبين الكرية', unit: 'g/dL', resultType: 'numeric', price: 5, refMale: [32.0, 36.0], refFemale: [32.0, 36.0] },
        { code: 'RDW_CV', name: 'RDW-CV', nameAr: 'معامل تباين كرات الدم الحمراء', unit: '%', resultType: 'numeric', price: 5, refMale: [11.5, 14.5], refFemale: [11.5, 14.5] },
        { code: 'PLT', name: 'Platelets Count', nameAr: 'الصفائح الدموية', unit: '×10³/µL', resultType: 'numeric', price: 10, refMale: [150, 450], refFemale: [150, 450] },
        { code: 'MPV', name: 'MPV', nameAr: 'متوسط حجم الصفائح', unit: 'fL', resultType: 'numeric', price: 5, refMale: [7.0, 11.0], refFemale: [7.0, 11.0] },
        { code: 'NEU_PCT', name: 'Neutrophils %', nameAr: 'العدلات %', unit: '%', resultType: 'numeric', price: 5, refMale: [40, 75], refFemale: [40, 75] },
        { code: 'LYM_PCT', name: 'Lymphocytes %', nameAr: 'الليمفاويات %', unit: '%', resultType: 'numeric', price: 5, refMale: [20, 45], refFemale: [20, 45] },
        { code: 'MON_PCT', name: 'Monocytes %', nameAr: 'وحيدات النواة %', unit: '%', resultType: 'numeric', price: 5, refMale: [2, 10], refFemale: [2, 10] },
        { code: 'EOS_PCT', name: 'Eosinophils %', nameAr: 'الحمضات %', unit: '%', resultType: 'numeric', price: 5, refMale: [1, 6], refFemale: [1, 6] },
        { code: 'BAS_PCT', name: 'Basophils %', nameAr: 'القاعديات %', unit: '%', resultType: 'numeric', price: 5, refMale: [0, 2], refFemale: [0, 2] },
        { code: 'CBC_COMMENT', name: 'Peripheral Smear & Comments', nameAr: 'ملاحظات وفحص الفيلم', unit: '', resultType: 'text', price: 0, defaultText: 'Normocytic normochromic RBCs. Adequate platelets and normal WBC morphology.' }
      ]
    },
    {
      code: 'ESR',
      name: 'Erythrocyte Sedimentation Rate (ESR)',
      nameAr: 'سرعة الترسيب',
      department: 'hematology',
      reportTitle: 'HEMATOLOGY REPORT',
      sortOrder: 2,
      tests: [
        { code: 'ESR_1ST', name: 'ESR (1st Hour)', nameAr: 'سرعة الترسيب (الساعة الأولى)', unit: 'mm/hr', resultType: 'numeric', price: 25, refMale: [0, 15], refFemale: [0, 20] },
        { code: 'ESR_2ND', name: 'ESR (2nd Hour)', nameAr: 'سرعة الترسيب (الساعة الثانية)', unit: 'mm/hr', resultType: 'numeric', price: 0, refMale: [0, 30], refFemale: [0, 35] }
      ]
    },
    {
      code: 'COAG',
      name: 'Coagulation Profile (PT, PTT, INR)',
      nameAr: 'تحاليل سيولة الدم',
      department: 'hematology',
      reportTitle: 'COAGULATION REPORT',
      sortOrder: 3,
      tests: [
        { code: 'PT_PATIENT', name: 'Prothrombin Time (PT)', nameAr: 'زمن البروثرومبين', unit: 'sec', resultType: 'numeric', price: 40, refMale: [11.0, 14.0], refFemale: [11.0, 14.0] },
        { code: 'PT_CONTROL', name: 'PT Control', nameAr: 'زمن العينة القياسية', unit: 'sec', resultType: 'numeric', price: 0, refMale: [11.0, 13.0], refFemale: [11.0, 13.0] },
        { code: 'PT_CONC', name: 'Prothrombin Concentration (PC)', nameAr: 'تركيز البروثرومبين', unit: '%', resultType: 'numeric', price: 0, refMale: [70, 100], refFemale: [70, 100] },
        { code: 'INR', name: 'INR', nameAr: 'النسبة المعيارية الدولية', unit: '', resultType: 'numeric', price: 0, refMale: [0.9, 1.2], refFemale: [0.9, 1.2] },
        { code: 'PTT', name: 'Partial Thromboplastin Time (aPTT)', nameAr: 'زمن الثرومبوبلاستين الجزئي', unit: 'sec', resultType: 'numeric', price: 40, refMale: [25.0, 38.0], refFemale: [25.0, 38.0] }
      ]
    },
    {
      code: 'ABO',
      name: 'Blood Group & Rh',
      nameAr: 'فصيلة الدم وعامل ريسوس',
      department: 'blood_bank',
      reportTitle: 'BLOOD BANK REPORT',
      sortOrder: 4,
      tests: [
        { code: 'BLOOD_GROUP', name: 'ABO Group', nameAr: 'فصيلة الدم', unit: '', resultType: 'select', selectOptions: JSON.stringify(['A', 'B', 'AB', 'O']), price: 30 },
        { code: 'RH_FACTOR', name: 'Rh(D) Factor', nameAr: 'عامل ريسوس', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Positive (+ve)', 'Negative (-ve)']), price: 0 }
      ]
    },
    // --- Biochemistry (Cobas c311 & Tosoh HbA1c) ---
    {
      code: 'GLUCOSE',
      name: 'Blood Glucose & Glycated Hemoglobin',
      nameAr: 'السكر التراكمي وسكر الدم',
      department: 'biochemistry',
      reportTitle: 'BIOCHEMISTRY REPORT',
      sortOrder: 5,
      tests: [
        { code: 'FBG', name: 'Fasting Blood Glucose', nameAr: 'سكر صائم', unit: 'mg/dL', resultType: 'numeric', price: 20, refMale: [70, 100], refFemale: [70, 100] },
        { code: 'PPBG', name: '2-Hours Postprandial Glucose', nameAr: 'سكر بعد الأكل بساعتين', unit: 'mg/dL', resultType: 'numeric', price: 20, refMale: [70, 140], refFemale: [70, 140] },
        { code: 'RBS', name: 'Random Blood Sugar', nameAr: 'سكر عشوائي', unit: 'mg/dL', resultType: 'numeric', price: 20, refMale: [70, 140], refFemale: [70, 140] },
        { code: 'HBA1C', name: 'HbA1c (Glycated Hemoglobin) [Tosoh]', nameAr: 'السكر التراكمي', unit: '%', resultType: 'numeric', price: 70, refMale: [4.0, 5.6], refFemale: [4.0, 5.6], defaultText: 'Pre-diabetic: 5.7 - 6.4%, Diabetic: >= 6.5%' }
      ]
    },
    {
      code: 'LIVER',
      name: 'Liver Function Tests (LFT)',
      nameAr: 'وظائف الكبد',
      department: 'biochemistry',
      reportTitle: 'BIOCHEMISTRY REPORT',
      sortOrder: 6,
      tests: [
        { code: 'ALT', name: 'ALT (SGPT) [Cobas c311]', nameAr: 'انزيم الكبد ALT', unit: 'U/L', resultType: 'numeric', price: 30, refMale: [0, 45], refFemale: [0, 35] },
        { code: 'AST', name: 'AST (SGOT) [Cobas c311]', nameAr: 'انزيم الكبد AST', unit: 'U/L', resultType: 'numeric', price: 30, refMale: [0, 40], refFemale: [0, 35] },
        { code: 'T_BIL', name: 'Total Bilirubin', nameAr: 'الصفراء الكلية', unit: 'mg/dL', resultType: 'numeric', price: 25, refMale: [0.2, 1.2], refFemale: [0.2, 1.2] },
        { code: 'D_BIL', name: 'Direct Bilirubin', nameAr: 'الصفراء المباشرة', unit: 'mg/dL', resultType: 'numeric', price: 25, refMale: [0.0, 0.3], refFemale: [0.0, 0.3] },
        { code: 'ALB', name: 'Albumin', nameAr: 'الزلال', unit: 'g/dL', resultType: 'numeric', price: 25, refMale: [3.5, 5.2], refFemale: [3.5, 5.2] },
        { code: 'T_PROT', name: 'Total Protein', nameAr: 'البروتين الكلي', unit: 'g/dL', resultType: 'numeric', price: 25, refMale: [6.4, 8.3], refFemale: [6.4, 8.3] },
        { code: 'ALP', name: 'Alkaline Phosphatase (ALP)', nameAr: 'الفوسفاتاز القلوي', unit: 'U/L', resultType: 'numeric', price: 30, refMale: [40, 130], refFemale: [35, 105] },
        { code: 'GGT', name: 'GGT', nameAr: 'جاما جلوتاميل ترانسفيريز', unit: 'U/L', resultType: 'numeric', price: 35, refMale: [10, 50], refFemale: [7, 32] }
      ]
    },
    {
      code: 'KIDNEY',
      name: 'Kidney Function Tests (KFT)',
      nameAr: 'وظائف الكلى',
      department: 'biochemistry',
      reportTitle: 'BIOCHEMISTRY REPORT',
      sortOrder: 7,
      tests: [
        { code: 'CREAT', name: 'Serum Creatinine [Cobas c311]', nameAr: 'الكرياتينين', unit: 'mg/dL', resultType: 'numeric', price: 30, refMale: [0.7, 1.3], refFemale: [0.6, 1.1] },
        { code: 'UREA', name: 'Blood Urea', nameAr: 'البولينا', unit: 'mg/dL', resultType: 'numeric', price: 30, refMale: [15, 45], refFemale: [15, 45] },
        { code: 'BUN', name: 'BUN (Blood Urea Nitrogen)', nameAr: 'نيتروجين اليوريا', unit: 'mg/dL', resultType: 'numeric', price: 0, refMale: [7, 20], refFemale: [7, 20] },
        { code: 'URIC', name: 'Uric Acid', nameAr: 'حمض اليوريك (النقرس)', unit: 'mg/dL', resultType: 'numeric', price: 25, refMale: [3.5, 7.2], refFemale: [2.6, 6.0] }
      ]
    },
    {
      code: 'LIPIDS',
      name: 'Lipid Profile',
      nameAr: 'دهون الدم الكلية',
      department: 'biochemistry',
      reportTitle: 'BIOCHEMISTRY REPORT',
      sortOrder: 8,
      tests: [
        { code: 'CHOL', name: 'Total Cholesterol [Cobas c311]', nameAr: 'الكوليسترول الكلي', unit: 'mg/dL', resultType: 'numeric', price: 30, refMale: [0, 200], refFemale: [0, 200] },
        { code: 'TRIG', name: 'Triglycerides', nameAr: 'الدهون الثلاثية', unit: 'mg/dL', resultType: 'numeric', price: 30, refMale: [0, 150], refFemale: [0, 150] },
        { code: 'HDL', name: 'HDL Cholesterol (Good)', nameAr: 'الكوليسترول عالي الكثافة (النافع)', unit: 'mg/dL', resultType: 'numeric', price: 30, refMale: [40, 60], refFemale: [50, 70] },
        { code: 'LDL', name: 'LDL Cholesterol (Bad)', nameAr: 'الكوليسترول منخفض الكثافة (الضار)', unit: 'mg/dL', resultType: 'numeric', price: 30, refMale: [0, 100], refFemale: [0, 100] },
        { code: 'VLDL', name: 'VLDL Cholesterol', nameAr: 'الكوليسترول منخفض الكثافة جدا', unit: 'mg/dL', resultType: 'numeric', price: 0, refMale: [5, 30], refFemale: [5, 30] }
      ]
    },
    {
      code: 'ELECTROLYTES',
      name: 'Serum Electrolytes',
      nameAr: 'أملاح ومعادن الدم',
      department: 'biochemistry',
      reportTitle: 'BIOCHEMISTRY REPORT',
      sortOrder: 9,
      tests: [
        { code: 'NA', name: 'Sodium (Na+) [Cobas c311 ISE]', nameAr: 'الصوديوم', unit: 'mmol/L', resultType: 'numeric', price: 35, refMale: [135, 148], refFemale: [135, 148] },
        { code: 'K', name: 'Potassium (K+) [Cobas c311 ISE]', nameAr: 'البوتاسيوم', unit: 'mmol/L', resultType: 'numeric', price: 35, refMale: [3.5, 5.1], refFemale: [3.5, 5.1] },
        { code: 'CL', name: 'Chloride (Cl-)', nameAr: 'الكلوريد', unit: 'mmol/L', resultType: 'numeric', price: 35, refMale: [96, 106], refFemale: [96, 106] },
        { code: 'CA_TOT', name: 'Total Calcium', nameAr: 'الكالسيوم الكلي', unit: 'mg/dL', resultType: 'numeric', price: 30, refMale: [8.5, 10.5], refFemale: [8.5, 10.5] },
        { code: 'CA_ION', name: 'Ionized Calcium', nameAr: 'الكالسيوم المتأين', unit: 'mmol/L', resultType: 'numeric', price: 40, refMale: [1.15, 1.33], refFemale: [1.15, 1.33] },
        { code: 'PHOS', name: 'Phosphorus (Inorganic)', nameAr: 'الفوسفور', unit: 'mg/dL', resultType: 'numeric', price: 25, refMale: [2.5, 4.5], refFemale: [2.5, 4.5] },
        { code: 'MG', name: 'Magnesium', nameAr: 'الماغنسيوم', unit: 'mg/dL', resultType: 'numeric', price: 30, refMale: [1.6, 2.6], refFemale: [1.6, 2.6] }
      ]
    },
    {
      code: 'CARDIAC',
      name: 'Cardiac Markers',
      nameAr: 'دلالات إنزيمات القلب',
      department: 'biochemistry',
      reportTitle: 'CARDIAC MARKERS REPORT',
      sortOrder: 10,
      tests: [
        { code: 'TROP_I', name: 'Troponin I (High Sensitive)', nameAr: 'التروبونين I عالي الحساسية', unit: 'ng/mL', resultType: 'numeric', price: 120, refMale: [0, 0.04], refFemale: [0, 0.04] },
        { code: 'CK_MB', name: 'CK-MB (Mass / Activity)', nameAr: 'إنزيم CK-MB', unit: 'U/L', resultType: 'numeric', price: 60, refMale: [0, 25], refFemale: [0, 25] },
        { code: 'LDH', name: 'LDH (Lactate Dehydrogenase)', nameAr: 'إنزيم LDH', unit: 'U/L', resultType: 'numeric', price: 35, refMale: [120, 240], refFemale: [120, 240] }
      ]
    },
    // --- Arterial Blood Gas (GEM Premier) ---
    {
      code: 'ABG',
      name: 'Arterial Blood Gas (ABG) [GEM Premier]',
      nameAr: 'غازات الدم الشرياني',
      department: 'biochemistry',
      reportTitle: 'BLOOD GAS REPORT',
      sortOrder: 11,
      tests: [
        { code: 'ABG_PH', name: 'pH', nameAr: 'درجة الحموضة pH', unit: '', resultType: 'numeric', price: 100, refMale: [7.35, 7.45], refFemale: [7.35, 7.45] },
        { code: 'ABG_PCO2', name: 'pCO2 (Partial Pressure CO2)', nameAr: 'ضغط ثاني أكسيد الكربون', unit: 'mmHg', resultType: 'numeric', price: 0, refMale: [35, 45], refFemale: [35, 45] },
        { code: 'ABG_PO2', name: 'pO2 (Partial Pressure O2)', nameAr: 'ضغط الأكسجين', unit: 'mmHg', resultType: 'numeric', price: 0, refMale: [80, 100], refFemale: [80, 100] },
        { code: 'ABG_HCO3', name: 'HCO3 (Bicarbonate)', nameAr: 'البيكربونات', unit: 'mmol/L', resultType: 'numeric', price: 0, refMale: [22, 26], refFemale: [22, 26] },
        { code: 'ABG_TCO2', name: 'Total CO2', nameAr: 'ثاني أكسيد الكربون الكلي', unit: 'mmol/L', resultType: 'numeric', price: 0, refMale: [23, 27], refFemale: [23, 27] },
        { code: 'ABG_BE', name: 'Base Excess (BE)', nameAr: 'زيادة القواعد', unit: 'mmol/L', resultType: 'numeric', price: 0, refMale: [-2, 2], refFemale: [-2, 2] },
        { code: 'ABG_SO2', name: 'sO2 (Oxygen Saturation)', nameAr: 'تشبع الأكسجين', unit: '%', resultType: 'numeric', price: 0, refMale: [95, 99], refFemale: [95, 99] }
      ]
    },
    // --- Immunoassay / Endocrinology (Cobas e411) ---
    {
      code: 'THYROID',
      name: 'Thyroid Function Panel [Cobas e411]',
      nameAr: 'وظائف الغدة الدرقية',
      department: 'endocrinology',
      reportTitle: 'ENDOCRINOLOGY REPORT',
      sortOrder: 12,
      tests: [
        { code: 'TSH', name: 'TSH (Thyroid Stimulating Hormone)', nameAr: 'الهرمون المحفز للدرقية TSH', unit: 'µIU/mL', resultType: 'numeric', price: 60, refMale: [0.27, 4.2], refFemale: [0.27, 4.2] },
        { code: 'FT3', name: 'Free T3 (FT3)', nameAr: 'هرمون FT3 الحر', unit: 'pg/mL', resultType: 'numeric', price: 60, refMale: [2.0, 4.4], refFemale: [2.0, 4.4] },
        { code: 'FT4', name: 'Free T4 (FT4)', nameAr: 'هرمون FT4 الحر', unit: 'ng/dL', resultType: 'numeric', price: 60, refMale: [0.93, 1.7], refFemale: [0.93, 1.7] },
        { code: 'TT3', name: 'Total T3', nameAr: 'هرمون T3 الكلي', unit: 'ng/dL', resultType: 'numeric', price: 50, refMale: [80, 200], refFemale: [80, 200] },
        { code: 'TT4', name: 'Total T4', nameAr: 'هرمون T4 الكلي', unit: 'µg/dL', resultType: 'numeric', price: 50, refMale: [5.1, 14.1], refFemale: [5.1, 14.1] }
      ]
    },
    {
      code: 'FERTILITY',
      name: 'Fertility & Reproductive Hormones [Cobas e411]',
      nameAr: 'هرمونات الخصوبة والتبويض',
      department: 'endocrinology',
      reportTitle: 'HORMONE PROFILE REPORT',
      sortOrder: 13,
      tests: [
        { code: 'FSH', name: 'FSH (Follicle Stimulating Hormone)', nameAr: 'هرمون FSH', unit: 'mIU/mL', resultType: 'numeric', price: 65, refMale: [1.5, 12.4], refFemale: [3.5, 12.5], defaultText: 'Follicular: 3.5-12.5, Mid-cycle: 4.7-21.5, Post-menopause: 25.8-134.8' },
        { code: 'LH', name: 'LH (Luteinizing Hormone)', nameAr: 'هرمون LH', unit: 'mIU/mL', resultType: 'numeric', price: 65, refMale: [1.7, 8.6], refFemale: [2.4, 12.6], defaultText: 'Follicular: 2.4-12.6, Ovulatory: 14.0-95.6, Post-menopause: 7.7-58.5' },
        { code: 'PRL', name: 'Prolactin (Milk Hormone)', nameAr: 'هرمون البرولاكتين (الحليب)', unit: 'ng/mL', resultType: 'numeric', price: 65, refMale: [4.0, 15.2], refFemale: [4.8, 23.3] },
        { code: 'PROG', name: 'Progesterone', nameAr: 'هرمون البروجسترون', unit: 'ng/mL', resultType: 'numeric', price: 70, refMale: [0.2, 1.4], refFemale: [0.2, 1.5], defaultText: 'Luteal phase: 1.7 - 27.0 ng/mL' },
        { code: 'E2', name: 'Estradiol (E2)', nameAr: 'هرمون الإستروجين E2', unit: 'pg/mL', resultType: 'numeric', price: 70, refMale: [11.3, 43.2], refFemale: [12.5, 166.0] },
        { code: 'TESTO', name: 'Total Testosterone', nameAr: 'هرمون الذكورة (التستوستيرون)', unit: 'ng/dL', resultType: 'numeric', price: 70, refMale: [249, 836], refFemale: [8.4, 48.1] },
        { code: 'BETA_HCG', name: 'Beta-HCG (Quantitative Pregnancy)', nameAr: 'تحليل الحمل الرقمي', unit: 'mIU/mL', resultType: 'numeric', price: 80, refMale: [0, 5], refFemale: [0, 5], defaultText: 'Non-pregnant: < 5 mIU/mL' }
      ]
    },
    {
      code: 'TUMORS',
      name: 'Tumor Markers [Cobas e411]',
      nameAr: 'دلالات الأورام',
      department: 'immunology',
      reportTitle: 'TUMOR MARKERS REPORT',
      sortOrder: 14,
      tests: [
        { code: 'PSA_TOT', name: 'Total PSA', nameAr: 'دلالات البروستاتا الكلية', unit: 'ng/mL', resultType: 'numeric', price: 70, refMale: [0, 4.0], refFemale: [0, 0] },
        { code: 'PSA_FREE', name: 'Free PSA', nameAr: 'دلالات البروستاتا الحرة', unit: 'ng/mL', resultType: 'numeric', price: 70, refMale: [0, 0.5], refFemale: [0, 0] },
        { code: 'CEA', name: 'CEA (Carcinoembryonic Antigen)', nameAr: 'دلالة القولون والجهاز الهضمي CEA', unit: 'ng/mL', resultType: 'numeric', price: 80, refMale: [0, 5.0], refFemale: [0, 5.0] },
        { code: 'AFP', name: 'AFP (Alpha Fetoprotein)', nameAr: 'دلالة أورام الكبد AFP', unit: 'ng/mL', resultType: 'numeric', price: 80, refMale: [0, 7.0], refFemale: [0, 7.0] },
        { code: 'CA_125', name: 'CA 125 (Ovarian)', nameAr: 'دلالة المبيض CA 125', unit: 'U/mL', resultType: 'numeric', price: 90, refMale: [0, 35], refFemale: [0, 35] },
        { code: 'CA_153', name: 'CA 15-3 (Breast)', nameAr: 'دلالة الثدي CA 15-3', unit: 'U/mL', resultType: 'numeric', price: 90, refMale: [0, 30], refFemale: [0, 30] },
        { code: 'CA_199', name: 'CA 19-9 (Pancreas/GI)', nameAr: 'دلالة البنكرياس CA 19-9', unit: 'U/mL', resultType: 'numeric', price: 90, refMale: [0, 37], refFemale: [0, 37] }
      ]
    },
    // --- Serology & Virology (Cobas e411 / Rapid) ---
    {
      code: 'HEPATITIS',
      name: 'Viral Hepatitis & Serology Panel',
      nameAr: 'الفيروسات الكبدية والمناعة',
      department: 'immunology',
      reportTitle: 'SEROLOGY & VIROLOGY REPORT',
      sortOrder: 15,
      tests: [
        { code: 'HBSAG', name: 'HBsAg (Hepatitis B Surface Antigen)', nameAr: 'فيروس بي السطحي', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Negative (Non-Reactive)', 'Positive (Reactive)']), price: 50, defaultText: 'Negative (Cut-off Index < 0.90)' },
        { code: 'HCV_AB', name: 'HCV Ab (Hepatitis C Antibodies)', nameAr: 'أجسام مضادة لفيروس سي', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Negative (Non-Reactive)', 'Positive (Reactive)']), price: 50, defaultText: 'Negative (Cut-off Index < 0.90)' },
        { code: 'HIV_AB', name: 'HIV 1/2 Ab & p24 Antigen (Combo)', nameAr: 'الإيدز HIV', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Negative (Non-Reactive)', 'Positive (Reactive)']), price: 70, defaultText: 'Negative' },
        { code: 'CRP_QUANT', name: 'CRP (C-Reactive Protein - Quantitative)', nameAr: 'بروتين سي التفاعلي كمي', unit: 'mg/L', resultType: 'numeric', price: 40, refMale: [0, 6.0], refFemale: [0, 6.0] },
        { code: 'ASO_TITRE', name: 'ASO Titre (Anti-Streptolysin O)', nameAr: 'الميكروب السبحي ASO', unit: 'IU/mL', resultType: 'numeric', price: 35, refMale: [0, 200], refFemale: [0, 200] },
        { code: 'RF', name: 'Rheumatoid Factor (RF)', nameAr: 'عامل الروماتويد', unit: 'IU/mL', resultType: 'numeric', price: 35, refMale: [0, 14], refFemale: [0, 14] }
      ]
    },
    // --- Microbiology / Clinical Microscopy ---
    {
      code: 'URINE',
      name: 'Complete Urine Analysis',
      nameAr: 'فحص البول الكامل',
      department: 'microbiology',
      reportTitle: 'URINALYSIS REPORT',
      sortOrder: 16,
      tests: [
        { code: 'U_COL', name: 'Color', nameAr: 'اللون', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Pale Yellow', 'Yellow', 'Amber Yellow', 'Reddish', 'Brownish']), price: 20 },
        { code: 'U_ASP', name: 'Aspect (Clarity)', nameAr: 'المظهر والشفافية', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Clear', 'Slightly Turbid', 'Turbid']), price: 0 },
        { code: 'U_SG', name: 'Specific Gravity', nameAr: 'الكثافة النوعية', unit: '', resultType: 'numeric', price: 0, refMale: [1.010, 1.025], refFemale: [1.010, 1.025] },
        { code: 'U_PH', name: 'pH Reaction', nameAr: 'الرقم الهيدروجيني', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Acidic (5.0)', 'Acidic (5.5)', 'Acidic (6.0)', 'Acidic (6.5)', 'Neutral (7.0)', 'Alkaline (7.5)', 'Alkaline (8.0)']), price: 0 },
        { code: 'U_ALB', name: 'Albumin (Protein)', nameAr: 'الزلال', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Nil (Absent)', 'Trace', '+ (+1)', '++ (+2)', '+++ (+3)', '++++ (+4)']), price: 0 },
        { code: 'U_GLU', name: 'Glucose (Sugar)', nameAr: 'السكر', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Nil (Absent)', 'Trace', '+ (+1)', '++ (+2)', '+++ (+3)', '++++ (+4)']), price: 0 },
        { code: 'U_ACET', name: 'Acetone (Ketones)', nameAr: 'الأسيتون', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Nil (Absent)', 'Trace', '+ (+1)', '++ (+2)', '+++ (+3)']), price: 0 },
        { code: 'U_BIL', name: 'Bilirubin', nameAr: 'الصفراء', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Nil (Absent)', '+ (+1)', '++ (+2)', '+++ (+3)']), price: 0 },
        { code: 'U_URO', name: 'Urobilinogen', nameAr: 'يوروبيلينوجين', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Normal', 'Increased']), price: 0 },
        { code: 'U_NIT', name: 'Nitrite', nameAr: 'النيتريت', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Negative', 'Positive']), price: 0 },
        { code: 'U_PUS', name: 'Pus Cells (WBCs)', nameAr: 'خلايا الصديد', unit: '/HPF', resultType: 'text', price: 0, defaultText: '2 - 4 /HPF' },
        { code: 'U_RBC', name: 'R.B.Cs', nameAr: 'كرات الدم الحمراء', unit: '/HPF', resultType: 'text', price: 0, defaultText: '0 - 2 /HPF' },
        { code: 'U_EPI', name: 'Epithelial Cells', nameAr: 'الخلايا الطلائية', unit: '/HPF', resultType: 'select', selectOptions: JSON.stringify(['Few', 'Moderate', 'Many', 'Nil']), price: 0 },
        { code: 'U_CRYS', name: 'Crystals', nameAr: 'البلورات والأملاح', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Nil', 'Calcium Oxalate (Few)', 'Calcium Oxalate (+)', 'Calcium Oxalate (++)', 'Uric Acid (Few)', 'Uric Acid (+)', 'Triple Phosphate (Few)', 'Amorphous Urates (+)']), price: 0 },
        { code: 'U_CAST', name: 'Casts', nameAr: 'السلندرات', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Nil', 'Hyaline Casts (Few)', 'Granular Casts (Few)']), price: 0 },
        { code: 'U_OTHER', name: 'Other Microscopic Findings', nameAr: 'ملاحظات أخرى', unit: '', resultType: 'text', price: 0, defaultText: 'No Ova, No Fungi, No Parasites detected.' }
      ]
    },
    {
      code: 'STOOL',
      name: 'Complete Stool Examination',
      nameAr: 'فحص البراز الكامل',
      department: 'microbiology',
      reportTitle: 'STOOL EXAMINATION REPORT',
      sortOrder: 17,
      tests: [
        { code: 'S_COL', name: 'Color', nameAr: 'اللون', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Brown', 'Dark Brown', 'Yellowish', 'Greenish', 'Clay', 'Black (Tarry)', 'Bloody']), price: 20 },
        { code: 'S_CONS', name: 'Consistency', nameAr: 'القوام', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Formed', 'Semi-formed', 'Soft', 'Loose', 'Watery']), price: 0 },
        { code: 'S_MUC', name: 'Mucus', nameAr: 'المخاط', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Absent (Nil)', 'Few (+)', 'Moderate (++)', 'Much (+++)']), price: 0 },
        { code: 'S_BLD', name: 'Gross Blood', nameAr: 'الدم الظاهري', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Negative (Absent)', 'Positive']), price: 0 },
        { code: 'S_PUS', name: 'Pus Cells (WBCs)', nameAr: 'خلايا الصديد', unit: '/HPF', resultType: 'text', price: 0, defaultText: '0 - 2 /HPF' },
        { code: 'S_RBC', name: 'R.B.Cs', nameAr: 'كرات الدم الحمراء', unit: '/HPF', resultType: 'text', price: 0, defaultText: '0 - 2 /HPF' },
        { code: 'S_PARAS', name: 'Parasites (Trophozoites / Cysts)', nameAr: 'الطفيليات والأطوار الحية والمتحوصلة', unit: '', resultType: 'select', selectOptions: JSON.stringify(['No Parasites Detected', 'Entamoeba histolytica (Cysts)', 'Entamoeba coli (Cysts)', 'Giardia lamblia (Cysts)', 'Giardia lamblia (Trophozoites)', 'Blastocystis hominis']), price: 0 },
        { code: 'S_HELM', name: 'Helminths (Ova / Larvae)', nameAr: 'البويضات والديدان', unit: '', resultType: 'select', selectOptions: JSON.stringify(['No Helminthes Ova Detected', 'Ascaris lumbricoides (Ova)', 'Ancylostoma duodenale (Ova)', 'Enterobius vermicularis (Ova)', 'Hymenolepis nana (Ova)', 'Schistosoma mansoni (Ova)', 'Taenia saginata (Ova)']), price: 0 },
        { code: 'S_FOOD', name: 'Undigested Food Particles', nameAr: 'بقايا طعام غير مهضوم', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Few', 'Moderate (+)', 'Many (++)']), price: 0 }
      ]
    },
    {
      code: 'SEMEN',
      name: 'Semen Analysis (WHO 5th Edition)',
      nameAr: 'تحليل السائل المنوي',
      department: 'microbiology',
      reportTitle: 'SEMINOGRAM REPORT',
      sortOrder: 18,
      tests: [
        { code: 'SEM_VOL', name: 'Volume', nameAr: 'الحجم', unit: 'mL', resultType: 'numeric', price: 50, refMale: [1.5, 6.0], refFemale: [0, 0] },
        { code: 'SEM_COL', name: 'Color & Appearance', nameAr: 'اللون والمظهر', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Greyish White', 'Opalescent', 'Yellowish']), price: 0 },
        { code: 'SEM_LIQ', name: 'Liquefaction Time', nameAr: 'زمن السيولة', unit: 'min', resultType: 'text', price: 0, defaultText: 'Within 30 minutes' },
        { code: 'SEM_VISC', name: 'Viscosity', nameAr: 'اللزوجة', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Normal', 'High (Viscid)', 'Low']), price: 0 },
        { code: 'SEM_PH', name: 'Reaction (pH)', nameAr: 'الرقم الهيدروجيني', unit: '', resultType: 'numeric', price: 0, refMale: [7.2, 8.0], refFemale: [0, 0] },
        { code: 'SEM_CONC', name: 'Sperm Concentration', nameAr: 'تركيز الحيوانات المنوية', unit: 'million/mL', resultType: 'numeric', price: 0, refMale: [15, 200], refFemale: [0, 0] },
        { code: 'SEM_TOT', name: 'Total Sperm Count', nameAr: 'العدد الكلي في القذفة', unit: 'million/ejac', resultType: 'numeric', price: 0, refMale: [39, 500], refFemale: [0, 0] },
        { code: 'SEM_PR', name: 'Progressive Motility (PR %)', nameAr: 'الحركة التقدمية %', unit: '%', resultType: 'numeric', price: 0, refMale: [32, 100], refFemale: [0, 0] },
        { code: 'SEM_NP', name: 'Non-Progressive Motility (NP %)', nameAr: 'الحركة الموضعية %', unit: '%', resultType: 'numeric', price: 0, refMale: [0, 20], refFemale: [0, 0] },
        { code: 'SEM_IM', name: 'Immotile Sperm (IM %)', nameAr: 'عديمة الحركة %', unit: '%', resultType: 'numeric', price: 0, refMale: [0, 40], refFemale: [0, 0] },
        { code: 'SEM_NORM', name: 'Normal Morphology Forms %', nameAr: 'الأشكال الطبيعية %', unit: '%', resultType: 'numeric', price: 0, refMale: [4, 100], refFemale: [0, 0] },
        { code: 'SEM_ABN', name: 'Abnormal Forms %', nameAr: 'الأشكال غير الطبيعية %', unit: '%', resultType: 'numeric', price: 0, refMale: [0, 96], refFemale: [0, 0] },
        { code: 'SEM_PUS', name: 'Pus Cells (Leukocytes)', nameAr: 'خلايا الصديد', unit: '/HPF', resultType: 'text', price: 0, defaultText: '2 - 4 /HPF (Less than 1 million/mL)' }
      ]
    },
    // --- Culture & Sensitivity ---
    {
      code: 'CULTURE',
      name: 'Culture & Antibiotic Sensitivity Test',
      nameAr: 'مزرعة وميكروبيولوجي واختبار حساسية المضادات',
      department: 'microbiology',
      reportTitle: 'CULTURE & ANTIMICROBIAL SENSITIVITY REPORT',
      sortOrder: 19,
      tests: [
        { code: 'CULT_SPEC', name: 'Specimen Type', nameAr: 'نوع العينة', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Urine', 'Blood', 'Pus / Wound Swab', 'Sputum', 'Throat Swab', 'Stool', 'CSF', 'Ear Swab', 'High Vaginal Swab']), price: 120 },
        { code: 'CULT_GROWTH', name: 'Growth Status', nameAr: 'حالة النمو', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Significant Growth (Pure Isolated Organism)', 'No Bacterial Growth after 48 hrs incubation', 'Mixed Contaminant Growth']), price: 0 },
        { code: 'CULT_ORG', name: 'Isolated Pathogen', nameAr: 'الميكروب المعزول', unit: '', resultType: 'text', price: 0, defaultText: 'Escherichia coli (E. coli)' },
        { code: 'CULT_COUNT', name: 'Colony Count', nameAr: 'العدد البكتيري', unit: 'CFU/mL', resultType: 'text', price: 0, defaultText: '> 100,000 CFU/mL' },
        { code: 'CULT_RESULTS', name: 'Antibiogram (Sensitivities)', nameAr: 'جدول حساسية المضادات الحيوية', unit: '', resultType: 'text', price: 0, defaultText: 'See detailed Antibiotic Susceptibility panel' }
      ]
    }
  ];

  for (const cat of categories) {
    const createdCat = await prisma.testCategory.upsert({
      where: { code: cat.code },
      update: {
        name: cat.name,
        nameAr: cat.nameAr,
        department: cat.department,
        reportTitle: cat.reportTitle,
        sortOrder: cat.sortOrder,
      },
      create: {
        code: cat.code,
        name: cat.name,
        nameAr: cat.nameAr,
        department: cat.department,
        reportTitle: cat.reportTitle,
        sortOrder: cat.sortOrder,
      },
    });

    for (let i = 0; i < cat.tests.length; i++) {
      const t = cat.tests[i];
      const createdTest = await prisma.testDefinition.upsert({
        where: { code: t.code },
        update: {
          categoryId: createdCat.id,
          name: t.name,
          nameAr: t.nameAr,
          unit: t.unit || '',
          resultType: t.resultType,
          selectOptions: t.selectOptions || null,
          defaultValues: t.defaultText || null,
          price: t.price || 0,
          sortOrder: i + 1,
        },
        create: {
          categoryId: createdCat.id,
          code: t.code,
          name: t.name,
          nameAr: t.nameAr,
          unit: t.unit || '',
          resultType: t.resultType,
          selectOptions: t.selectOptions || null,
          defaultValues: t.defaultText || null,
          price: t.price || 0,
          sortOrder: i + 1,
        },
      });

      // Reference ranges
      if (t.refMale) {
        await prisma.referenceRange.create({
          data: {
            testDefinitionId: createdTest.id,
            gender: 'male',
            lowValue: t.refMale[0],
            highValue: t.refMale[1],
            displayText: `${t.refMale[0]} - ${t.refMale[1]} ${t.unit || ''}`.trim(),
          },
        });
      }
      if (t.refFemale) {
        await prisma.referenceRange.create({
          data: {
            testDefinitionId: createdTest.id,
            gender: 'female',
            lowValue: t.refFemale[0],
            highValue: t.refFemale[1],
            displayText: `${t.refFemale[0]} - ${t.refFemale[1]} ${t.unit || ''}`.trim(),
          },
        });
      }
    }
  }

  // 4. Seed a Sample Patient & Referral Doctors
  const doctor = await prisma.referralDoctor.create({
    data: {
      name: 'Dr. Ahmed Mostafa',
      nameAr: 'د. أحمد مصطفى',
      specialty: 'Internal Medicine',
      phone: '+20 111 222 3333',
      discountPercent: 10,
    },
  });

  const patient = await prisma.patient.create({
    data: {
      patientCode: 'P-1001',
      name: 'Mohamed Mahmoud Ali',
      nameAr: 'محمد محمود علي',
      ageYears: 38,
      gender: 'male',
      phone: '01012345678',
      nationalId: '28601010101234',
      bloodGroup: 'A+',
      notes: 'Routine executive health checkup',
    },
  });

  console.log('Seed completed successfully for El-Obour Lab!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
