import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuthenticatedSession, requireRoleSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const panel = await prisma.customTestPanel.findUnique({
      where: { id: params.id },
    });

    if (!panel) {
      return NextResponse.json({ error: 'Panel not found' }, { status: 404 });
    }

    return NextResponse.json(panel);
  } catch (error) {
    console.error('GET /api/custom-panels/[id] error:', error);
    return NextResponse.json({ error: 'Failed to load panel' }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireRoleSession(['doctor', 'technician']);
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const data = await request.json();

    const name = data.name?.trim();
    const nameAr = data.nameAr?.trim() || name;
    const department = data.department !== undefined ? (data.department?.trim() || null) : undefined;
    const categoryIds = data.categoryIds !== undefined
      ? Array.isArray(data.categoryIds)
        ? JSON.stringify(data.categoryIds)
        : data.categoryIds
      : undefined;
    const testCodes = data.testCodes !== undefined
      ? Array.isArray(data.testCodes)
        ? JSON.stringify(data.testCodes)
        : data.testCodes
      : undefined;

    const updateData: any = {};
    if (name) updateData.name = name;
    if (nameAr) updateData.nameAr = nameAr;
    if (department !== undefined) updateData.department = department;
    if (categoryIds !== undefined) updateData.categoryIds = categoryIds;
    if (testCodes !== undefined) updateData.testCodes = testCodes;

    const updated = await prisma.customTestPanel.update({
      where: { id: params.id },
      data: updateData,
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PUT /api/custom-panels/[id] error:', error);
    return NextResponse.json({ error: 'Failed to update panel' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireRoleSession(['doctor', 'technician']);
  if (auth.errorResponse) return auth.errorResponse;
  try {
    await prisma.customTestPanel.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ success: true, message: 'Panel deleted successfully' });
  } catch (error) {
    console.error('DELETE /api/custom-panels/[id] error:', error);
    return NextResponse.json({ error: 'Failed to delete panel' }, { status: 500 });
  }
}
