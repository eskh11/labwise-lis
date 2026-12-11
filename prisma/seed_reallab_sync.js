const { PrismaClient } = require('@prisma/client');
const fs = require('node:fs');
const path = require('node:path');

const prisma = new PrismaClient();

async function main() {
  const bundlePath = path.join(__dirname, 'reallab_sync_data.json');
  const bundle = JSON.parse(fs.readFileSync(bundlePath, 'utf8'));

  console.log('Syncing RealLab reference ranges, categories, and URINE panel into LabWise...');

  // 1. Ensure New RealLab Categories exist cleanly
  const catByCode = new Map(
    (await prisma.testCategory.findMany()).map((c) => [c.code.toUpperCase(), c])
  );

  for (const catSpec of bundle.newCategories || []) {
    const existing = catByCode.get(catSpec.code.toUpperCase());
    if (!existing) {
      const created = await prisma.testCategory.create({ data: catSpec });
      catByCode.set(created.code.toUpperCase(), created);
    }
  }

  // 2. Sync URINE RealLab 27-field configuration non-destructively (update existing codes, create missing ones)
  const urineCat = catByCode.get('URINE');
  if (urineCat) {
    for (const u of bundle.urineTests || []) {
      const existingUrine = await prisma.testDefinition.findUnique({
        where: { code: u.code },
      });
      if (existingUrine) {
        await prisma.testDefinition.update({
          where: { id: existingUrine.id },
          data: {
            categoryId: urineCat.id,
            name: u.name,
            nameAr: u.nameAr,
            unit: u.unit || null,
            resultType: u.resultType,
            sampleType: 'urine',
            selectOptions: u.selectOptions,
            defaultValues: u.defaultValues,
            sortOrder: u.sortOrder,
          },
        });
        await prisma.referenceRange.deleteMany({ where: { testDefinitionId: existingUrine.id } });
        await prisma.referenceRange.create({
          data: {
            testDefinitionId: existingUrine.id,
            gender: 'both',
            ageMin: 0,
            ageMax: 120,
            ageUnit: 'years',
            lowValue: u.low ?? null,
            highValue: u.high ?? null,
            normalText: u.low == null && u.high == null ? u.displayText : null,
            displayText: u.displayText,
          },
        });
      } else {
        const createdU = await prisma.testDefinition.create({
          data: {
            categoryId: urineCat.id,
            code: u.code,
            name: u.name,
            nameAr: u.nameAr,
            unit: u.unit || null,
            resultType: u.resultType,
            sampleType: 'urine',
            selectOptions: u.selectOptions,
            defaultValues: u.defaultValues,
            price: 0,
            sortOrder: u.sortOrder,
          },
        });
        await prisma.referenceRange.create({
          data: {
            testDefinitionId: createdU.id,
            gender: 'both',
            ageMin: 0,
            ageMax: 120,
            ageUnit: 'years',
            lowValue: u.low ?? null,
            highValue: u.high ?? null,
            normalText: u.low == null && u.high == null ? u.displayText : null,
            displayText: u.displayText,
          },
        });
      }
    }
    // Keep U_OTHER after index 27 if still present
    const uOther = await prisma.testDefinition.findUnique({ where: { code: 'U_OTHER' } });
    if (uOther) {
      await prisma.testDefinition.update({
        where: { id: uOther.id },
        data: { sortOrder: 99 },
      });
    }
  }

  // 3. Replace reference ranges for 136 matched existing LabWise tests using exact RealLab age/gender tables
  let updatedExistingCount = 0;
  let createdRangesCount = 0;

  for (const [lwCode, entry] of Object.entries(bundle.existingRangeUpdates || {})) {
    const td = await prisma.testDefinition.findUnique({ where: { code: lwCode } });
    if (!td || !Array.isArray(entry.ranges) || entry.ranges.length === 0) continue;

    await prisma.referenceRange.deleteMany({ where: { testDefinitionId: td.id } });
    for (const r of entry.ranges) {
      await prisma.referenceRange.create({
        data: {
          testDefinitionId: td.id,
          gender: r.gender,
          ageMin: r.ageMin,
          ageMax: r.ageMax,
          ageUnit: r.ageUnit,
          lowValue: r.lowValue,
          highValue: r.highValue,
          normalText: r.normalText,
          displayText: r.displayText,
        },
      });
      createdRangesCount++;
    }
    updatedExistingCount++;
  }

  // 4. Upsert 116 missing RealLab discrete tests + their RealLab reference ranges
  let addedTestsCount = 0;
  for (const spec of bundle.newTests || []) {
    const cat = catByCode.get(spec.cat.toUpperCase());
    if (!cat) continue;

    let td = await prisma.testDefinition.findUnique({ where: { code: spec.code } });
    if (!td) {
      td = await prisma.testDefinition.create({
        data: {
          categoryId: cat.id,
          code: spec.code,
          name: spec.name,
          nameAr: spec.nameAr,
          unit: spec.unit,
          resultType: spec.resultType,
          sampleType: spec.sampleType || 'blood',
          selectOptions: spec.selectOptions,
          defaultValues: spec.defaultValues,
          price: spec.price || 50,
          sortOrder: spec.sortOrder || 50,
        },
      });
      addedTestsCount++;
    }

    if (Array.isArray(spec.ranges) && spec.ranges.length > 0) {
      const existingRangeCnt = await prisma.referenceRange.count({
        where: { testDefinitionId: td.id },
      });
      if (existingRangeCnt === 0) {
        for (const r of spec.ranges) {
          await prisma.referenceRange.create({
            data: {
              testDefinitionId: td.id,
              gender: r.gender,
              ageMin: r.ageMin,
              ageMax: r.ageMax,
              ageUnit: r.ageUnit,
              lowValue: r.lowValue,
              highValue: r.highValue,
              normalText: r.normalText,
              displayText: r.displayText,
            },
          });
          createdRangesCount++;
        }
      }
    }
  }

  console.log(
    `Done RealLab Sync: ${updatedExistingCount} existing tests updated with exact RealLab age/gender ranges, ${addedTestsCount} new tests added, ${createdRangesCount} total reference range rows synced.`
  );
}

main()
  .catch((e) => {
    console.error('RealLab sync failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
