const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding sample patient and culture order for El-Obour Lab...');

  // 1. Get or create Culture category
  let cultureCat = await prisma.testCategory.findFirst({
    where: { code: 'CULTURE' },
    include: { tests: true },
  });

  if (!cultureCat) {
    cultureCat = await prisma.testCategory.create({
      data: {
        code: 'CULTURE',
        name: 'Urine Culture & Sensitivity',
        nameAr: 'مزرعة وحساسية بول',
        department: 'microbiology',
        reportTitle: 'CULTURE & SENSITIVITY REPORT',
        sortOrder: 19,
      },
      include: { tests: true },
    });
  }

  // 2. Create or find patient
  let patient = await prisma.patient.findFirst({
    where: { patientCode: 'P-1002' },
  });

  if (!patient) {
    patient = await prisma.patient.create({
      data: {
        patientCode: 'P-1002',
        name: 'Fatma Hassan Ibrahim',
        nameAr: 'فاطمة حسن إبراهيم',
        ageYears: 45,
        gender: 'female',
        phone: '01123456789',
        nationalId: '27905150109988',
        bloodGroup: 'B+',
        notes: 'Suspected recurrent complicated UTI',
      },
    });
  }

  // 3. Create Order
  const orderNumber = 'ORD-2026-0002';
  let order = await prisma.order.findUnique({
    where: { orderNumber },
  });

  if (!order) {
    order = await prisma.order.create({
      data: {
        orderNumber,
        patientId: patient.id,
        status: 'completed',
        priority: 'routine',
        totalAmount: 350,
        paidAmount: 350,
        paymentStatus: 'paid',
        completedAt: new Date(),
        orderTests: {
          create: [
            {
              categoryId: cultureCat.id,
              status: 'completed',
              price: 350,
            },
          ],
        },
      },
    });
  }

  // 4. Create Antibiogram / Culture Result
  const sampleSensitivities = [
    { antibiotic: 'Amikacin', result: 'Sensitive', zone: '24', mic: '<= 4' },
    { antibiotic: 'Meropenem', result: 'Sensitive', zone: '28', mic: '<= 0.25' },
    { antibiotic: 'Imipenem', result: 'Sensitive', zone: '26', mic: '<= 0.5' },
    { antibiotic: 'Nitrofurantoin', result: 'Sensitive', zone: '21', mic: '<= 16' },
    { antibiotic: 'Fosfomycin', result: 'Sensitive', zone: '25', mic: '<= 32' },
    { antibiotic: 'Piperacillin / Tazobactam', result: 'Sensitive', zone: '22', mic: '<= 8' },
    { antibiotic: 'Gentamicin', result: 'Intermediate', zone: '15', mic: '8' },
    { antibiotic: 'Ciprofloxacin', result: 'Resistant', zone: '10', mic: '>= 4' },
    { antibiotic: 'Levofloxacin', result: 'Resistant', zone: '11', mic: '>= 8' },
    { antibiotic: 'Ceftriaxone', result: 'Resistant', zone: '8', mic: '>= 64' },
    { antibiotic: 'Cefepime', result: 'Resistant', zone: '12', mic: '>= 32' },
    { antibiotic: 'Amoxicillin / Clavulanate', result: 'Resistant', zone: '9', mic: '>= 32' },
    { antibiotic: 'Trimethoprim / Sulfamethoxazole', result: 'Resistant', zone: '6', mic: '>= 320' },
  ];

  await prisma.cultureResult.upsert({
    where: { id: 'sample-culture-001' },
    update: {
      orderId: order.id,
      specimenType: 'Urine (Midstream Clean Catch)',
      organism: 'Escherichia coli (ESBL-producing strain)',
      colonyCount: '> 10^5 CFU/mL (Significant Bacteriuria)',
      sensitivitiesJson: JSON.stringify(sampleSensitivities),
      comment:
        'Urine culture yielded significant pure growth of ESBL-producing Escherichia coli (>10^5 CFU/mL). Isolate shows multidrug resistance to Fluoroquinolones, 3rd/4th generation Cephalosporins, and Co-trimoxazole. Highly susceptible to Carbapenems (Meropenem/Imipenem), Amikacin, and oral agents Nitrofurantoin and Fosfomycin.',
    },
    create: {
      id: 'sample-culture-001',
      orderId: order.id,
      specimenType: 'Urine (Midstream Clean Catch)',
      organism: 'Escherichia coli (ESBL-producing strain)',
      colonyCount: '> 10^5 CFU/mL (Significant Bacteriuria)',
      sensitivitiesJson: JSON.stringify(sampleSensitivities),
      comment:
        'Urine culture yielded significant pure growth of ESBL-producing Escherichia coli (>10^5 CFU/mL). Isolate shows multidrug resistance to Fluoroquinolones, 3rd/4th generation Cephalosporins, and Co-trimoxazole. Highly susceptible to Carbapenems (Meropenem/Imipenem), Amikacin, and oral agents Nitrofurantoin and Fosfomycin.',
    },
  });

  console.log('Sample Culture seeded successfully for order:', order.orderNumber);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
