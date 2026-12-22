import React from 'react';
import prisma from '@/lib/prisma';
import { requireAuthenticatedPage } from '@/lib/auth';
import BillingClientView from './BillingClientView';

export const dynamic = 'force-dynamic';

export default async function BillingPage() {
  await requireAuthenticatedPage();
  const invoices = await prisma.invoice.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      patient: true,
      order: {
        include: {
          orderTests: {
            include: {
              category: true,
            },
          },
        },
      },
    },
    take: 50,
  });

  const totalInvoiced = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  const totalPaid = invoices.reduce((sum, inv) => sum + inv.paidAmount, 0);
  const totalBalance = invoices.reduce((sum, inv) => sum + inv.balance, 0);

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      <div className="ds-card p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Billing & Cashier Management</h2>
          <p className="text-xs text-slate-500 font-medium">
            إدارة الحسابات وفواتير المرضى وإيصالات الاستلام — معمل مستشفي العبور
          </p>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="ds-card-interactive p-4 sm:p-6 min-w-0">
          <p className="text-xs font-medium text-[#858585]">Total Invoiced <bdi dir="rtl" className="font-arabic text-[#9B9B9B]">(إجمالي المطالبات)</bdi></p>
          <h3 className="text-2xl sm:text-3xl font-semibold text-[#0F0F0F] mt-1.5 font-mono">{totalInvoiced.toLocaleString()} EGP</h3>
        </div>
        <div className="ds-card-interactive p-4 sm:p-6 min-w-0">
          <p className="text-xs font-medium text-[#2953E8]">Collected Cash <bdi dir="rtl" className="font-arabic opacity-80">(المحصل نقداً)</bdi></p>
          <h3 className="text-2xl sm:text-3xl font-semibold text-[#2953E8] mt-1.5 font-mono">{totalPaid.toLocaleString()} EGP</h3>
        </div>
        <div className="ds-card-interactive p-4 sm:p-6 min-w-0">
          <p className="text-xs font-medium text-[#D2843C]">Outstanding <bdi dir="rtl" className="font-arabic opacity-80">(المتبقي الآجل)</bdi></p>
          <h3 className="text-2xl sm:text-3xl font-semibold text-[#D2843C] mt-1.5 font-mono">{totalBalance.toLocaleString()} EGP</h3>
        </div>
      </div>

      <BillingClientView invoices={invoices} />
    </div>
  );
}
