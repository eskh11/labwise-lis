const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const VIROLOGY_OPTIONS = JSON.stringify([
  'Negative',
  'Positive',
  'Weak Positive',
  'Strong Positive',
  'Reactive',
  'Non-reactive',
  'Equivocal',
]);

const QUALITATIVE_PLUS_OPTIONS = JSON.stringify([
  'Negative',
  'Positive',
  'Weak Positive',
  'Strong Positive',
]);

const TORCH_OPTIONS = JSON.stringify([
  'Negative',
  'Positive',
  'Weak Positive',
  'Strong Positive',
  'Equivocal',
  'Reactive',
  'Non-reactive',
]);

const WIDAL_OPTIONS = JSON.stringify([
  'Negative',
  'Positive',
  'Weak Positive',
  'Strong Positive',
]);

const SEROLOGY_REACTIVE_OPTIONS = JSON.stringify([
  'Non-reactive',
  'Reactive',
  'Negative',
  'Positive',
  'Weak Positive',
  'Strong Positive',
]);

async function upsertCategory(spec) {
  const existing = await prisma.testCategory.findUnique({
    where: { code: spec.code },
  });
  if (existing) return existing;
  return prisma.testCategory.create({ data: spec });
}

async function upsertTest(catId, spec) {
  const existing = await prisma.testDefinition.findUnique({
    where: { code: spec.code },
    include: { referenceRanges: true },
  });

  if (existing) {
    const updated = await prisma.testDefinition.update({
      where: { id: existing.id },
      data: {
        resultType: spec.resultType ?? existing.resultType,
        selectOptions: spec.selectOptions ?? existing.selectOptions,
        defaultValues:
          spec.defaultValues !== undefined ? spec.defaultValues : existing.defaultValues,
        unit: spec.unit !== undefined ? spec.unit : existing.unit,
      },
    });
    return updated;
  }

  const created = await prisma.testDefinition.create({
    data: {
      categoryId: catId,
      code: spec.code,
      name: spec.name,
      nameAr: spec.nameAr,
      unit: spec.unit ?? null,
      resultType: spec.resultType || 'select',
      sampleType: spec.sampleType || 'serum',
      selectOptions: spec.selectOptions ?? null,
      defaultValues: spec.defaultValues ?? null,
      price: spec.price ?? 50,
      sortOrder: spec.sortOrder ?? 50,
    },
  });

  if (spec.normalText) {
    await prisma.referenceRange.create({
      data: {
        testDefinitionId: created.id,
        gender: 'both',
        ageMin: 0,
        ageMax: 120,
        ageUnit: 'years',
        normalText: spec.normalText,
        displayText: spec.normalText,
      },
    });
  }

  return created;
}

