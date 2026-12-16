import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuthenticatedSession, requireRoleSession } from '@/lib/auth';

export async function GET(
  _request: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { orderId } = await context.params;
    const reports = await prisma.microscopyImageReport.findMany({
      where: { orderId },
      orderBy: { createdAt: 'asc' },
    });
    return NextResponse.json(reports);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  const auth = await requireRoleSession(['doctor', 'technician']);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { orderId } = await context.params;
    const body = await request.json();
    const categoryCode = String(body?.categoryCode || 'GENERAL').trim().toUpperCase();
    const title = String(body?.title || `MICROSCOPY IMAGE REPORT (${categoryCode})`).trim();
    const caption = body?.caption ? String(body.caption).trim() : null;
    const images = Array.isArray(body?.images) ? body.images.slice(0, 4) : [];

    const saved = await prisma.microscopyImageReport.upsert({
      where: {
        orderId_categoryCode: { orderId, categoryCode },
      },
      update: {
        title,
        caption,
        imagesJson: JSON.stringify(images),
      },
      create: {
        orderId,
        categoryCode,
        title,
        caption,
        imagesJson: JSON.stringify(images),
      },
    });

    return NextResponse.json(saved);
  } catch (error: any) {
    console.error('POST microscopy images error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  const auth = await requireRoleSession(['doctor', 'technician']);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { orderId } = await context.params;
    const { searchParams } = new URL(request.url);
    const categoryCode = String(searchParams.get('categoryCode') || 'GENERAL').toUpperCase();

    await prisma.microscopyImageReport.deleteMany({
      where: { orderId, categoryCode },
    });
    return NextResponse.json({ deleted: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
