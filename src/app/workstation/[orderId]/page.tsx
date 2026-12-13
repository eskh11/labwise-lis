import React from 'react';
import prisma from '@/lib/prisma';
import ResultEntryForm from './ResultEntryForm';
import Link from 'next/link';
import { ArrowLeft, FileText, Tag } from 'lucide-react';
import { requireAuthenticatedPage } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function OrderWorkstationPage({
  params,
}: {
  params: { orderId: string };
}) {
  await requireAuthenticatedPage();
  const order = await prisma.order.findUnique({
    where: { id: params.orderId },
    include: {
      patient: true,
      referralDoctor: true,
      orderTests: {
        include: {
          testDefinition: true,
          category: {
            include: {
              tests: {
                include: {
                  referenceRanges: true,
                },
              },
            },
          },
        },
      },
      testResults: true,
    },
  });

  if (!order) {
    return (
      <div className="text-center py-20 text-slate-500">
        <h2 className="text-xl font-bold">Order Not Found</h2>
        <Link href="/workstation" className="text-teal-600 underline mt-2 inline-block">
          Return to Workstation Queue
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Top Patient Header Bar */}
      <div className="glass-panel p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-light-glass flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <span className="font-mono text-sm font-black bg-teal-600 text-white px-2.5 py-0.5 rounded-lg shadow-2xs">
              {(() => {
                const parts = order.orderNumber.split('-');
                const num = parseInt(parts[parts.length - 1], 10);
                return isNaN(num) ? `#${order.orderNumber}` : `#${num}`;
              })()}
            </span>
            <span className="font-mono text-sm font-bold bg-teal-50 text-teal-800 px-2.5 py-1 rounded border border-teal-200">
              {order.orderNumber}
            </span>
            <span className={`text-xs font-bold px-2 py-0.5 rounded uppercase ${
              order.priority === 'stat'
                ? 'bg-red-100 text-red-800'
                : order.priority === 'urgent'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-slate-100 text-slate-600'
            }`}>
              {order.priority}
            </span>
            <span className="text-xs text-slate-400">
              Registered: {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>

          <h2 className="text-xl font-bold text-slate-800 mt-2">
            {order.patient.name}
            {order.patient.nameAr && (
              <span className="text-base text-slate-500 font-arabic font-normal mr-2 ml-2">
                ({order.patient.nameAr})
              </span>
            )}
          </h2>
          <div className="text-xs text-slate-500 flex flex-wrap gap-4 mt-1">
            <span>Code: <strong>{order.patient.patientCode}</strong></span>
            <span>Gender: <strong className="capitalize">{order.patient.gender}</strong></span>
            <span>Age: <strong>{order.patient.ageYears ? `${order.patient.ageYears} yrs` : 'Unknown'}</strong></span>
            <span>Blood Group: <strong className="text-red-600">{order.patient.bloodGroup || 'Not Tested'}</strong></span>
            {order.patient.phone && <span>Phone: <strong>{order.patient.phone}</strong></span>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto shrink-0">
          <Link
            href="/workstation"
            className="min-h-[40px] px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-pill border border-slate-200/90 transition inline-flex items-center gap-1.5 shadow-2xs whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
            <span>الورك ستيشن</span>
          </Link>
          <Link
            href={`/reports/${order.id}`}
            className="min-h-[40px] px-4 py-2 brand-blue-pill hover:brightness-105 text-white font-bold text-xs rounded-pill shadow-brand-blue transition inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <FileText className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span>عرض وطباعة التقرير</span>
          </Link>
          <Link
            href={`/barcode/${order.id}`}
            className="min-h-[40px] px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-pill border border-slate-200 transition inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Tag className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span>الباركود</span>
          </Link>
        </div>
      </div>

      {/* Dynamic Interactive Result Entry Component */}
      <ResultEntryForm order={order} />
    </div>
  );
}