async function main() {
  console.log('Applying RealLab test option, qualitative+numeric, and default upgrades...');

  // 1. Update Virology (HEPATITIS) tests with full RealLab options (Negative, Positive, Weak Positive, Strong Positive, Reactive, Non-reactive, Equivocal)
  const virologySelectCodes = [
    'HBSAG',
    'HCV_AB',
    'HIV_AB',
    'HAV_IGM',
    'HAV_IGG',
    'HBEAG',
    'HBEAB',
    'HBC_IGM',
    'HBC_IGG',
  ];
  for (const code of virologySelectCodes) {
    await prisma.testDefinition.updateMany({
      where: { code },
      data: {
        resultType: 'select',
        selectOptions: VIROLOGY_OPTIONS,
        defaultValues: 'Negative',
      },
    });
  }

  // Also ensure HBSAB has qualitative+numeric flexibility while keeping mIU/mL unit
  await prisma.testDefinition.updateMany({
    where: { code: 'HBSAB' },
    data: {
      selectOptions: VIROLOGY_OPTIONS,
      defaultValues: 'Negative',
    },
  });

  // 2. Update TORCH markers to support full RealLab qualitative + index/titer entry
  const torchCodes = [
    'TOXO_IGM',
    'TOXO_IGG',
    'RUBELLA_IGM',
    'RUBELLA_IGG',
    'CMV_IGM',
    'CMV_IGG',
    'HSV1_IGM',
    'HSV1_IGG',
    'HSV2_IGM',
    'HSV2_IGG',
  ];
  for (const code of torchCodes) {
    const isIggQuant = ['TOXO_IGG', 'RUBELLA_IGG', 'CMV_IGG'].includes(code);
    await prisma.testDefinition.updateMany({
      where: { code },
      data: {
        ...(isIggQuant ? {} : { resultType: 'select' }),
        selectOptions: TORCH_OPTIONS,
        defaultValues: 'Negative',
      },
    });
  }

  // 3. Convert WIDAL, BRUCELLA, BILH, HELICOBACTER to structured select + titer/value
  for (const code of [
    'WIDAL_TO',
    'WIDAL_TH',
    'WIDAL_PA_O',
    'WIDAL_PA_H',
    'WIDAL_PB_O',
    'WIDAL_PB_H',
    'BRUCELLA_MELITENSIS',
    'BRUCELLA_ABORTUS',
    'BILH_MANSONI_AB',
    'BILH_HAEMATOBIUM_AB',
  ]) {
    await prisma.testDefinition.updateMany({
      where: { code },
      data: {
        resultType: 'select',
        selectOptions: WIDAL_OPTIONS,
        defaultValues: 'Negative',
      },
    });
  }

  await prisma.testDefinition.updateMany({
    where: { code: 'HP_AG_STOOL' },
    data: {
      resultType: 'select',
      selectOptions: QUALITATIVE_PLUS_OPTIONS,
      defaultValues: 'Negative',
    },
  });
  await prisma.testDefinition.updateMany({
    where: { code: 'HP_IGM_BLOOD' },
    data: {
      resultType: 'select',
      selectOptions: QUALITATIVE_PLUS_OPTIONS,
      defaultValues: 'Negative',
    },
  });
  await prisma.testDefinition.updateMany({
    where: { code: 'HP_IGG_BLOOD' },
    data: {
      selectOptions: QUALITATIVE_PLUS_OPTIONS,
      defaultValues: 'Negative',
    },
  });

  // 4. Update SEROLOGY & ABUSE & CROSS options to include Weak/Strong Positive & Reactive/Non-reactive
  for (const code of ['VDRL', 'RPR', 'TPHA']) {
    await prisma.testDefinition.updateMany({
      where: { code },
      data: {
        resultType: 'select',
        selectOptions: SEROLOGY_REACTIVE_OPTIONS,
        defaultValues: 'Non-reactive',
      },
    });
  }
  for (const code of ['MONOSPOT', 'EBV_IGM', 'EBV_IGG', 'HYDATID_AB', 'ROTA_AG']) {
    await prisma.testDefinition.updateMany({
      where: { code },
      data: {
        resultType: 'select',
        selectOptions: QUALITATIVE_PLUS_OPTIONS,
        defaultValues: 'Negative',
      },
    });
  }
  await prisma.testDefinition.updateMany({
    where: {
      code: {
        in: [
          'ABUSE_THC',
          'ABUSE_TRAMADOL',
          'ABUSE_OPIATES',
          'ABUSE_BENZO',
          'ABUSE_BARBITURATES',
          'ABUSE_AMPHETAMINE',
        ],
      },
    },
    data: {
      resultType: 'select',
      selectOptions: QUALITATIVE_PLUS_OPTIONS,
      defaultValues: 'Negative',
    },
  });

  // 5. PT Control default = 13 (matching lab's calibrated reagent control)
  await prisma.testDefinition.updateMany({
    where: { code: 'PT_CONTROL' },
    data: { defaultValues: '13' },
  });

  // 6. Ensure PREGNANCY qualitative tests & Qualitative Latex Serology tests (from RealLab PREGNANCY.ini & CRP.ini) exist
  const pregCat = await upsertCategory({
    code: 'PREGNANCY',
    name: 'Pregnancy Tests (Qualitative)',
    nameAr: 'اختبارات الحمل النوعية (دم / بول)',
    department: 'endocrinology',
    reportTitle: 'PREGNANCY TEST REPORT',
    sortOrder: 15,
  });

  await upsertTest(pregCat.id, {
    code: 'PREG_SERUM',
    name: 'Pregnancy Test in Serum',
    nameAr: 'اختبار الحمل في الدم',
    resultType: 'select',
    sampleType: 'serum',
    selectOptions: QUALITATIVE_PLUS_OPTIONS,
    defaultValues: 'Negative',
    normalText: 'Negative',
    price: 40,
    sortOrder: 1,
  });

  await upsertTest(pregCat.id, {
    code: 'PREG_URINE',
    name: 'Pregnancy Test in Urine',
    nameAr: 'اختبار الحمل في البول',
    resultType: 'select',
    sampleType: 'urine',
    selectOptions: QUALITATIVE_PLUS_OPTIONS,
    defaultValues: 'Negative',
    normalText: 'Negative',
    price: 30,
    sortOrder: 2,
  });

  const serologyCat = await prisma.testCategory.findUnique({ where: { code: 'SEROLOGY' } });
  if (serologyCat) {
    await upsertTest(serologyCat.id, {
      code: 'CRP_LATEX',
      name: 'CRP (Latex Agglutination / Qualitative)',
      nameAr: 'بروتين سي التفاعلي (لاتكس نوعي)',
      resultType: 'select',
      sampleType: 'serum',
      selectOptions: QUALITATIVE_PLUS_OPTIONS,
      defaultValues: 'Negative',
      normalText: 'Negative (< 6 mg/L)',
      price: 45,
      sortOrder: 11,
    });
    await upsertTest(serologyCat.id, {
      code: 'RF_LATEX',
      name: 'Rheumatoid Factor (Latex / Qualitative)',
      nameAr: 'عامل الروماتويد (لاتكس نوعي)',
      resultType: 'select',
      sampleType: 'serum',
      selectOptions: QUALITATIVE_PLUS_OPTIONS,
      defaultValues: 'Negative',
      normalText: 'Negative (< 1/12)',
      price: 45,
      sortOrder: 12,
    });
    await upsertTest(serologyCat.id, {
      code: 'ASO_LATEX',
      name: 'ASO (Latex Agglutination / Qualitative)',
      nameAr: 'ميكروب سبحي (لاتكس نوعي)',
      resultType: 'select',
      sampleType: 'serum',
      selectOptions: QUALITATIVE_PLUS_OPTIONS,
      defaultValues: 'Negative',
      normalText: 'Negative (< 200 IU/mL)',
      price: 45,
      sortOrder: 13,
    });
    await upsertTest(serologyCat.id, {
      code: 'ROSE_WAALER',
      name: 'Rose Waaler Test',
      nameAr: 'اختبار روز والر للروماتويد',
      resultType: 'select',
      sampleType: 'serum',
      selectOptions: QUALITATIVE_PLUS_OPTIONS,
      defaultValues: 'Negative',
      normalText: 'Negative',
      price: 50,
      sortOrder: 14,
    });
  }

  // 7. Ensure PT Control lab settings defaults exist if not yet set
  for (const s of [
    { key: 'pt_control_default', value: '13', category: 'clinical' },
    { key: 'pt_isi_default', value: '1.0', category: 'clinical' },
  ]) {
    const existingSetting = await prisma.labSetting.findUnique({ where: { key: s.key } });
    if (!existingSetting) {
      await prisma.labSetting.create({ data: s });
    }
  }

  console.log('✅ RealLab catalog upgrades applied successfully!');
}

main()
  .catch((e) => {
    console.error('❌ RealLab upgrade failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
