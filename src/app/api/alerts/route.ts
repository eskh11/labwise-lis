import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuthenticatedSession } from '@/lib/auth';
import { ensureBackupSchedulerStarted } from '@/lib/backupScheduler';

export const dynamic = 'force-dynamic';

const ALERT_FLAGS = ['critical', 'critical_low', 'critical_high', 'panic', 'high'];
const ALERT_WINDOW_MS = 24 * 60 * 60 * 1000;

export async function GET() {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  ensureBackupSchedulerStarted();
  try {
    const cutoff24h = new Date(Date.now() - ALERT_WINDOW_MS);
    const alertWhere = {
      flag: {
        in: ALERT_FLAGS,
      },
      enteredAt: { gte: cutoff24h },
      alertNotifiedAt: null,
    };

    const [criticalResults, criticalTotalCount, statOrdersCount] = await Promise.all([
      prisma.testResult.findMany({
        where: alertWhere,
        take: 25,
        orderBy: { enteredAt: 'desc' },
        select: {
          id: true,
          orderId: true,
          resultValue: true,
          numericValue: true,
          flag: true,
          enteredAt: true,
          testDefinition: {
            select: { name: true, nameAr: true, unit: true },
          },
          order: {
            select: {
              orderNumber: true,
              patient: {
                select: { name: true, nameAr: true, patientCode: true },
              },
            },
          },
        },
      }),
      prisma.testResult.count({
        where: alertWhere,
      }),
      prisma.order.count({
        where: {
          priority: 'stat',
          status: { in: ['registered', 'pending', 'in_progress'] },
        },
      }),
    ]);

    const formatted = criticalResults.map((r) => ({
      id: r.id,
      orderId: r.orderId,
      orderNumber: r.order?.orderNumber || '—',
      patientName: r.order?.patient?.nameAr || r.order?.patient?.name || 'مريض',
      patientCode: r.order?.patient?.patientCode || '',
      testName: r.testDefinition?.nameAr || r.testDefinition?.name || 'فحص مخبري',
      value: r.resultValue || (r.numericValue !== null ? String(r.numericValue) : '—'),
      unit: r.testDefinition?.unit || '',
      flag: r.flag || 'critical',
      enteredAt: r.enteredAt.toISOString(),
    }));

    return NextResponse.json({
      criticalCount: criticalTotalCount,
      statOrdersCount,
      alerts: formatted,
    });
  } catch (err) {
    console.error('Failed to fetch alerts:', err);
    return NextResponse.json({
      criticalCount: 0,
      statOrdersCount: 0,
      alerts: [],
    });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const body = await request.json();
    const ids: string[] = Array.isArray(body?.ids)
      ? body.ids.filter((v: unknown): v is string => typeof v === 'string' && v.trim().length > 0)
      : typeof body?.id === 'string' && body.id.trim().length > 0
      ? [body.id.trim()]
      : [];

    if (ids.length === 0) {
      return NextResponse.json({ error: 'Alert id or ids array is required' }, { status: 400 });
    }

    const notifiedBy = auth.session.fullName || auth.session.username || null;
    const notifiedAt = new Date();

    const updated = await prisma.testResult.updateMany({
      where: {
        id: { in: ids },
      },
      data: {
        alertNotifiedAt: notifiedAt,
        alertNotifiedBy: notifiedBy,
      },
    });

    return NextResponse.json({
      success: true,
      updatedCount: updated.count,
      alertNotifiedAt: notifiedAt.toISOString(),
    });
  } catch (err: any) {
    console.error('Failed to mark critical alert notified:', err);
    return NextResponse.json({ error: err?.message || 'Failed to update alert' }, { status: 500 });
  }
}
