import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuthenticatedSession, requireRoleSession } from '@/lib/auth';

export async function GET(request: Request) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const search = searchParams.get('search');
    const filter = searchParams.get('filter'); // 'low_stock', 'expiring', 'expired'

    const where: any = {};

    if (category && category !== 'all') {
      where.category = category;
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { supplier: { contains: search } },
        { lotNumber: { contains: search } },
      ];
    }

    const items = await prisma.inventoryItem.findMany({
      where,
      include: {
        transactions: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
      orderBy: { name: 'asc' },
    });

    const now = new Date();
    const in30Days = new Date();
    in30Days.setDate(in30Days.getDate() + 30);

    // Apply status filter if requested
    let filtered = items;
    if (filter === 'low_stock') {
      filtered = items.filter((item) => item.quantity <= item.minStock);
    } else if (filter === 'expiring') {
      filtered = items.filter(
        (item) => item.expiryDate && new Date(item.expiryDate) > now && new Date(item.expiryDate) <= in30Days
      );
    } else if (filter === 'expired') {
      filtered = items.filter((item) => item.expiryDate && new Date(item.expiryDate) <= now);
    }

    return NextResponse.json(filtered);
  } catch (error: any) {
    console.error('Error fetching inventory items:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireRoleSession(['doctor', 'technician']);
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const body = await request.json();
    const { name, category, unit, quantity, minStock, expiryDate, supplier, unitCost, lotNumber } = body;

    if (!name || !category || !unit) {
      return NextResponse.json(
        { error: 'Name, category, and unit are required' },
        { status: 400 }
      );
    }

    const newItem = await prisma.inventoryItem.create({
      data: {
        name,
        category,
        unit,
        quantity: parseFloat(quantity) || 0,
        minStock: parseFloat(minStock) || 0,
        expiryDate: expiryDate ? new Date(expiryDate) : null,
        supplier: supplier || null,
        unitCost: parseFloat(unitCost) || 0,
        lotNumber: lotNumber || null,
      },
    });

    if (newItem.quantity > 0) {
      await prisma.inventoryTransaction.create({
        data: {
          itemId: newItem.id,
          type: 'purchase',
          quantity: newItem.quantity,
          notes: 'Initial stock intake',
        },
      });
    }

    return NextResponse.json(newItem, { status: 201 });
  } catch (error: any) {
    console.error('Error creating inventory item:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
