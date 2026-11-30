const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Hospital Departments...');

  const departments = [
    { name: 'Emergency (ER)', nameAr: 'استقبال وطوارئ', sortOrder: 1 },
    { name: 'Intensive Care Unit (ICU)', nameAr: 'عناية مركزة (ICU)', sortOrder: 2 },
    { name: 'Coronary Care Unit (CCU)', nameAr: 'رعاية قلبية (CCU)', sortOrder: 3 },
    { name: 'Internal Medicine', nameAr: 'باطنة عامة', sortOrder: 4 },
    { name: 'General Surgery', nameAr: 'جراحة عامة', sortOrder: 5 },
    { name: 'Pediatrics & NICU', nameAr: 'أطفال وحضانات (NICU)', sortOrder: 6 },
    { name: 'Obstetrics & Gynecology (OB/GYN)', nameAr: 'نساء وتوليد', sortOrder: 7 },
    { name: 'Outpatient Clinics', nameAr: 'عيادات خارجية', sortOrder: 8 },
    { name: 'Nephrology & Dialysis', nameAr: 'كلى وغسيل كلوي', sortOrder: 9 },
    { name: 'Orthopedics', nameAr: 'عظام ومفاصل', sortOrder: 10 },
    { name: 'Operating Room (OR)', nameAr: 'عمليات جراحية', sortOrder: 11 },
    { name: 'Blood Bank', nameAr: 'بنك الدم', sortOrder: 12 },
  ];

  for (const dept of departments) {
    await prisma.hospitalDepartment.upsert({
      where: { name: dept.name },
      update: { nameAr: dept.nameAr, sortOrder: dept.sortOrder },
      create: dept,
    });
  }

  console.log(`✅ Seeded ${departments.length} hospital departments!`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
