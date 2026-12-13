import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdminSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await requireAdminSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const body = await request.json();
    const categories = body.categories || (Array.isArray(body) ? body : []);

    if (!Array.isArray(categories) || categories.length === 0) {
      return NextResponse.json(
        { error: 'Invalid import format. Expected an array of categories or { categories: [...] }' },
        { status: 400 }
      );
    }

    let categoriesImported = 0;
    let testsImported = 0;

    for (const cat of categories) {
      if (!cat.code || !cat.name) continue;

      const category = await prisma.testCategory.upsert({
        where: { code: cat.code },
        update: {
          name: cat.name,
          nameAr: cat.nameAr || cat.name,
          department: cat.department || 'other',
          reportTitle: cat.reportTitle || cat.name,
          sortOrder: cat.sortOrder !== undefined ? cat.sortOrder : 0,
        },
        create: {
          code: cat.code,
          name: cat.name,
          nameAr: cat.nameAr || cat.name,
          department: cat.department || 'other',
          reportTitle: cat.reportTitle || cat.name,
          sortOrder: cat.sortOrder !== undefined ? cat.sortOrder : 0,
        },
      });

      categoriesImported++;

      if (Array.isArray(cat.tests)) {
        for (let i = 0; i < cat.tests.length; i++) {
          const t = cat.tests[i];
          if (!t.code || !t.name) continue;

          const createdTest = await prisma.testDefinition.upsert({
            where: { code: t.code },
            update: {
              categoryId: category.id,
              name: t.name,
              nameAr: t.nameAr || t.name,
              unit: t.unit || '',
              price: t.price !== undefined ? parseFloat(t.price) || 0 : 0,
              sampleType: t.sampleType || 'blood',
              resultType: t.resultType || 'numeric',
              defaultValues: t.defaultValues || t.defaultText || null,
              sortOrder: t.sortOrder !== undefined ? t.sortOrder : i + 1,
            },
            create: {
              categoryId: category.id,
              code: t.code,
              name: t.name,
              nameAr: t.nameAr || t.name,
              unit: t.unit || '',
              price: t.price !== undefined ? parseFloat(t.price) || 0 : 0,
              sampleType: t.sampleType || 'blood',
              resultType: t.resultType || 'numeric',
              defaultValues: t.defaultValues || t.defaultText || null,
              sortOrder: t.sortOrder !== undefined ? t.sortOrder : i + 1,
            },
          });

          testsImported++;

          // Reference ranges if present
          if (Array.isArray(t.referenceRanges) && t.referenceRanges.length > 0) {
            for (const r of t.referenceRanges) {
              const existingRange = await prisma.referenceRange.findFirst({
                where: {
                  testDefinitionId: createdTest.id,
                  gender: r.gender || 'both',
                },
              });

              if (existingRange) {
                await prisma.referenceRange.update({
                  where: { id: existingRange.id },
                  data: {
                    lowValue: r.lowValue !== undefined ? r.lowValue : null,
                    highValue: r.highValue !== undefined ? r.highValue : null,
                    normalText: r.normalText || null,
                    displayText: r.displayText || `${r.lowValue || ''} - ${r.highValue || ''}`.trim(),
                  },
                });
              } else {
                await prisma.referenceRange.create({
                  data: {
                    testDefinitionId: createdTest.id,
                    gender: r.gender || 'both',
                    lowValue: r.lowValue !== undefined ? r.lowValue : null,
                    highValue: r.highValue !== undefined ? r.highValue : null,
                    normalText: r.normalText || null,
                    displayText: r.displayText || `${r.lowValue || ''} - ${r.highValue || ''}`.trim(),
                  },
                });
              }
            }
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: `تم استيراد ${categoriesImported} قسماً و ${testsImported} تحليلاً بنجاح!`,
      categoriesImported,
      testsImported,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
