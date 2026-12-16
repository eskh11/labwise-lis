import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdminSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await requireAdminSession();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const data = await request.json();
    const categoryId = String(data?.categoryId || '').trim();
    const code = String(data?.code || '').trim().toUpperCase().replace(/\s+/g, '_');
    const name = String(data?.name || '').trim();

    if (!categoryId || !code || !name) {
      return NextResponse.json(
        { error: 'categoryId, code and name are required' },
        { status: 400 }
      );
    }

    const existing = await prisma.testDefinition.findUnique({ where: { code } });
    if (existing) {
      return NextResponse.json(
        { error: `كود التحليل (${code}) مستخدم بالفعل` },
        { status: 409 }
      );
    }

    const created = await prisma.testDefinition.create({
      data: {
        categoryId,
        code,
        name,
        nameAr: data?.nameAr?.trim() || null,
        unit: data?.unit?.trim() || '',
        resultType: data?.resultType || 'numeric',
        sampleType: data?.sampleType?.trim() || 'serum',
        defaultValues: data?.defaultValues?.trim() || null,
        interpretation: data?.interpretation?.trim() || null,
        price: parseFloat(data?.price) || 0,
        sortOrder: parseInt(data?.sortOrder, 10) || 100,
        isActive: data?.isActive !== false,
      },
      include: {
        category: true,
        referenceRanges: true,
      },
    });

    if (Array.isArray(data?.referenceRanges) && data.referenceRanges.length > 0) {
      for (const r of data.referenceRanges) {
        const displayText = String(r?.displayText || '').trim();
        const normalText = r?.normalText ? String(r.normalText).trim() : null;
        if (!displayText && !normalText) continue;
        await prisma.referenceRange.create({
          data: {
            testDefinitionId: created.id,
            gender: String(r?.gender || 'both'),
            ageMin: Number.isFinite(Number(r?.ageMin)) ? Number(r.ageMin) : 0,
            ageMax: Number.isFinite(Number(r?.ageMax)) ? Number(r.ageMax) : 120,
            ageUnit: String(r?.ageUnit || 'years'),
            lowValue: r?.lowValue !== '' && r?.lowValue !== null && r?.lowValue !== undefined ? Number(r.lowValue) : null,
            highValue: r?.highValue !== '' && r?.highValue !== null && r?.highValue !== undefined ? Number(r.highValue) : null,
            normalText,
            displayText: displayText || normalText || '',
          },
        });
      }
    }

    const reloaded = await prisma.testDefinition.findUnique({
      where: { id: created.id },
      include: { category: true, referenceRanges: true },
    });

    return NextResponse.json(reloaded, { status: 201 });
  } catch (error: any) {
    console.error('POST /api/tests error:', error);
    return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
  }
}
