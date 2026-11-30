const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seedCustomPanels() {
  console.log('Seeding Custom Test Panels...');

  // Get categories to grab their actual IDs
  const categories = await prisma.testCategory.findMany();
  const catMap = {};
  categories.forEach((c) => {
    catMap[c.code] = c.id;
  });

  const panels = [
    {
      name: 'Oncology Routine Profile',
      nameAr: 'باقة روتين الأورام (ALT, AST, Creatinine, Urea)',
      department: 'الأورام (Oncology)',
      categoryCodes: ['LIVER', 'KIDNEY'],
      testCodes: ['ALT', 'AST', 'CREAT', 'UREA'],
      sortOrder: 1,
    },
    {
      name: 'Pre-Operative / Surgical Admission',
      nameAr: 'باقة دخول عمليات وجراحة (تحضير جراحي)',
      department: 'الجراحة والعمليات (Surgery)',
      categoryCodes: ['CBC', 'COAG', 'HEPATITIS', 'GLUCOSE', 'KIDNEY'],
      testCodes: ['CBC', 'PT_PATIENT', 'INR', 'HBSAG', 'HCV_AB', 'RBS', 'CREAT'],
      sortOrder: 2,
    },
    {
      name: 'Hepato-Renal Screening Profile',
      nameAr: 'فحص كبدي وكلوي شامل (Liver & Kidney)',
      department: 'الباطنة العامة (Internal Medicine)',
      categoryCodes: ['LIVER', 'KIDNEY'],
      testCodes: ['ALT', 'AST', 'T_BIL', 'ALB', 'UREA', 'CREAT'],
      sortOrder: 3,
    },
    {
      name: 'Comprehensive Diabetic Health Panel',
      nameAr: 'باقة متابعة السكر ومضاعفاته (Diabetic Panel)',
      department: 'الغدد والسكر (Endocrinology)',
      categoryCodes: ['GLUCOSE', 'KIDNEY', 'LIPIDS', 'URINE'],
      testCodes: ['FBG', 'HBA1C', 'CREAT', 'CHOL', 'TRIG', 'U_ALB'],
      sortOrder: 4,
    },
    {
      name: 'Complete Lipid & Cardiovascular Risk',
      nameAr: 'باقة دهون وكولسترول متكاملة (Lipid Profile)',
      department: 'القلب والأوعية (Cardiology)',
      categoryCodes: ['LIPIDS'],
      testCodes: ['CHOL', 'TRIG', 'HDL', 'LDL', 'VLDL'],
      sortOrder: 5,
    },
    {
      name: 'Emergency / ICU Stat Panel',
      nameAr: 'باقة الطوارئ والعناية المركزة الحيوية (Stat ICU)',
      department: 'الطوارئ والعناية (ER & ICU)',
      categoryCodes: ['CBC', 'ELECTROLYTES', 'ABG', 'CARDIAC', 'KIDNEY'],
      testCodes: ['CBC', 'NA', 'K', 'ABG_PH', 'TROP_I', 'CREAT'],
      sortOrder: 6,
    },
    {
      name: 'Anemia & Iron Deficiency Workup',
      nameAr: 'باقة تشخيص الأنيميا وفقر الدم (Anemia Panel)',
      department: 'أمراض الدم (Hematology)',
      categoryCodes: ['CBC', 'IRON'],
      testCodes: ['CBC', 'IRON_SERUM', 'FERRITIN', 'TIBC'],
      sortOrder: 7,
    },
  ];

  for (const p of panels) {
    const validCatIds = p.categoryCodes
      .map((code) => catMap[code])
      .filter(Boolean);

    const slug = p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    await prisma.customTestPanel.upsert({
      where: { id: `panel-${slug}` },
      update: {
        name: p.name,
        nameAr: p.nameAr,
        department: p.department,
        categoryIds: JSON.stringify(validCatIds),
        testCodes: JSON.stringify(p.testCodes),
        sortOrder: p.sortOrder,
      },
      create: {
        id: `panel-${slug}`,
        name: p.name,
        nameAr: p.nameAr,
        department: p.department,
        categoryIds: JSON.stringify(validCatIds),
        testCodes: JSON.stringify(p.testCodes),
        sortOrder: p.sortOrder,
      },
    });
  }

  console.log(`✅ Seeded ${panels.length} custom test panels!`);
}

seedCustomPanels()
  .catch((e) => {
    console.error('Error seeding panels:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
