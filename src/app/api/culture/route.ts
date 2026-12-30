import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuthenticatedSession, requireRoleSession } from '@/lib/auth';
import {
  isCultureResultVerified,
  parseCultureReportOptions,
  parseOrderReportConfig,
} from '@/lib/reportAppearance';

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
    const compact = searchParams.get('compact') === '1';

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
          ...(compact ? {} : { include }),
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

    const incomingOpts = parseCultureReportOptions(
      reportOptionsJson ? serializeJson(reportOptionsJson, '{}') : null
    );
    const existingOpts = parseCultureReportOptions(existing?.reportOptionsJson);

    const nextSensitivities = serializeJson(sensitivitiesJson, '[]');
    const nextPairedMicro = pairedMicroJson ? serializeJson(pairedMicroJson, 'null') : null;
    const nextCultureCode = trimmedCode || null;
    const nextCultureName = cultureName ? String(cultureName) : null;
    const nextSpecimenType = String(specimenType);
    const nextOrganism = String(organism || 'No growth');
    const nextOrganismB = organismB ? String(organismB).trim() || null : null;
    const nextOrganismC = organismC ? String(organismC).trim() || null : null;
    const nextCultureCondition = cultureCondition ? String(cultureCondition).trim() || null : null;
    const nextColonyCount = colonyCount ? String(colonyCount).trim() || null : null;
    const nextComment = comment ? String(comment) : null;

    const clinicalChanged =
      !existing ||
      (existing.cultureCode || null) !== nextCultureCode ||
      (existing.cultureName || null) !== nextCultureName ||
      existing.specimenType !== nextSpecimenType ||
      existing.organism !== nextOrganism ||
      (existing.organismB || null) !== nextOrganismB ||
      (existing.organismC || null) !== nextOrganismC ||
      (existing.cultureCondition || null) !== nextCultureCondition ||
      (existing.colonyCount || null) !== nextColonyCount ||
      existing.sensitivitiesJson !== nextSensitivities ||
      (existing.pairedMicroJson || null) !== nextPairedMicro ||
      (existing.comment || null) !== nextComment;

    const wasVerified = existingOpts.verified === true;
    const verificationReset = Boolean(existing && wasVerified && clinicalChanged);

    // Verification state is controlled exclusively via /api/results/verify.
    // Saving clinical edits to a verified culture resets verification so stale results never print.
    const nextReportOptions = {
      ...existingOpts,
      showCommercialNames:
        incomingOpts.showCommercialNames !== undefined
          ? incomingOpts.showCommercialNames
          : existingOpts.showCommercialNames !== false,
      verified: verificationReset ? false : existing ? wasVerified : false,
      verifiedAt: verificationReset ? null : existing ? existingOpts.verifiedAt ?? null : null,
      verifiedBy: verificationReset ? null : existing ? existingOpts.verifiedBy ?? null : null,
      verifiedByName: verificationReset
        ? null
        : existing
        ? existingOpts.verifiedByName ?? null
        : null,
    };

    const dataPayload = {
      cultureCode: nextCultureCode,
      cultureName: nextCultureName,
      specimenType: nextSpecimenType,
      organism: nextOrganism,
      organismB: nextOrganismB,
      organismC: nextOrganismC,
      cultureCondition: nextCultureCondition,
      colonyCount: nextColonyCount,
      sensitivitiesJson: nextSensitivities,
      pairedMicroJson: nextPairedMicro,
      reportOptionsJson: JSON.stringify(nextReportOptions),
      comment: nextComment,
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

    // Update CULTURE OrderTest status and order status without silently keeping stale verification
    const [currentOrder, cultureCat, savedCultures] = await Promise.all([
      prisma.order.findUnique({
        where: { id: orderId },
        select: { status: true, reportConfigJson: true },
      }),
      prisma.testCategory.findUnique({
        where: { code: 'CULTURE' },
        select: { id: true },
      }),
      prisma.cultureResult.findMany({
        where: { orderId },
        select: { id: true, cultureCode: true, reportOptionsJson: true },
      }),
    ]);

    const allCulturesVerified =
      savedCultures.length > 0 && savedCultures.every((c) => isCultureResultVerified(c));
    const parsedConfig = parseOrderReportConfig(currentOrder?.reportConfigJson);
    const shouldSyncConfig = Boolean(parsedConfig.cultureVerified) !== allCulturesVerified;
    const nextConfigJson = shouldSyncConfig
      ? JSON.stringify({ ...parsedConfig, cultureVerified: allCulturesVerified })
      : undefined;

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

      if (verificationReset || !allCulturesVerified) {
        await prisma.orderTest.updateMany({
          where: { orderId, categoryId: cultureCat.id, status: 'verified' },
          data: { status: 'completed' },
        });
      }
    }

    if (currentOrder) {
      let nextStatus = currentOrder.status;
      if (currentOrder.status !== 'delivered' && currentOrder.status !== 'cancelled') {
        if (currentOrder.status === 'verified' && !allCulturesVerified) {
          nextStatus = allOrderedCulturesCompleted ? 'completed' : 'in_progress';
        } else if (currentOrder.status !== 'verified') {
          if (allOrderedCulturesCompleted) {
            nextStatus = 'completed';
          } else if (currentOrder.status === 'registered') {
            nextStatus = 'in_progress';
          }
        }
      }

      if (nextStatus !== currentOrder.status || nextConfigJson !== undefined) {
        await prisma.order.update({
          where: { id: orderId },
          data: {
            ...(nextStatus !== currentOrder.status
              ? {
                  status: nextStatus,
                  ...(nextStatus === 'completed' ? { completedAt: new Date() } : {}),
                }
              : {}),
            ...(nextConfigJson !== undefined ? { reportConfigJson: nextConfigJson } : {}),
          },
        });
      }
    }

    return NextResponse.json(
      { ...result, verificationReset },
      { status: 201 }
    );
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

