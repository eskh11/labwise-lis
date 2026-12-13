import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdminSession, requireRoleSession } from '@/lib/auth';

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireRoleSession(['doctor', 'technician']);
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const id = params.id;
    const body = await request.json();
    const { name, category, unit, minStock, expiryDate, supplier, unitCost, lotNumber } = body;

    const updated = await prisma.inventoryItem.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(category && { category }),
        ...(unit && { unit }),
        ...(minStock !== undefined && { minStock: parseFloat(minStock) }),
        ...(expiryDate !== undefined && { expiryDate: expiryDate ? new Date(expiryDate) : null }),
        ...(supplier !== undefined && { supplier }),
        ...(unitCost !== undefined && { unitCost: parseFloat(unitCost) }),
        ...(lotNumber !== undefined && { lotNumber }),
      },
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    console.error('Error updating inventory item:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireAdminSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const id = params.id;
    await prisma.inventoryItem.delete({
      where: { id },
    });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting inventory item:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
