const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const categories = await prisma.testCategory.findMany({
    select: { code: true, name: true, nameAr: true, department: true }
  });
  console.log('Categories count:', categories.length);
  console.log(categories.map(c => `${c.code}: ${c.name} [${c.department}]`));

  const orders = await prisma.order.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    include: {
      patient: true,
      orderTests: {
        include: {
          category: true,
          testDefinition: true
        }
      }
    }
  });

  console.log('\nRecent Orders:');
  for (const o of orders) {
    console.log(`Order ${o.orderNumber}: Patient ${o.patient.nameAr || o.patient.name} (${o.patient.patientCode}), Insurance: ${o.patient.insuranceNumber}`);
    for (const ot of o.orderTests) {
      console.log(`  - Category: ${ot.category.code} (${ot.category.name}), TestDef: ${ot.testDefinition?.name || 'ALL'}, TestDefCode: ${ot.testDefinition?.code || 'N/A'}`);
    }
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
