import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuthenticatedSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const categories = await prisma.testCategory.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        tests: {
          orderBy: { sortOrder: 'asc' },
          include: {
            referenceRanges: true,
          },
        },
      },
    });

    const exportData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      labName: 'El-Obour Hospital Laboratory',
      totalCategories: categories.length,
      totalTests: categories.reduce((sum, c) => sum + c.tests.length, 0),
      categories,
    };

    return new Response(JSON.stringify(exportData, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="labwise-tests-catalog-${new Date().toISOString().slice(0, 10)}.json"`,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
