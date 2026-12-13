import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuthenticatedSession, requireRoleSession } from '@/lib/auth';

export async function GET(request: Request) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const { searchParams } = new URL(request.url);
    const orderId = searchParams.get('orderId');

    if (orderId) {
      const culture = await prisma.cultureResult.findFirst({
        where: { orderId },
        include: {
          order: {
            include: {
              patient: true,
            },
          },
        },
      });
      return NextResponse.json(culture);
    }

    // List recent culture records
    const cultures = await prisma.cultureResult.findMany({
      include: {
        order: {
          include: {
            patient: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return NextResponse.json(cultures);
  } catch (error: any) {
    console.error('Error fetching culture results:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireRoleSession(['doctor', 'technician']);
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const body = await request.json();
    const { orderId, specimenType, organism, colonyCount, sensitivitiesJson, comment } = body;

    if (!orderId || !specimenType) {
      return NextResponse.json(
        { error: 'orderId and specimenType are required' },
        { status: 400 }
      );
    }

    // Upsert culture result for this order
    const existing = await prisma.cultureResult.findFirst({
      where: { orderId },
    });

    let result;
    if (existing) {
      result = await prisma.cultureResult.update({
        where: { id: existing.id },
        data: {
          specimenType,
          organism: organism || 'No growth',
          colonyCount: colonyCount || null,
          sensitivitiesJson: typeof sensitivitiesJson === 'string' ? sensitivitiesJson : JSON.stringify(sensitivitiesJson || []),
          comment: comment || null,
        },
      });
    } else {
      result = await prisma.cultureResult.create({
        data: {
          orderId,
          specimenType,
          organism: organism || 'No growth',
          colonyCount: colonyCount || null,
          sensitivitiesJson: typeof sensitivitiesJson === 'string' ? sensitivitiesJson : JSON.stringify(sensitivitiesJson || []),
          comment: comment || null,
        },
      });
    }

    // Also update order status to completed if not already verified
    await prisma.order.update({
      where: { id: orderId },
      data: {
        status: 'completed',
        completedAt: new Date(),
      },
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error: any) {
    console.error('Error saving culture result:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
