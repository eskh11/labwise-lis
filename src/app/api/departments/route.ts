import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdminSession, requireAuthenticatedSession } from '@/lib/auth';

export async function GET() {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const departments = await prisma.hospitalDepartment.findMany({
      orderBy: [
        { sortOrder: 'asc' },
        { nameAr: 'asc' },
      ],
    });

    return NextResponse.json(departments);
  } catch (error) {
    console.error('GET /api/departments error:', error);
    return NextResponse.json({ error: 'Failed to load departments' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const data = await request.json();
    const name = data.name?.trim();
    const nameAr = data.nameAr?.trim() || name;

    if (!name) {
      return NextResponse.json({ error: 'Department name is required' }, { status: 400 });
    }

    // Check if department already exists (by name or nameAr)
    let existing = await prisma.hospitalDepartment.findFirst({
      where: {
        OR: [
          { name: { equals: name } },
          { nameAr: { equals: nameAr } },
        ],
      },
    });

    if (existing) {
      return NextResponse.json(existing);
    }

    const count = await prisma.hospitalDepartment.count();

    const created = await prisma.hospitalDepartment.create({
      data: {
        name,
        nameAr,
        sortOrder: count + 1,
      },
    });

    return NextResponse.json(created);
  } catch (error) {
    console.error('POST /api/departments error:', error);
    return NextResponse.json({ error: 'Failed to create department' }, { status: 500 });
  }
}
