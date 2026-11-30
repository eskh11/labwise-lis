import React from 'react';
import prisma from '@/lib/prisma';
import AnalyzerClientHub from './AnalyzerClientHub';

export const dynamic = 'force-dynamic';

export default async function AnalyzersPage() {
  const orders = await prisma.order.findMany({
    where: { status: { in: ['registered', 'in_progress'] } },
    include: { patient: true },
    take: 10,
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold text-slate-800">Laboratory Instrument Interface Hub</h2>
          <p className="text-xs text-slate-500 font-medium">
            ربط ومراقبة الأجهزة المخبرية المؤتمتة — معمل مستشفي العبور
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-3 py-1 rounded-full border border-emerald-300 flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
            6 Analyzers Active & Online
          </span>
        </div>
      </div>

      <AnalyzerClientHub orders={orders} />
    </div>
  );
}
