import React from 'react';
import prisma from '@/lib/prisma';
import { ensureDefaultAnalyzersSeeded } from '@/lib/analyzerRegistry';
import { listWindowsComPorts, syncAnalyzerListeners } from '@/lib/analyzerBridge';
import AnalyzerClientHub from './AnalyzerClientHub';

export const dynamic = 'force-dynamic';

export default async function AnalyzersPage() {
  await ensureDefaultAnalyzersSeeded();

  const [runtime, devicesRaw, logsRaw, comPorts, ordersRaw] = await Promise.all([
    syncAnalyzerListeners(),
    prisma.analyzerDevice.findMany({ orderBy: { createdAt: 'asc' } }),
    prisma.analyzerLog.findMany({ orderBy: { createdAt: 'desc' }, take: 40 }),
    listWindowsComPorts(),
    prisma.order.findMany({
      where: { status: { in: ['registered', 'in_progress', 'completed'] } },
      include: { patient: true },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
  ]);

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

  const activeCount = Object.values(runtime).filter(
    (r) => r.state === 'listening' || r.state === 'connected' || r.state === 'watching'
  ).length;

  return (
    <div className="space-y-5 max-w-6xl mx-auto pb-12">
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold text-slate-800">
            Laboratory Instrument Interface Hub
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
            ربط ومراقبة أجهزة المعمل مباشرة عبر الشبكة (TCP/HL7/ASTM) أو الكابل التسلسلي (RS-232 COM)
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {activeCount > 0 ? (
            <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-3 py-1.5 rounded-full border border-emerald-300 flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
              {activeCount} {activeCount === 1 ? 'Bridge Listener' : 'Bridge Listeners'} Active
            </span>
          ) : (
            <span className="text-xs bg-amber-50 text-amber-800 font-bold px-3 py-1.5 rounded-full border border-amber-200 flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0"></span>
              Interface Ready · Standby ({devices.length} Configured)
            </span>
          )}
        </div>
      </div>

      <AnalyzerClientHub
        initialDevices={devices}
        initialRuntime={runtime}
        initialLogs={logs}
        initialComPorts={comPorts}
        initialOrders={orders}
      />
    </div>
  );
}
