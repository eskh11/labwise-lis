import React from 'react';
import prisma from '@/lib/prisma';
import ResultEntryForm from './ResultEntryForm';
import Link from 'next/link';
import SmartBackButton from '@/components/SmartBackButton';
import { ArrowLeft, ClipboardList, FileText, Tag } from 'lucide-react';
import { requireAuthenticatedPage } from '@/lib/auth';
import { getPatientAgeDisplayEn } from '@/lib/ageHelper';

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
      cultureResults: {
        orderBy: { createdAt: 'asc' },
      },
      microscopyImages: {
        orderBy: { createdAt: 'asc' },
      },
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
      <div className="bg-white p-5 sm:p-6 rounded-[20px] border border-[#F0F0F0] shadow-vora-card flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <span className="font-mono text-sm font-bold bg-[#2953E8] text-white px-3 py-0.5 rounded-full">
              {(() => {
                const parts = order.orderNumber.split('-');
                const num = parseInt(parts[parts.length - 1], 10);
                return isNaN(num) ? `#${order.orderNumber}` : `#${num}`;
              })()}
            </span>
            <span className="font-mono text-xs font-semibold bg-[#EEF2FF] text-[#2953E8] px-3 py-1 rounded-full">
              {order.orderNumber}
            </span>
            <span className={`text-xs font-semibold px-3 py-0.5 rounded-full uppercase ${
              order.priority === 'stat'
                ? 'bg-[#FFEBEB] text-[#FF4C41]'
                : order.priority === 'urgent'
                ? 'bg-[#FFF2EB] text-[#D2843C]'
                : 'bg-[#F4F4F4] text-[#656565]'
            }`}>
              {order.priority}
            </span>
            <span className="text-xs text-[#9B9B9B]">
              Registered: {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>

          <h2 className="text-lg sm:text-xl font-bold text-slate-800 mt-2 leading-snug">
            <bdi dir="ltr">{order.patient.name}</bdi>
            {order.patient.nameAr && (
              <span className="block sm:inline text-sm sm:text-base text-slate-500 font-arabic font-normal sm:mr-2 sm:ml-2 mt-0.5 sm:mt-0">
                <bdi dir="rtl">{order.patient.nameAr}</bdi>
              </span>
            )}
          </h2>
          <div className="text-xs text-slate-500 flex flex-wrap gap-x-3 gap-y-1.5 mt-1.5">
            <span>Code: <strong className="font-mono">{order.patient.patientCode}</strong></span>
            <span>Gender: <strong className="capitalize">{order.patient.gender}</strong></span>
            <span>Age: <strong>{getPatientAgeDisplayEn(order.patient, true)}</strong></span>
            <span>Blood: <strong className="text-red-600">{order.patient.bloodGroup || 'Not Tested'}</strong></span>
            {(order.patient.department || order.referralDoctor?.name) && (
              <span className="md:hidden">Dept: <strong className="font-arabic"><bdi dir="rtl">{order.patient.department || order.referralDoctor?.name}</bdi></strong></span>
            )}
            {order.patient.insuranceNumber && (
              <span className="md:hidden">Insurance: <strong className="font-mono">{order.patient.insuranceNumber}</strong></span>
            )}
            {order.patient.phone && <span>Phone: <strong className="font-mono">{order.patient.phone}</strong></span>}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto shrink-0">
          <SmartBackButton
            fallbackHref="/workstation"
            cultureOrderId={order.id}
            patientId={order.patientId}
            className="min-h-[42px] sm:min-h-[40px] px-3.5 sm:px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-pill border border-slate-200/90 transition inline-flex items-center justify-center gap-1.5 shadow-2xs whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
            <span>رجوع</span>
          </SmartBackButton>
          <Link
            href={`/reports/${order.id}`}
            className="min-h-[42px] sm:min-h-[40px] px-3.5 sm:px-4 py-2 brand-blue-pill hover:brightness-105 text-white font-bold text-xs rounded-pill shadow-brand-blue transition inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <FileText className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span>عرض التقرير</span>
          </Link>
          <Link
            href={`/barcode/${order.id}`}
            className="min-h-[42px] sm:min-h-[40px] px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-pill border border-slate-200 transition inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Tag className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span>الباركود</span>
          </Link>
          <Link
            href={`/worklists/order/${order.id}`}
            className="ds-btn-secondary min-h-[42px] sm:min-h-[40px] px-3.5 py-2 font-bold text-xs rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <ClipboardList className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span>أمر شغل / ظرف</span>
          </Link>
        </div>
      </div>

      {/* Dynamic Interactive Result Entry Component */}
      <ResultEntryForm order={order} />
    </div>
  );
}
