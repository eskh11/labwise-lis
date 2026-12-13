import React from 'react';
import prisma from '@/lib/prisma';
import { requireAuthenticatedPage } from '@/lib/auth';
import { ensureDefaultAnalyzersSeeded } from '@/lib/analyzerRegistry';
import { listWindowsComPorts, syncAnalyzerListeners } from '@/lib/analyzerBridge';
import { inspectPreparePcStatus } from '@/lib/analyzerDiscovery';
import AnalyzerClientHub from './AnalyzerClientHub';

export const dynamic = 'force-dynamic';

export default async function AnalyzersPage() {
  await requireAuthenticatedPage();
  await ensureDefaultAnalyzersSeeded();

  const [runtime, devicesRaw, logsRaw, comPorts, ordersRaw, testDefsRaw] = await Promise.all([
    syncAnalyzerListeners(),
    prisma.analyzerDevice.findMany({ orderBy: { createdAt: 'asc' } }),
    prisma.analyzerLog.findMany({ orderBy: { createdAt: 'desc' }, take: 60 }),
    listWindowsComPorts(),
    prisma.order.findMany({
      where: { status: { in: ['registered', 'in_progress', 'completed'] } },
      include: { patient: true },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
    prisma.testDefinition.findMany({
      select: {
        code: true,
        name: true,
        unit: true,
        category: { select: { code: true, name: true } },
      },
      orderBy: [{ category: { sortOrder: 'asc' } }, { sortOrder: 'asc' }, { code: 'asc' }],
    }),
  ]);

  const configuredTcpPorts = Array.from(
    new Set(
      devicesRaw
        .filter((d) => (d.transport === 'tcp_server' || d.transport === 'tcp_client') && d.port > 0)
        .map((d) => d.port)
    )
  );
  const prepareReport = await inspectPreparePcStatus(configuredTcpPorts);

  const devices = devicesRaw.map((d) => ({
    ...d,
    lastSeenAt: d.lastSeenAt ? d.lastSeenAt.toISOString() : null,
    createdAt: d.createdAt.toISOString(),
    updatedAt: d.updatedAt.toISOString(),
  }));

  const logs = logsRaw.map((l) => ({
    ...l,
    createdAt: l.createdAt.toISOString(),
  }));

  const orders = ordersRaw.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    status: o.status,
    patient: {
      id: o.patient.id,
      name: o.patient.name,
      nameAr: o.patient.nameAr,
      patientCode: o.patient.patientCode,
    },
  }));

  const testDefinitions = testDefsRaw.map((t) => ({
    code: t.code,
    name: t.name,
    unit: t.unit,
    categoryCode: t.category?.code || '',
    categoryName: t.category?.name || '',
  }));

  const activeCount = Object.values(runtime).filter(
    (r) => r.state === 'listening' || r.state === 'connected' || r.state === 'watching'
  ).length;

  return (
    <div className="space-y-4 max-w-7xl mx-auto pb-12">
      <AnalyzerClientHub
        initialDevices={devices}
        initialRuntime={runtime}
        initialLogs={logs}
        initialComPorts={comPorts}
        initialOrders={orders}
        initialTestDefinitions={testDefinitions}
        initialPrepareReport={{ ...prepareReport, configuredPorts: configuredTcpPorts }}
        initialActiveCount={activeCount}
      />
    </div>
  );
}
