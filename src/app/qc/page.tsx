import React from 'react';
import prisma from '@/lib/prisma';
import { requireAuthenticatedPage } from '@/lib/auth';
import QCClientModule from './QCClientModule';

export const dynamic = 'force-dynamic';

export default async function QCPage() {
  await requireAuthenticatedPage();
  const tests = await prisma.testDefinition.findMany({
    where: { resultType: 'numeric' },
    select: { id: true, code: true, name: true, unit: true },
    orderBy: { sortOrder: 'asc' },
    take: 30,
  });

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Quality Control (QC) & Levey-Jennings</h2>
          <p className="text-xs text-slate-500 font-medium">
            برنامج مراقبة الجودة وضبط الدقة والحيود المخبري — معمل مستشفي العبور
          </p>
        </div>
        <div className="text-xs text-slate-500 font-semibold bg-slate-100 px-3 py-1.5 rounded-lg border">
          Westgard Multi-Rule Rules Engine Active
        </div>
      </div>

      <QCClientModule tests={tests} />
    </div>
  );
}
