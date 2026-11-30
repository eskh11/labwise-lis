const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding longitudinal patient history for P-1001...');

  const patient = await prisma.patient.findFirst({
    where: { patientCode: 'P-1001' },
  });

  if (!patient) {
    console.error('Patient P-1001 not found');
    return;
  }

  // Find test definitions
  const gluTest = await prisma.testDefinition.findFirst({ where: { code: 'GLU_FASTING' } });
  const hba1cTest = await prisma.testDefinition.findFirst({ where: { code: 'HBA1C' } });
  const creatTest = await prisma.testDefinition.findFirst({ where: { code: 'CREATININE' } });
  const altTest = await prisma.testDefinition.findFirst({ where: { code: 'ALT' } });
  const hbTest = await prisma.testDefinition.findFirst({ where: { code: 'CBC_HGB' } });
  const cholTest = await prisma.testDefinition.findFirst({ where: { code: 'CHOL_TOTAL' } });

  const categories = await prisma.testCategory.findMany();
  const getCatId = (code) => categories.find((c) => c.code === code)?.id || categories[0].id;

  const visits = [
    {
      orderNumber: 'OBR-2026-H01',
      date: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000), // ~4 months ago
      totalAmount: 520,
      results: [
        { test: gluTest, val: '124', num: 124, flag: 'high' },
        { test: hba1cTest, val: '6.4', num: 6.4, flag: 'high' },
        { test: creatTest, val: '1.25', num: 1.25, flag: 'normal' },
        { test: altTest, val: '38', num: 38, flag: 'normal' },
        { test: hbTest, val: '14.5', num: 14.5, flag: 'normal' },
        { test: cholTest, val: '228', num: 228, flag: 'high' },
      ],
    },
    {
      orderNumber: 'OBR-2026-H02',
      date: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000), // ~2 months ago
      totalAmount: 480,
      results: [
        { test: gluTest, val: '108', num: 108, flag: 'high' },
        { test: hba1cTest, val: '5.9', num: 5.9, flag: 'normal' },
        { test: creatTest, val: '1.10', num: 1.10, flag: 'normal' },
        { test: altTest, val: '29', num: 29, flag: 'normal' },
        { test: hbTest, val: '14.8', num: 14.8, flag: 'normal' },
        { test: cholTest, val: '198', num: 198, flag: 'normal' },
      ],
    },
    {
      orderNumber: 'OBR-2026-H03',
      date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
      totalAmount: 480,
      results: [
        { test: gluTest, val: '94', num: 94, flag: 'normal' },
        { test: hba1cTest, val: '5.5', num: 5.5, flag: 'normal' },
        { test: creatTest, val: '0.95', num: 0.95, flag: 'normal' },
        { test: altTest, val: '22', num: 22, flag: 'normal' },
        { test: hbTest, val: '15.2', num: 15.2, flag: 'normal' },
        { test: cholTest, val: '175', num: 175, flag: 'normal' },
      ],
    },
  ];

  for (const v of visits) {
    const existingOrder = await prisma.order.findUnique({
      where: { orderNumber: v.orderNumber },
    });

    if (existingOrder) {
      await prisma.testResult.deleteMany({ where: { orderId: existingOrder.id } });
      await prisma.orderTest.deleteMany({ where: { orderId: existingOrder.id } });
      await prisma.order.delete({ where: { id: existingOrder.id } });
    }

    const order = await prisma.order.create({
      data: {
        orderNumber: v.orderNumber,
        patientId: patient.id,
        status: 'completed',
        priority: 'routine',
        totalAmount: v.totalAmount,
        paidAmount: v.totalAmount,
        paymentStatus: 'paid',
        createdAt: v.date,
        completedAt: v.date,
      },
    });

    // Add OrderTests
    const catCodes = ['GLUCOSE', 'KIDNEY', 'LIVER', 'CBC', 'LIPIDS'];
    for (const code of catCodes) {
      await prisma.orderTest.create({
        data: {
          orderId: order.id,
          categoryId: getCatId(code),
          status: 'completed',
        },
      });
    }

    // Add TestResults
    for (const r of v.results) {
      if (r.test) {
        await prisma.testResult.create({
          data: {
            orderId: order.id,
            testDefinitionId: r.test.id,
            resultValue: r.val,
            numericValue: r.num,
            flag: r.flag,
            enteredAt: v.date,
          },
        });
      }
    }
  }

  console.log('✅ Longitudinal patient history seeded successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
