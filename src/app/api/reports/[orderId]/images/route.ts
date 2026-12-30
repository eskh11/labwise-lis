import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireRoleSession } from '@/lib/auth';

const SAFE_IMAGE_DATA_URL_RE = /^data:image\/(?:png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
const SAFE_COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;
const ALLOWED_ANNOTATION_TYPES = new Set(['circle', 'rect', 'number', 'text']);
const MAX_IMAGE_DATA_URL_LEN = 3_500_000; // ~2.6 MB binary
const MAX_TOTAL_IMAGES_JSON_LEN = 10_000_000;

function sanitizeAnnotation(raw: any, index: number) {
  const type = ALLOWED_ANNOTATION_TYPES.has(String(raw?.type)) ? String(raw.type) : 'circle';
  const clampNum = (v: unknown, min: number, max: number, fallback: number) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  };
  return {
    id: typeof raw?.id === 'string' && raw.id.length <= 64 ? raw.id : `ann-${index}`,
    type,
    x: clampNum(raw?.x, 0, 100, 50),
    y: clampNum(raw?.y, 0, 100, 50),
    ...(raw?.w !== undefined ? { w: clampNum(raw.w, 1, 100, 16) } : {}),
    ...(raw?.h !== undefined ? { h: clampNum(raw.h, 1, 100, 20) } : {}),
    ...(typeof raw?.text === 'string' ? { text: raw.text.slice(0, 120) } : {}),
    ...(typeof raw?.color === 'string' && SAFE_COLOR_RE.test(raw.color)
      ? { color: raw.color }
      : {}),
    ...(raw?.fontSize !== undefined ? { fontSize: clampNum(raw.fontSize, 8, 48, 15) } : {}),
    ...(typeof raw?.fontFamily === 'string'
      ? { fontFamily: raw.fontFamily.replace(/[^a-zA-Z0-9,\s\-']/g, '').slice(0, 64) }
      : {}),
  };
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  const auth = await requireRoleSession(['doctor', 'technician']);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { orderId } = await context.params;
    const reports = await prisma.microscopyImageReport.findMany({
      where: { orderId },
      orderBy: { createdAt: 'asc' },
    });
    return NextResponse.json(reports);
  } catch (error) {
    console.error('GET microscopy images error:', error);
    return NextResponse.json({ error: 'Failed to load microscopy images' }, { status: 500 });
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
    const categoryCode = String(body?.categoryCode || 'GENERAL')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '')
      .slice(0, 32) || 'GENERAL';
    const title = String(body?.title || `MICROSCOPY IMAGE REPORT (${categoryCode})`)
      .trim()
      .slice(0, 160);
    const caption = body?.caption ? String(body.caption).trim().slice(0, 1000) : null;
    const rawImages = Array.isArray(body?.images) ? body.images.slice(0, 4) : [];

    const validatedImages = [];
    for (let i = 0; i < rawImages.length; i++) {
      const slot = rawImages[i];
      if (!slot || typeof slot !== 'object') continue;
      const dataUrl = typeof slot.dataUrl === 'string' ? slot.dataUrl.trim() : '';
      if (!dataUrl) continue;
      if (dataUrl.length > MAX_IMAGE_DATA_URL_LEN || !SAFE_IMAGE_DATA_URL_RE.test(dataUrl)) {
        return NextResponse.json(
          { error: 'صورة الميكروسكوب غير صالحة — يُسمح فقط بصور PNG/JPEG/WebP/GIF بصيغة Base64 وبحجم أقصى 2.5MB' },
          { status: 400 }
        );
      }
      const annotations = Array.isArray(slot.annotations)
        ? slot.annotations.slice(0, 50).map((ann: any, idx: number) => sanitizeAnnotation(ann, idx))
        : [];
      validatedImages.push({
        slot: Math.max(1, Math.min(4, Number.parseInt(String(slot.slot ?? i + 1), 10) || i + 1)),
        dataUrl,
        caption: typeof slot.caption === 'string' ? slot.caption.trim().slice(0, 400) : undefined,
        annotations,
      });
    }

    const imagesJson = JSON.stringify(validatedImages);
    if (imagesJson.length > MAX_TOTAL_IMAGES_JSON_LEN) {
      return NextResponse.json(
        { error: 'إجمالي حجم صور الميكروسكوب يتجاوز الحد المسموح (10MB)' },
        { status: 400 }
      );
    }

    const saved = await prisma.microscopyImageReport.upsert({
      where: {
        orderId_categoryCode: { orderId, categoryCode },
      },
      update: {
        title,
        caption,
        imagesJson,
      },
      create: {
        orderId,
        categoryCode,
        title,
        caption,
        imagesJson,
      },
    });

    return NextResponse.json(saved);
  } catch (error) {
    console.error('POST microscopy images error:', error);
    return NextResponse.json({ error: 'Failed to save microscopy images' }, { status: 500 });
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
    const categoryCode = String(searchParams.get('categoryCode') || 'GENERAL')
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '')
      .slice(0, 32) || 'GENERAL';

    await prisma.microscopyImageReport.deleteMany({
      where: { orderId, categoryCode },
    });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error('DELETE microscopy images error:', error);
    return NextResponse.json({ error: 'Failed to delete microscopy images' }, { status: 500 });
  }
}
