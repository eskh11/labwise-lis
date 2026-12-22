const { PrismaClient } = require('@prisma/client');
const { execFileSync } = require('child_process');
const path = require('path');

const prisma = new PrismaClient();
const ROOT_DIR = path.resolve(__dirname, '..');

function runScript(relPath) {
  console.log(`\n▶ Running ${relPath}...`);
  execFileSync(process.execPath, [path.join(ROOT_DIR, relPath)], {
    cwd: ROOT_DIR,
    stdio: 'inherit',
  });
}

async function main() {
  const [userCount, categoryCount, deptCount, panelCount, inventoryCount] =
    await Promise.all([
      prisma.user.count(),
      prisma.testCategory.count(),
      prisma.hospitalDepartment.count(),
      prisma.customTestPanel.count(),
      prisma.inventoryItem.count(),
    ]);

  console.log(
    `📊 Current DB counts -> Users: ${userCount}, Categories: ${categoryCount}, Departments: ${deptCount}, Custom Panels: ${panelCount}, Inventory: ${inventoryCount}`
  );

  const realLabMarker = await prisma.testDefinition.findUnique({
    where: { code: 'U_VOL' },
    select: { id: true },
  });
  const realLabUpgradesMarker = await prisma.testDefinition.findUnique({
    where: { code: 'PREG_SERUM' },
    select: { id: true },
  });
  const realLabCompleteMarker = await prisma.testDefinition.findUnique({
    where: { code: 'CULT_100' },
    select: { id: true },
  });
  const realLabMissing40Marker = await prisma.testDefinition.findUnique({
    where: { code: 'ALB_URINE' },
    select: { id: true },
  });
  const antibioticsCount = await prisma.antibioticMaster.count();
  const obourNormalsMarker = await prisma.referenceRange.findFirst({
    where: { testDefinition: { code: 'ALT' }, displayText: 'Normal: Up to 41 U/L' },
    select: { id: true },
  });

  // Disconnect before spawning child Prisma scripts so SQLite locks stay clean
  await prisma.$disconnect();

  if (userCount === 0 || categoryCount === 0) {
    runScript('prisma/seed.js');
    runScript('prisma/seed_reallab_panels.js');
    runScript('prisma/seed_reallab_sync.js');
    runScript('prisma/seed_reallab_upgrades.js');
    runScript('prisma/seed-reallab.mjs');
    runScript('prisma/seed_reallab_complete.js');
    runScript('prisma/seed_reallab_missing_40.js');
    runScript('prisma/seed_obour_normals.js');
  } else {
    console.log('✓ Core users and test catalog already present — skipping core catalog seed.');
    if (!realLabMarker) {
      runScript('prisma/seed_reallab_sync.js');
    }
    if (!realLabUpgradesMarker) {
      runScript('prisma/seed_reallab_upgrades.js');
    }
    if (antibioticsCount === 0) {
      runScript('prisma/seed-reallab.mjs');
    }
    if (!realLabCompleteMarker) {
      runScript('prisma/seed_reallab_complete.js');
    }
    if (!realLabMissing40Marker) {
      runScript('prisma/seed_reallab_missing_40.js');
    }
    if (!obourNormalsMarker) {
      runScript('prisma/seed_obour_normals.js');
    }
  }

  if (deptCount === 0) {
    runScript('prisma/seed_departments.js');
  } else {
    console.log('✓ Hospital departments already seeded — skipping.');
  }

  if (panelCount === 0) {
    runScript('prisma/seed_custom_panels.js');
  } else {
    console.log('✓ Custom order panels already seeded — skipping.');
  }

  if (inventoryCount === 0) {
    runScript('prisma/seed_inventory.js');
  } else {
    console.log('✓ Inventory items already seeded — skipping.');
  }

  console.log('\n✅ LabWise database bootstrap completed safely!');
}

main().catch(async (err) => {
  console.error('❌ Database bootstrap failed:', err);
  await prisma.$disconnect().catch(() => {});
  process.exit(1);
});
