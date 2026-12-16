import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuthenticatedSession, requireRoleSession } from '@/lib/auth';
import presetsData from '@/data/reallabCulturePresets.json';

type CommercialSlot = { name: string; print: boolean };

function normalizeCommercials(input: unknown): CommercialSlot[] {
  if (!Array.isArray(input)) return [];
  return input
    .slice(0, 8)
    .map((item: any) => ({
      name: String(item?.name || '').trim(),
      print: Boolean(item?.print),
    }))
    .filter((item) => item.name.length > 0);
}

export async function GET(request: Request) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const cultureCode = searchParams.get('cultureCode');

    const [master, cultureAntibiotics] = await Promise.all([
      prisma.antibioticMaster.findMany({
        orderBy: [{ scientificName: 'asc' }, { symbol: 'asc' }],
      }),
      prisma.cultureAntibiotic.findMany({
        where: cultureCode ? { cultureCode } : undefined,
        orderBy: [{ cultureCode: 'asc' }, { antiNum: 'asc' }, { scientificName: 'asc' }],
      }),
    ]);

    return NextResponse.json({
      master,
      cultureAntibiotics: cultureAntibiotics.map((row) => {
        let commercialNames: CommercialSlot[] = [];
        try {
          commercialNames = JSON.parse(row.commercialNamesJson || '[]');
        } catch {
          commercialNames = [];
        }
        return { ...row, commercialNames };
      }),
      cultures: (presetsData as any).cultures || [],
    });
  } catch (error: any) {
    console.error('GET /api/antibiotics error:', error);
    return NextResponse.json({ error: error.message || 'Database error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireRoleSession(['doctor', 'technician']);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const action = String(body?.action || 'culture_antibiotic');

    if (action === 'add_master') {
      const symbol = String(body?.symbol || '').trim().toUpperCase();
      const scientificName = String(body?.scientificName || '').trim();
      if (!symbol || !scientificName) {
        return NextResponse.json({ error: 'Symbol and scientific name are required' }, { status: 400 });
      }
      const created = await prisma.antibioticMaster.upsert({
        where: { symbol },
        update: { scientificName },
        create: { symbol, scientificName },
      });
      return NextResponse.json(created, { status: 201 });
    }

    const cultureCode = String(body?.cultureCode || '').trim();
    const cultureName =
      String(body?.cultureName || '').trim() ||
      ((presetsData as any).cultures || []).find((c: any) => c.code === cultureCode)?.name ||
      `Culture ${cultureCode}`;
    const symbol = String(body?.symbol || '').trim();
    const scientificName = String(body?.scientificName || '').trim();
    const sensitivityThreshold = String(body?.sensitivityThreshold || '> 18 mm').trim() || '> 18 mm';
    const allowPregnant = body?.allowPregnant !== false;
    const allowChildren = body?.allowChildren !== false;
    const commercialNames = normalizeCommercials(body?.commercialNames);

    if (!cultureCode || !scientificName) {
      return NextResponse.json(
        { error: 'cultureCode and scientificName are required' },
        { status: 400 }
      );
    }

    const maxOrder = await prisma.cultureAntibiotic.aggregate({
      where: { cultureCode },
      _max: { antiNum: true },
    });

    const created = await prisma.cultureAntibiotic.upsert({
      where: {
        cultureCode_scientificName: { cultureCode, scientificName },
      },
      update: {
        cultureName,
        symbol,
        sensitivityThreshold,
        allowPregnant,
        allowChildren,
        commercialNamesJson: JSON.stringify(commercialNames),
      },
      create: {
        cultureCode,
        cultureName,
        antiNum: (maxOrder._max.antiNum || 0) + 1,
        symbol,
        scientificName,
        sensitivityThreshold,
        unit: 'mm',
        allowPregnant,
        allowChildren,
        commercialNamesJson: JSON.stringify(commercialNames),
      },
    });

    return NextResponse.json(
      {
        ...created,
        commercialNames,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('POST /api/antibiotics error:', error);
    return NextResponse.json({ error: error.message || 'Database error' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireRoleSession(['doctor', 'technician']);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const id = String(body?.id || '').trim();
    if (!id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }

    const scientificName = String(body?.scientificName || '').trim();
    if (!scientificName) {
      return NextResponse.json({ error: 'scientificName is required' }, { status: 400 });
    }

    const commercialNames = normalizeCommercials(body?.commercialNames);

    const updated = await prisma.cultureAntibiotic.update({
      where: { id },
      data: {
        symbol: String(body?.symbol || '').trim(),
        scientificName,
        sensitivityThreshold: String(body?.sensitivityThreshold || '> 18 mm').trim() || '> 18 mm',
        allowPregnant: body?.allowPregnant !== false,
        allowChildren: body?.allowChildren !== false,
        commercialNamesJson: JSON.stringify(commercialNames),
      },
    });

    return NextResponse.json({
      ...updated,
      commercialNames,
    });
  } catch (error: any) {
    console.error('PATCH /api/antibiotics error:', error);
    return NextResponse.json({ error: error.message || 'Database error' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireRoleSession(['doctor', 'technician']);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }
    await prisma.cultureAntibiotic.delete({ where: { id } });
    return NextResponse.json({ deleted: true, id });
  } catch (error: any) {
    console.error('DELETE /api/antibiotics error:', error);
    return NextResponse.json({ error: error.message || 'Database error' }, { status: 500 });
  }
}
