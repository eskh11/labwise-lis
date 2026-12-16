import React from 'react';
import prisma from '@/lib/prisma';
import { requireAuthenticatedPage } from '@/lib/auth';
import { buildCompactSpecimenBarcode, generateCode128Svg } from '@/lib/barcode128';
import {
  buildOrderWorkItems,
  formatPatientArabicTitle,
  formatRealLabDate,
  formatRealLabTime,
} from '@/lib/reallabWorklists';
import OrderSheetPrintClient from './OrderSheetPrintClient';
import { getPatientAgeDisplayEn } from '@/lib/ageHelper';

export const dynamic = 'force-dynamic';

export default async function OrderPrintSheetsPage({
  params,
  searchParams,
}: {
  params: { orderId: string };
  searchParams?: { view?: string };
}) {
  await requireAuthenticatedPage();

  const order = await prisma.order.findUnique({
    where: { id: params.orderId },
    include: {
      patient: true,
      referralDoctor: true,
      orderTests: {
        include: {
          category: true,
          testDefinition: true,
        },
        orderBy: { createdAt: 'asc' },
      },
      testResults: {
        select: {
          testDefinitionId: true,
          resultValue: true,
        },
      },
    },
  });

  if (!order) {
    return (
      <div className="text-center py-20 text-slate-500">
        Order not found / الطلب غير موجود
      </div>
    );
  }

  const settings = await prisma.labSetting.findMany();
  const settingsMap = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const enablePricing = settingsMap['enable_pricing'] === 'true';

  const scanCode = buildCompactSpecimenBarcode(order.orderNumber, order.orderNumber);
  const barcodeSvg = generateCode128Svg(scanCode, 44, 1, {
    fillContainer: true,
    quietZoneModules: 10,
  });

  const workItems = buildOrderWorkItems(order);

  const netTotal = Math.max(0, (order.totalAmount || 0) - (order.discountAmount || 0));
  const paidAmount = order.paidAmount || 0;
  const chargeAmount = Math.max(0, netTotal - paidAmount);

  const ageStr = getPatientAgeDisplayEn(order.patient);
  const genderStr = order.patient.gender === 'female' ? 'Female' : 'Male';
  const department =
    order.patient.department?.trim() ||
    order.referralDoctor?.nameAr?.trim() ||
    order.referralDoctor?.name?.trim() ||
    '—';
  const referredBy =
    order.referralDoctor?.nameAr?.trim() ||
    order.referralDoctor?.name?.trim() ||
    department;

  const initialView =
    searchParams?.view === 'job-order' || searchParams?.view === 'envelope'
      ? searchParams.view
      : 'both';

  return (
    <OrderSheetPrintClient
      initialView={initialView}
      orderMeta={{
        orderId: order.id,
        orderNumber: order.orderNumber,
        scanCode,
        barcodeSvg,
        patientId: order.patient.id,
        patientCode: order.patient.patientCode,
        patientDisplayName: order.patient.nameAr?.trim() || order.patient.name,
        patientArabicTitleName: formatPatientArabicTitle(order.patient),
        patientNameEn: order.patient.name,
        ageGenderStr: `${ageStr} / ${genderStr}`,
        phone: order.patient.phone || '',
        department,
        referredBy,
        insuranceNumber: order.patient.insuranceNumber?.trim() || '',
        enablePricing,
        dateStr: formatRealLabDate(order.createdAt),
        timeStr: formatRealLabTime(order.createdAt),
        totalAmount: netTotal,
        paidAmount,
        chargeAmount,
      }}
      items={workItems}
      labInfo={{
        nameAr: settingsMap['lab_name_ar'] || 'معمل مستشفى العبور للتحاليل الطبية',
        nameEn: settingsMap['lab_name_en'] || 'El-Obour Hospital Laboratory',
        director: settingsMap['lab_director'] || '',
        address: settingsMap['lab_address'] || 'El-Obour City, Cairo, Egypt',
        phone: settingsMap['lab_phone'] || '+20 100 000 0000',
        email: settingsMap['lab_email'] || '',
      }}
    />
  );
}
