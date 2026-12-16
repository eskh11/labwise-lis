import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const presetsPath = path.join(process.cwd(), 'src', 'data', 'reallabCulturePresets.json');
  const presets = JSON.parse(fs.readFileSync(presetsPath, 'utf8'));

  console.log('1. Seeding AntibioticMaster (95)...');
  for (const item of presets.masterAntibiotics) {
    await prisma.antibioticMaster.upsert({
      where: { symbol: item.symbol },
      update: { scientificName: item.scientificName },
      create: { symbol: item.symbol, scientificName: item.scientificName },
    });
  }

  console.log('2. Seeding CultureAntibiotic (612 across 17 cultures)...');
  for (const row of presets.cultureAntibiotics) {
    await prisma.cultureAntibiotic.upsert({
      where: {
        cultureCode_scientificName: {
          cultureCode: row.cultureCode,
          scientificName: row.scientificName,
        },
      },
      update: {
        cultureName: row.cultureName,
        antiNum: row.antiNum,
        symbol: row.symbol,
        sensitivityThreshold: row.sensitivityThreshold,
        unit: row.unit,
        allowPregnant: row.allowPregnant,
        allowChildren: row.allowChildren,
        commercialNamesJson: JSON.stringify(row.commercialNames || []),
      },
      create: {
        cultureCode: row.cultureCode,
        cultureName: row.cultureName,
        antiNum: row.antiNum,
        symbol: row.symbol,
        scientificName: row.scientificName,
        sensitivityThreshold: row.sensitivityThreshold,
        unit: row.unit,
        allowPregnant: row.allowPregnant,
        allowChildren: row.allowChildren,
        commercialNamesJson: JSON.stringify(row.commercialNames || []),
      },
    });
  }

  console.log('3. Seeding RealLab Clinical Interpretations...');
  const widalInterpretation = [
    'Interpretation of Widal test :',
    'The test is only of diagnostic value starting from the end of the first week of fever.',
    "Early antibiotic treatment reduces antigenic mass and may abort agglutinins' titre (False negative reaction).",
    'Widal reaction is presumptive and NOT distinctive for enteric fever.',
    'ONLY culture and isolation of Salmonella is diagnostic for enteric fever.',
    '',
    'Cross reactions and false-positive results (Anamnestic reaction) can be associated with other clinical conditions e.g. autoimmune disease, some viral infections, infection with other Enterobacteriaceae, brucellosis, tularemia, typhus ... etc.',
    '',
    'Test results should be interpreted on base of the above-mentioned points.',
    'Past vaccination with TAB causes an elevated anti-H agglutinin titre that persists for years.',
  ].join('\n');

  const bilhInterpretation = [
    'Diagnostic Significance For Bilharzias Test:',
    'Diagnostically significant titers are present in the case of serum dilutions of 1/160 or higher.',
    'Mean serum titers of persons suffering from Schistosomiasis are between 1/256 to 1/1024.',
    'Low positive serum titers up to 1 / 640 should only be assessed together with the positive result of second diagnostic method.',
  ].join('\n');

  const ptInterpretation =
    'In patients undergoing oral anticoagulant therapy (Coumarin / Warfarin / Coumadin) due to mechanical heart valves, the therapeutic ranges recommended by experts: INR 2.5 - 3.5';

  const semenAzoInterpretation =
    'Three successive semen samples are recommended whenever no spermatozoa are detected after complete sediment centrifugation.';

  await prisma.testCategory.updateMany({
    where: { code: 'WIDAL' },
    data: { interpretation: widalInterpretation },
  });
  await prisma.testCategory.updateMany({
    where: { code: 'BILH' },
    data: { interpretation: bilhInterpretation },
  });
  await prisma.testDefinition.updateMany({
    where: { code: 'PT_PATIENT' },
    data: { interpretation: ptInterpretation },
  });
  await prisma.testCategory.updateMany({
    where: { code: { in: ['SEMEN', 'SEMEN5'] } },
    data: { interpretation: semenAzoInterpretation },
  });

  console.log('4. Seeding missing RealLab CBC & Semen sub-parameters...');
  const ensureTest = async (catCode, testData, refData = null) => {
    const cat = await prisma.testCategory.findUnique({ where: { code: catCode } });
    if (!cat) return;
    const existing = await prisma.testDefinition.findUnique({ where: { code: testData.code } });
    let testId;
    if (!existing) {
      const created = await prisma.testDefinition.create({
        data: { ...testData, categoryId: cat.id },
      });
      testId = created.id;
    } else {
      testId = existing.id;
    }
    if (refData) {
      const hasRef = await prisma.referenceRange.findFirst({ where: { testDefinitionId: testId } });
      if (!hasRef) {
        await prisma.referenceRange.create({
          data: { testDefinitionId: testId, ...refData },
        });
      }
    }
  };

  // CBC: Hgb %, Segmented Absolute (#), and optional Manual Immature Smear Cells
  await ensureTest('CBC', {
    code: 'HGB_PCT',
    name: 'Hgb %',
    nameAr: 'نسبة الهيموجلوبين المئوية',
    unit: '%',
    resultType: 'formula',
    sampleType: 'EDTA Blood',
    sortOrder: 45,
    price: 0,
  });
  await ensureTest(
    'CBC',
    {
      code: 'SEGM_ABS',
      name: 'Segmented Absolute (#)',
      nameAr: 'المتعددة المفصصة (مطلق)',
      unit: '×10³/µL',
      resultType: 'formula',
      sampleType: 'EDTA Blood',
      sortOrder: 245,
      price: 0,
    },
    { gender: 'both', ageMin: 0, ageMax: 120, ageUnit: 'years', lowValue: 1.6, highValue: 7.1, displayText: '1.6 - 7.1' }
  );

  const manualSmearCells = [
    { code: 'CBC_NRBC', name: 'NRBC/100 WBC', nameAr: 'خلايا دم حمراء منواة / 100', unit: '/100 WBC', sortOrder: 260 },
    { code: 'CBC_PROMYEL', name: 'Promyelocyte', nameAr: 'طليعة النخاعية', unit: '%', sortOrder: 261 },
    { code: 'CBC_MYEL', name: 'Myelocytes', nameAr: 'خلايا نخاعية', unit: '%', sortOrder: 262 },
    { code: 'CBC_JUVENILE', name: 'Juvenile', nameAr: 'خلايا يافعة (Metamyelocytes)', unit: '%', sortOrder: 263 },
    { code: 'CBC_BLAST', name: 'Blast', nameAr: 'خلايا أرومية (Blasts)', unit: '%', sortOrder: 264 },
  ];
  for (const mc of manualSmearCells) {
    await ensureTest('CBC', {
      ...mc,
      resultType: 'numeric',
      sampleType: 'EDTA Blood',
      price: 0,
    });
  }

  // Ensure Special Hematology & Smear category exists and keeps non-machine tests out of machine CBC
  const hemaSpecialCat = await prisma.testCategory.upsert({
    where: { code: 'HEMA_SPECIAL' },
    update: {},
    create: {
      code: 'HEMA_SPECIAL',
      name: 'Special Hematology & Smear',
      nameAr: 'أمراض الدم الخاصة واللطخة',
      reportTitle: 'HEMATOLOGY REPORT',
      department: 'hematology',
      sortOrder: 4,
    },
  });
  await prisma.testDefinition.updateMany({
    where: { code: { in: ['RETIC', 'G6PD_QUAL', 'G6PD_QUANT', 'LE_CELL', 'PERIPH_SMEAR'] } },
    data: { categoryId: hemaSpecialCat.id },
  });
  await ensureTest('HEMA_SPECIAL', {
    code: 'PERIPH_SMEAR',
    name: 'Peripheral Blood Smear (Film)',
    nameAr: 'فحص فيلم دم طرفي (لطخة دم)',
    unit: '',
    resultType: 'text',
    sampleType: 'EDTA Blood',
    sortOrder: 15,
    price: 80,
  });
  await prisma.testDefinition.updateMany({
    where: { code: 'CBC_COMMENT' },
    data: { name: 'CBC Comment' },
  });

  // SEMEN WHO-4 complete RealLab fields
  const semenAdditions = [
    { code: 'SEM_METHOD', name: 'Method of Collection', nameAr: 'طريقة الجمع', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Masturbation', 'Coitus interruptus', 'Condom']), defaultValues: 'Masturbation', sortOrder: 1, ref: { normalText: '', displayText: '' } },
    { code: 'SEM_ABST', name: 'Abstinence period', nameAr: 'فترة الامتناع', unit: 'Days', resultType: 'text', defaultValues: '3 Days', sortOrder: 2, ref: { displayText: '3 - 6 Days' } },
    { code: 'SEM_TIME', name: 'Time of collection', nameAr: 'وقت الجمع', unit: '', resultType: 'text', defaultValues: '', sortOrder: 3, ref: { displayText: '' } },
    { code: 'SEM_CONS', name: 'Consistency', nameAr: 'التماسك', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Normal', 'Increased', 'Watery']), defaultValues: 'Normal', sortOrder: 12, ref: { normalText: 'Normal', displayText: '< 2 cm threadforming' } },
    { code: 'SEM_RBC', name: 'R.B.Cs', nameAr: 'كرات الدم الحمراء', unit: '/ HPF', resultType: 'text', defaultValues: '0 - 1', sortOrder: 62, ref: { displayText: '0 - 5 / HPF' } },
    { code: 'SEM_EPI', name: 'Epithelial Cells', nameAr: 'خلايا طلائية', unit: '/ HPF', resultType: 'select', selectOptions: JSON.stringify(['Absent', 'Few', '+', '++', '+++']), defaultValues: 'Absent', sortOrder: 64, ref: { displayText: 'Few / HPF' } },
    { code: 'SEM_AGGLUT', name: 'Sperm agglutination', nameAr: 'تلاصق الحيوانات المنوية', unit: '%', resultType: 'text', defaultValues: '0 %', sortOrder: 66, ref: { displayText: 'Equal or less than 10%' } },
    { code: 'SEM_SPMAT', name: 'Spermatogenic Cells', nameAr: 'خلايا منوية غير ناضجة', unit: '/ HPF', resultType: 'text', defaultValues: 'Absent', sortOrder: 68, ref: { displayText: 'Less than 1 * 10^6/mL' } },
    { code: 'SEM_FRUCT', name: 'Fructose in semen', nameAr: 'الفركتوز في السائل المنوي', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Positive', 'Negative', '+', '++', '+++']), defaultValues: 'Positive', sortOrder: 70, ref: { displayText: 'Positive' } },
    { code: 'SEM_VITALITY', name: 'Vitality', nameAr: 'نسبة الحيوية', unit: '%', resultType: 'numeric', sortOrder: 71, ref: { lowValue: 58, highValue: 100, displayText: '>= 58 %' } },
    { code: 'SEM_DEAD', name: 'Dead', nameAr: 'نسبة الميت', unit: '%', resultType: 'numeric', sortOrder: 72, ref: { displayText: '' } },
    { code: 'SEM_MOT_30M', name: 'Motility After 30 min', nameAr: 'الحركة بعد 30 دقيقة', unit: '%', resultType: 'numeric', sortOrder: 75, ref: { displayText: '' } },
    { code: 'SEM_MOT_1H', name: 'Motility After 1 Hour', nameAr: 'الحركة بعد ساعة', unit: '%', resultType: 'numeric', sortOrder: 76, ref: { lowValue: 60, highValue: 100, displayText: 'Normal >= 60 %' } },
    { code: 'SEM_MOT_2H', name: 'Motility After 2 Hour', nameAr: 'الحركة بعد ساعتين', unit: '%', resultType: 'numeric', sortOrder: 77, ref: { displayText: '' } },
    { code: 'SEM_MOT_3H', name: 'Motility After 3 Hour', nameAr: 'الحركة بعد 3 ساعات', unit: '%', resultType: 'numeric', sortOrder: 78, ref: { displayText: '' } },
    { code: 'SEM_MOT_4H', name: 'Motility After 4 Hour', nameAr: 'الحركة بعد 4 ساعات', unit: '%', resultType: 'numeric', sortOrder: 79, ref: { displayText: '' } },
    { code: 'SEM_1H_A', name: '1st Hr Grade A (Rapid Linear)', nameAr: 'الدرجة A - الساعة الأولى', unit: '%', resultType: 'numeric', sortOrder: 81 },
    { code: 'SEM_1H_B', name: '1st Hr Grade B (Slow Linear)', nameAr: 'الدرجة B - الساعة الأولى', unit: '%', resultType: 'numeric', sortOrder: 82 },
    { code: 'SEM_1H_C', name: '1st Hr Grade C (Non-Progressive)', nameAr: 'الدرجة C - الساعة الأولى', unit: '%', resultType: 'numeric', sortOrder: 83 },
    { code: 'SEM_1H_D', name: '1st Hr Grade D (Immotile)', nameAr: 'الدرجة D - الساعة الأولى', unit: '%', resultType: 'numeric', sortOrder: 84 },
    { code: 'SEM_1H_DEAD', name: 'Dead Forms In First Hour', nameAr: 'الميتة في الساعة الأولى', unit: '%', resultType: 'numeric', sortOrder: 85 },
    { code: 'SEM_2H_A', name: '2nd Hr Grade A (Rapid Linear)', nameAr: 'الدرجة A - الساعة الثانية', unit: '%', resultType: 'numeric', sortOrder: 86 },
    { code: 'SEM_2H_B', name: '2nd Hr Grade B (Slow Linear)', nameAr: 'الدرجة B - الساعة الثانية', unit: '%', resultType: 'numeric', sortOrder: 87 },
    { code: 'SEM_2H_C', name: '2nd Hr Grade C (Non-Progressive)', nameAr: 'الدرجة C - الساعة الثانية', unit: '%', resultType: 'numeric', sortOrder: 88 },
    { code: 'SEM_2H_D', name: '2nd Hr Grade D (Immotile)', nameAr: 'الدرجة D - الساعة الثانية', unit: '%', resultType: 'numeric', sortOrder: 89 },
    { code: 'SEM_2H_DEAD', name: 'Dead Forms In Second Hour', nameAr: 'الميتة في الساعة الثانية', unit: '%', resultType: 'numeric', sortOrder: 90 },
    { code: 'SEM_HEAD', name: 'Head Defects', nameAr: 'تشوهات الرأس', unit: '%', resultType: 'numeric', sortOrder: 91 },
    { code: 'SEM_HEAD_TAPERED', name: 'Head: Tapered', nameAr: 'رأس مستدقة', unit: '%', resultType: 'numeric', sortOrder: 92 },
    { code: 'SEM_HEAD_PYRIFORM', name: 'Head: Pyriform', nameAr: 'رأس كمثرية', unit: '%', resultType: 'numeric', sortOrder: 93 },
    { code: 'SEM_HEAD_ROUND', name: 'Head: Round', nameAr: 'رأس دائرية', unit: '%', resultType: 'numeric', sortOrder: 94 },
    { code: 'SEM_HEAD_AMORPHOUS', name: 'Head: Amorphous', nameAr: 'رأس مشوهة الشكل', unit: '%', resultType: 'numeric', sortOrder: 95 },
    { code: 'SEM_HEAD_VACUOLATED', name: 'Head: Vacuolated', nameAr: 'رأس ذات فجوات', unit: '%', resultType: 'numeric', sortOrder: 96 },
    { code: 'SEM_MID', name: 'Mid piece defects', nameAr: 'تشوهات العنق والقطعة الوسطى', unit: '%', resultType: 'numeric', sortOrder: 97 },
    { code: 'SEM_MID_BENTNECK', name: 'Midpiece: Bent neck', nameAr: 'عنق منحني', unit: '%', resultType: 'numeric', sortOrder: 98 },
    { code: 'SEM_MID_ASYM', name: 'Midpiece: Asymmetrical', nameAr: 'ارتكاز غير متماثل', unit: '%', resultType: 'numeric', sortOrder: 99 },
    { code: 'SEM_MID_THICK', name: 'Midpiece: Thick insertion', nameAr: 'قطعة وسطى سميكة', unit: '%', resultType: 'numeric', sortOrder: 100 },
    { code: 'SEM_TAIL', name: 'Tail defects', nameAr: 'تشوهات الذيل', unit: '%', resultType: 'numeric', sortOrder: 101 },
    { code: 'SEM_TAIL_SHORT', name: 'Tail: Short', nameAr: 'ذيل قصير', unit: '%', resultType: 'numeric', sortOrder: 102 },
    { code: 'SEM_TAIL_BENT', name: 'Tail: Bent', nameAr: 'ذيل منحني', unit: '%', resultType: 'numeric', sortOrder: 103 },
    { code: 'SEM_TAIL_COILED', name: 'Tail: Coiled', nameAr: 'ذيل ملتف', unit: '%', resultType: 'numeric', sortOrder: 104 },
    { code: 'SEM_MICRO', name: 'Micro spermia', nameAr: 'صغر حجم النطفة', unit: '%', resultType: 'numeric', sortOrder: 105 },
  ];

  for (const s of semenAdditions) {
    const { ref, ...fields } = s;
    await ensureTest(
      'SEMEN',
      { ...fields, sampleType: 'Semen', price: 0 },
      ref ? { gender: 'male', ageMin: 0, ageMax: 120, ageUnit: 'years', ...ref } : null
    );
  }

  // SEMEN5 additions (Color, Consistency, RBCs, Epithelial, Agglutination, Spermatogenic, Fructose, Dead, Micro spermia)
  const semen5Additions = [
    { code: 'SEMEN_COLOR', name: 'Color', nameAr: 'اللون', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Grayish white', 'Yellowish', 'Reddish', 'Opaque', 'Translucent']), defaultValues: 'Grayish white', sortOrder: 15, ref: { displayText: 'Grayish white' } },
    { code: 'SEMEN_CONSISTENCY', name: 'Consistency', nameAr: 'القوام', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Normal', 'Increased', 'Watery']), defaultValues: 'Normal', sortOrder: 16, ref: { displayText: '< 2 cm threadforming' } },
    { code: 'SEMEN_RBC', name: 'R.B.Cs', nameAr: 'كرات الدم الحمراء', unit: '/ HPF', resultType: 'text', defaultValues: '0 - 1', sortOrder: 112, ref: { displayText: '0 - 5 / HPF' } },
    { code: 'SEMEN_EPITHELIAL', name: 'Epithelial Cells', nameAr: 'خلايا طلائية', unit: '/ HPF', resultType: 'text', defaultValues: 'Absent', sortOrder: 114, ref: { displayText: 'Few / HPF' } },
    { code: 'SEMEN_AGGLUTINATION', name: 'Sperm agglutination', nameAr: 'تلاصق الحيوانات المنوية', unit: '%', resultType: 'text', defaultValues: '0 %', sortOrder: 116, ref: { displayText: 'Equal or less than 10%' } },
    { code: 'SEMEN_SPERMATOGENIC', name: 'Spermatogenic Cells', nameAr: 'خلايا منوية غير ناضجة', unit: '/ HPF', resultType: 'text', defaultValues: 'Absent', sortOrder: 118, ref: { displayText: 'Less than 1 * 10^6/mL' } },
    { code: 'SEMEN_FRUCTOSE', name: 'Fructose in semen', nameAr: 'الفركتوز', unit: '', resultType: 'select', selectOptions: JSON.stringify(['Positive', 'Negative', '+', '++', '+++']), defaultValues: 'Positive', sortOrder: 120, ref: { displayText: 'Positive' } },
    { code: 'SEMEN_DEAD', name: 'Dead', nameAr: 'الميتة', unit: '%', resultType: 'numeric', sortOrder: 102 },
    { code: 'SEMEN_MICROS', name: 'Micro spermia', nameAr: 'صغر حجم النطفة', unit: '%', resultType: 'numeric', sortOrder: 145 },
  ];

  for (const s of semen5Additions) {
    const { ref, ...fields } = s;
    await ensureTest(
      'SEMEN5',
      { ...fields, sampleType: 'Semen', price: 0 },
      ref ? { gender: 'male', ageMin: 0, ageMax: 120, ageUnit: 'years', ...ref } : null
    );
  }

  console.log('5. Seeding RealLab default Report Appearance settings...');
  const defaultReportSettings = [
    ['report_highlight_style', 'gray', 'report'], // 'gray' | 'yellow' | 'none'
    ['report_show_patient_history', 'true', 'report'],
    ['report_show_auto_cbc_comment', 'true', 'report'],
    ['report_show_department', 'true', 'report'],
    ['report_show_insurance', 'true', 'report'],
    ['report_paper_size', 'A4', 'report'], // 'A4' | 'A5' | 'B5'
    ['report_preprinted_paper', 'false', 'report'],
    ['report_header_swapped', 'false', 'report'],
    ['report_show_section_headers', 'true', 'report'],
    ['report_show_bullet_symbols', 'true', 'report'],
    ['report_show_doctor_signature', 'true', 'report'],
    ['report_signature_thanks', 'Thanks', 'report'],
    ['report_show_paired_urine_glucose', 'true', 'report'],
  ];

  for (const [key, value, category] of defaultReportSettings) {
    await prisma.labSetting.upsert({
      where: { key },
      update: {},
      create: { key, value, category },
    });
  }

  const mCount = await prisma.antibioticMaster.count();
  const cCount = await prisma.cultureAntibiotic.count();
  console.log(`Done! AntibioticMaster=${mCount}, CultureAntibiotic=${cCount}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