export async function DELETE(request: Request) {
  const auth = await requireRoleSession(['doctor', 'technician']);
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const { searchParams } = new URL(request.url);
    let orderId = String(searchParams.get('orderId') || '').trim();
    let cultureResultId = String(
      searchParams.get('id') || searchParams.get('cultureResultId') || ''
    ).trim();
    let orderTestId = String(searchParams.get('orderTestId') || '').trim();

    if (!orderId && (!cultureResultId || !orderTestId)) {
      const body = await request.json().catch(() => null);
      if (body && typeof body === 'object') {
        orderId = orderId || String(body.orderId || '').trim();
        cultureResultId =
          cultureResultId || String(body.cultureResultId || body.id || '').trim();
        orderTestId = orderTestId || String(body.orderTestId || '').trim();
      }
    }

    if (!orderId || (!cultureResultId && !orderTestId)) {
      return NextResponse.json(
        { error: 'orderId and at least one of cultureResultId or orderTestId are required' },
        { status: 400 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, status: true, reportConfigJson: true },
    });
    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const txResult = await prisma.$transaction(async (tx) => {
      let deletedCultureResultId: string | null = null;
      let deletedOrderTestId: string | null = null;

      if (cultureResultId) {
        const target = await tx.cultureResult.findFirst({
          where: { id: cultureResultId, orderId },
          select: { id: true },
        });
        if (!target) {
          return { notFound: 'Culture result not found for this order' as const };
        }
        await tx.cultureResult.delete({ where: { id: target.id } });
        deletedCultureResultId = target.id;
      }

      if (orderTestId) {
        const targetOt = await tx.orderTest.findFirst({
          where: { id: orderTestId, orderId },
          include: { category: { select: { code: true } } },
        });
        if (!targetOt) {
          return { notFound: 'Ordered culture test not found for this order' as const };
        }
        if (String(targetOt.category?.code || '').toUpperCase() !== 'CULTURE') {
          return { badRequest: 'Only CULTURE order tests can be removed from this endpoint' as const };
        }
        await tx.orderTest.delete({ where: { id: targetOt.id } });
        deletedOrderTestId = targetOt.id;
      }

      const [remainingCultures, remainingOrderTests, allTestResults] = await Promise.all([
        tx.cultureResult.findMany({
          where: { orderId },
          orderBy: { createdAt: 'asc' },
        }),
        tx.orderTest.findMany({
          where: { orderId },
          include: {
            category: { include: { tests: true } },
            testDefinition: true,
          },
          orderBy: { createdAt: 'asc' },
        }),
        tx.testResult.findMany({
          where: { orderId },
          select: { resultValue: true, verifiedAt: true },
        }),
      ]);

      let nextTotalAmount: number | undefined;
      if (deletedOrderTestId) {
        let total = 0;
        for (const ot of remainingOrderTests) {
          if (ot.price && ot.price > 0) {
            total += ot.price;
          } else if (ot.testDefinition?.price) {
            total += ot.testDefinition.price;
          } else if (ot.category?.tests) {
            total += ot.category.tests.reduce((s, t) => s + (t.price || 0), 0) || 50;
          } else {
            total += 50;
          }
        }
        nextTotalAmount = total;
      }

      const parsedConfig = parseOrderReportConfig(order.reportConfigJson);
      const allCulturesVerified =
        remainingCultures.length > 0 &&
        remainingCultures.every((c) => isCultureResultVerified(c));
      const nextConfigJson = JSON.stringify({
        ...parsedConfig,
        cultureVerified: allCulturesVerified,
      });

      const enteredResults = allTestResults.filter(
        (r) =>
          r.resultValue !== null &&
          r.resultValue !== undefined &&
          String(r.resultValue).trim() !== ''
      );
      const hasAnyRecord = enteredResults.length > 0 || remainingCultures.length > 0;
      const allEnteredVerified =
        enteredResults.length > 0
          ? enteredResults.every((r) => Boolean(r.verifiedAt))
          : true;
      const isCultureSatisfied = remainingCultures.length > 0 ? allCulturesVerified : true;

      let nextOrderStatus = order.status;
      if (order.status !== 'delivered' && order.status !== 'cancelled') {
        if (!hasAnyRecord) {
          nextOrderStatus = 'registered';
        } else if (order.status === 'verified') {
          nextOrderStatus = allEnteredVerified && isCultureSatisfied ? 'verified' : 'completed';
        } else if (allEnteredVerified && isCultureSatisfied && remainingCultures.length === 0) {
          nextOrderStatus = enteredResults.length > 0 ? 'verified' : 'registered';
        } else {
          const remainingNamedCultureTests = remainingOrderTests.filter(
            (ot) =>
              String(ot.category?.code || '').toUpperCase() === 'CULTURE' &&
              /^CULT_1\d{2}$/i.test(String(ot.testDefinition?.code || ''))
          );
          if (remainingNamedCultureTests.length > 0) {
            const avail = new Map<string, number>();
            for (const c of remainingCultures) {
              const code = String(c.cultureCode || '').trim();
              if (code) avail.set(code, (avail.get(code) || 0) + 1);
            }
            const allMatched = remainingNamedCultureTests.every((ot) => {
              const code = String(ot.testDefinition?.code || '').replace(/^CULT_/i, '');
              const rem = avail.get(code) || 0;
              if (rem > 0) {
                avail.set(code, rem - 1);
                return true;
              }
              return false;
            });
            nextOrderStatus = allMatched ? 'completed' : 'in_progress';
          }
        }
      }

      await tx.order.update({
        where: { id: orderId },
        data: {
          reportConfigJson: nextConfigJson,
          ...(nextOrderStatus !== order.status ? { status: nextOrderStatus } : {}),
          ...(nextTotalAmount !== undefined ? { totalAmount: nextTotalAmount } : {}),
        },
      });

      return {
        deletedCultureResultId,
        deletedOrderTestId,
        cultureResults: remainingCultures,
        orderTests: remainingOrderTests.map(({ category, ...ot }) => ({
          ...ot,
          category: category ? { id: category.id, code: category.code, name: category.name, nameAr: category.nameAr, sortOrder: category.sortOrder } : undefined,
        })),
        orderStatus: nextOrderStatus,
        cultureVerified: allCulturesVerified,
        totalAmount: nextTotalAmount,
      };
    });

    if ('notFound' in txResult) {
      return NextResponse.json({ error: txResult.notFound }, { status: 404 });
    }
    if ('badRequest' in txResult) {
      return NextResponse.json({ error: txResult.badRequest }, { status: 400 });
    }

    return NextResponse.json({ success: true, ...txResult });
  } catch (error) {
    console.error('Error deleting culture result:', error);
    return NextResponse.json({ error: 'Failed to delete culture result' }, { status: 500 });
  }
}
