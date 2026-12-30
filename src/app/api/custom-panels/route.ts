import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuthenticatedSession, requireRoleSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const panels = await prisma.customTestPanel.findMany({
      orderBy: [
        { sortOrder: 'asc' },
        { createdAt: 'desc' },
      ],
    });

    return NextResponse.json(panels);
  } catch (error) {
    console.error('GET /api/custom-panels error:', error);
    return NextResponse.json({ error: 'Failed to load custom panels' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireRoleSession(['doctor', 'technician']);
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const data = await request.json();

    const name = data.name?.trim();
    const nameAr = data.nameAr?.trim() || name;
    const department = data.department?.trim() || null;
    const categoryIds = Array.isArray(data.categoryIds)
      ? JSON.stringify(data.categoryIds)
      : data.categoryIds || '[]';
    const testCodes = Array.isArray(data.testCodes)
      ? JSON.stringify(data.testCodes)
      : data.testCodes || null;

    if (!name && !nameAr) {
      return NextResponse.json(
        { error: 'Panel name is required / يجب إدخال اسم الباقة' },
        { status: 400 }
      );
    }

    const count = await prisma.customTestPanel.count();

    const panel = await prisma.customTestPanel.create({
      data: {
        name: name || nameAr,
        nameAr: nameAr || name,
        department,
        categoryIds,
        testCodes,
        sortOrder: count + 1,
      },
    });

    return NextResponse.json(panel);
  } catch (error) {
    console.error('POST /api/custom-panels error:', error);
    return NextResponse.json({ error: 'Failed to create custom panel' }, { status: 500 });
  }
}
