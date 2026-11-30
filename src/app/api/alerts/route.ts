import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureBackupSchedulerStarted } from '@/lib/backupScheduler';

export const dynamic = 'force-dynamic';

export async function GET() {
  ensureBackupSchedulerStarted();
  try {
    const [criticalResults, statOrdersCount] = await Promise.all([
      prisma.testResult.findMany({
        where: {
          flag: {
            in: ['critical', 'critical_low', 'critical_high', 'panic', 'high'],
          },
        },
        take: 6,
        orderBy: { enteredAt: 'desc' },
        select: {
          id: true,
          orderId: true,
          resultValue: true,
          numericValue: true,
          flag: true,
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
    }));

    return NextResponse.json({
      criticalCount: formatted.length,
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
