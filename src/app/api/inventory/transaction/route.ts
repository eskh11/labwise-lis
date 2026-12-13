import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireRoleSession } from '@/lib/auth';

export async function POST(request: Request) {
  const auth = await requireRoleSession(['doctor', 'technician']);
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const body = await request.json();
    const { itemId, type, quantity, notes } = body;

    if (!itemId || !type || quantity === undefined) {
      return NextResponse.json(
        { error: 'itemId, type, and quantity are required' },
        { status: 400 }
      );
    }

    const item = await prisma.inventoryItem.findUnique({
      where: { id: itemId },
    });

    if (!item) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    const numQty = parseFloat(quantity);
    let newTotal = item.quantity;

    if (type === 'purchase') {
      newTotal += numQty;
    } else if (type === 'consume' || type === 'expire') {
      newTotal = Math.max(0, newTotal - numQty);
    } else if (type === 'adjust') {
      newTotal = numQty; // Direct set
    }

    // Run in transaction
    const [transaction, updatedItem] = await prisma.$transaction([
      prisma.inventoryTransaction.create({
        data: {
          itemId,
          type,
          quantity: numQty,
          notes: notes || null,
        },
      }),
      prisma.inventoryItem.update({
        where: { id: itemId },
        data: { quantity: newTotal },
      }),
    ]);

    return NextResponse.json({ transaction, item: updatedItem }, { status: 201 });
  } catch (error: any) {
    console.error('Error recording inventory transaction:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
