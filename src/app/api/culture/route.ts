import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuthenticatedSession, requireRoleSession } from '@/lib/auth';

const CUSTOM_COMMENT_PRESETS_KEY = 'culture_custom_comment_presets';

interface CustomCommentPreset {
  id: string;
  label: string;
  text: string;
}

async function readCustomCommentPresets(): Promise<CustomCommentPreset[]> {
  const row = await prisma.labSetting.findUnique({
    where: { key: CUSTOM_COMMENT_PRESETS_KEY },
  });
  if (!row?.value) return [];
  try {
    const parsed = JSON.parse(row.value);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.text === 'string' && item.text.trim().length > 0)
      .map((item) => ({
        id: String(item.id || `custom-${Date.now()}`),
        label: String(item.label || item.text.trim().slice(0, 32)),
        text: String(item.text).trim(),
      }));
  } catch {
    return [];
  }
}

export async function GET(request: Request) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const { searchParams } = new URL(request.url);
    if (searchParams.get('presets') === '1') {
      const presets = await readCustomCommentPresets();
      return NextResponse.json({ presets });
    }
    const orderId = searchParams.get('orderId');
    const cultureResultId = searchParams.get('id') || searchParams.get('cultureResultId');
    const cultureCode = searchParams.get('cultureCode');
    const returnAll = searchParams.get('all') === '1';

    if (orderId) {
      const include = {
        order: {
          include: {
            patient: true,
            testResults: { include: { testDefinition: true } },
          },
        },
      } as const;

      if (returnAll) {
        const cultures = await prisma.cultureResult.findMany({
          where: { orderId },
          orderBy: { createdAt: 'asc' },
          include,
        });
        return NextResponse.json(cultures);
      }

      const where: { orderId: string; id?: string; cultureCode?: string } = { orderId };
      if (cultureResultId) where.id = cultureResultId;
      else if (cultureCode) where.cultureCode = cultureCode;

      const culture = await prisma.cultureResult.findFirst({
        where,
        orderBy: { createdAt: 'asc' },
        include,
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
      id,
      cultureResultId,
      createNew,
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

    const targetId = String(cultureResultId || id || '').trim();
    const trimmedCode = cultureCode ? String(cultureCode).trim() : '';

    let existing = null;
    if (targetId) {
      existing = await prisma.cultureResult.findFirst({
        where: { id: targetId, orderId },
      });
      if (!existing) {
        return NextResponse.json(
          { error: 'Culture result record not found for this order' },
          { status: 404 }
        );
      }
    } else if (!createNew) {
      if (trimmedCode) {
        existing = await prisma.cultureResult.findFirst({
          where: { orderId, cultureCode: trimmedCode },
          orderBy: { createdAt: 'asc' },
        });
      } else {
        existing = await prisma.cultureResult.findFirst({
          where: { orderId },
          orderBy: { createdAt: 'asc' },
        });
      }
    }

    const serializeJson = (val: unknown, fallback: string) => {
      if (val === undefined || val === null) return fallback;
      return typeof val === 'string' ? val : JSON.stringify(val);
    };

    const dataPayload = {
      cultureCode: trimmedCode || null,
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
    const [currentOrder, cultureCat, savedCultures] = await Promise.all([
      prisma.order.findUnique({
        where: { id: orderId },
        select: { status: true },
      }),
      prisma.testCategory.findUnique({
        where: { code: 'CULTURE' },
        select: { id: true },
      }),
      prisma.cultureResult.findMany({
        where: { orderId },
        select: { id: true, cultureCode: true },
      }),
    ]);

    let allOrderedCulturesCompleted = true;

    if (cultureCat) {
      const cultureOrderTests = await prisma.orderTest.findMany({
        where: { orderId, categoryId: cultureCat.id },
        include: { testDefinition: { select: { code: true } } },
        orderBy: { createdAt: 'asc' },
      });
      const namedTests = cultureOrderTests.filter((ot) =>
        /^CULT_1\d{2}$/i.test(String(ot.testDefinition?.code || ''))
      );

      if (namedTests.length > 1) {
        // Count saved results per cultureCode so duplicate ordered codes (e.g. 2x CULT_106) are tracked 1-to-1
        const savedCountByCode = new Map<string, number>();
        for (const sc of savedCultures) {
          const code = String(sc.cultureCode || '').trim();
          if (code) savedCountByCode.set(code, (savedCountByCode.get(code) || 0) + 1);
        }

        const matchedIds: string[] = [];
        for (const ot of namedTests) {
          const code = String(ot.testDefinition?.code || '').replace(/^CULT_/i, '');
          const remaining = savedCountByCode.get(code) || 0;
          if (remaining > 0) {
            savedCountByCode.set(code, remaining - 1);
            if (ot.status !== 'verified') matchedIds.push(ot.id);
          } else {
            allOrderedCulturesCompleted = false;
          }
        }

        if (matchedIds.length > 0) {
          await prisma.orderTest.updateMany({
            where: { id: { in: matchedIds }, status: { not: 'verified' } },
            data: { status: 'completed' },
          });
        }

        if (allOrderedCulturesCompleted) {
          await prisma.orderTest.updateMany({
            where: { orderId, categoryId: cultureCat.id, status: { not: 'verified' } },
            data: { status: 'completed' },
          });
        }
      } else {
        await prisma.orderTest.updateMany({
          where: { orderId, categoryId: cultureCat.id, status: { not: 'verified' } },
          data: { status: 'completed' },
        });
      }
    }

    if (currentOrder && !['verified', 'delivered'].includes(currentOrder.status)) {
      if (allOrderedCulturesCompleted) {
        await prisma.order.update({
          where: { id: orderId },
          data: {
            status: 'completed',
            completedAt: new Date(),
          },
        });
      } else if (currentOrder.status === 'registered') {
        await prisma.order.update({
          where: { id: orderId },
          data: { status: 'in_progress' },
        });
      }
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error: any) {
    console.error('Error saving culture result:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireRoleSession(['doctor', 'technician']);
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const body = await request.json();
    const action = String(body?.action || 'add');
    const current = await readCustomCommentPresets();

    let next: CustomCommentPreset[];
    if (action === 'delete') {
      const targetId = String(body?.id || '').trim();
      if (!targetId) {
        return NextResponse.json({ error: 'Preset id is required' }, { status: 400 });
      }
      next = current.filter((p) => p.id !== targetId);
    } else {
      const text = String(body?.text || '').trim();
      if (!text) {
        return NextResponse.json({ error: 'Comment text is required' }, { status: 400 });
      }
      const rawLabel = String(body?.label || '').trim();
      const label = rawLabel || (text.length > 34 ? `${text.slice(0, 32)}…` : text);
      if (current.some((p) => p.text === text)) {
        return NextResponse.json({ presets: current });
      }
      next = [
        ...current,
        {
          id: `cc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          label,
          text,
        },
      ];
    }

    await prisma.labSetting.upsert({
      where: { key: CUSTOM_COMMENT_PRESETS_KEY },
      update: { value: JSON.stringify(next), category: 'culture' },
      create: {
        key: CUSTOM_COMMENT_PRESETS_KEY,
        value: JSON.stringify(next),
        category: 'culture',
      },
    });

    return NextResponse.json({ presets: next });
  } catch (error: any) {
    console.error('Error updating culture comment presets:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
