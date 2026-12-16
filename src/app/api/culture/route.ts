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
              testResults: { include: { testDefinition: true } },
            },
          },
        },
      });
      return NextResponse.json(culture);
    }

    const cultures = await prisma.cultureResult.findMany({
      include: {
        order: {
          include: {
            patient: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 60,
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
    const {
      orderId,
      cultureCode,
      cultureName,
      specimenType,
      organism,
      organismB,
      organismC,
      cultureCondition,
      colonyCount,
      sensitivitiesJson,
      pairedMicroJson,
      reportOptionsJson,
      comment,
    } = body;

    if (!orderId || !specimenType) {
      return NextResponse.json(
        { error: 'orderId and specimenType are required' },
        { status: 400 }
      );
    }

    const existing = await prisma.cultureResult.findFirst({
      where: { orderId },
    });

    const serializeJson = (val: unknown, fallback: string) => {
      if (val === undefined || val === null) return fallback;
      return typeof val === 'string' ? val : JSON.stringify(val);
    };

    const dataPayload = {
      cultureCode: cultureCode ? String(cultureCode) : null,
      cultureName: cultureName ? String(cultureName) : null,
      specimenType: String(specimenType),
      organism: String(organism || 'No growth'),
      organismB: organismB ? String(organismB).trim() || null : null,
      organismC: organismC ? String(organismC).trim() || null : null,
      cultureCondition: cultureCondition ? String(cultureCondition).trim() || null : null,
      colonyCount: colonyCount ? String(colonyCount).trim() || null : null,
      sensitivitiesJson: serializeJson(sensitivitiesJson, '[]'),
      pairedMicroJson: pairedMicroJson ? serializeJson(pairedMicroJson, 'null') : null,
      reportOptionsJson: reportOptionsJson ? serializeJson(reportOptionsJson, '{}') : null,
      comment: comment ? String(comment) : null,
    };

    let result;
    if (existing) {
      result = await prisma.cultureResult.update({
        where: { id: existing.id },
        data: dataPayload,
      });
    } else {
      result = await prisma.cultureResult.create({
        data: {
          orderId,
          ...dataPayload,
        },
      });
    }

    // Update CULTURE OrderTest status and order status without downgrading verified/delivered orders
    const currentOrder = await prisma.order.findUnique({
      where: { id: orderId },
      select: { status: true },
    });

    const cultureCat = await prisma.testCategory.findUnique({
      where: { code: 'CULTURE' },
      select: { id: true },
    });
    if (cultureCat) {
      await prisma.orderTest.updateMany({
        where: { orderId, categoryId: cultureCat.id, status: { not: 'verified' } },
        data: { status: 'completed' },
      });
    }

    if (currentOrder && !['verified', 'delivered'].includes(currentOrder.status)) {
      await prisma.order.update({
        where: { id: orderId },
        data: {
          status: 'completed',
          completedAt: new Date(),
        },
      });
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error: any) {
    console.error('Error saving culture result:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
