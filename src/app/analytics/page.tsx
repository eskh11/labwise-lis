import React from 'react';
import prisma from '@/lib/prisma';
import { requireAuthenticatedPage } from '@/lib/auth';
import AnalyticsClient from './AnalyticsClient';

export const dynamic = 'force-dynamic';

export default async function AnalyticsPage() {
  await requireAuthenticatedPage();
  const [
    totalOrders,
    totalPatients,
    orders,
    orderTests,
    invoices,
    qcRecords,
    inventoryItems,
  ] = await Promise.all([
    prisma.order.count(),
    prisma.patient.count(),
    prisma.order.findMany({
      select: {
        id: true,
        orderNumber: true,
        status: true,
        totalAmount: true,
        paidAmount: true,
        paymentStatus: true,
        createdAt: true,
        patient: {
          select: { name: true, gender: true },
        },
        orderTests: {
          select: {
            category: {
              select: { name: true, nameAr: true, department: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    prisma.orderTest.findMany({
      select: {
        id: true,
        price: true,
        category: {
          select: { name: true, nameAr: true, department: true },
        },
      },
    }),
    prisma.invoice.findMany({
      select: {
        id: true,
        totalAmount: true,
        paidAmount: true,
        balance: true,
        status: true,
        paymentMethod: true,
      },
    }),
    prisma.qCRecord.findMany({
      select: { id: true, status: true, deviationSD: true },
    }),
    prisma.inventoryItem.findMany({
      select: { id: true, quantity: true, minStock: true, unitCost: true },
    }),
  ]);

  return (
    <AnalyticsClient
      totalOrders={totalOrders}
      totalPatients={totalPatients}
      orders={JSON.parse(JSON.stringify(orders))}
      orderTests={JSON.parse(JSON.stringify(orderTests))}
      invoices={JSON.parse(JSON.stringify(invoices))}
      qcRecords={JSON.parse(JSON.stringify(qcRecords))}
      inventoryItems={JSON.parse(JSON.stringify(inventoryItems))}
    />
  );
}
