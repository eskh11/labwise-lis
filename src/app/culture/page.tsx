import React from 'react';
import prisma from '@/lib/prisma';
import { requireAuthenticatedPage } from '@/lib/auth';
import CultureClient from './CultureClient';

export const dynamic = 'force-dynamic';

export default async function CulturePage() {
  await requireAuthenticatedPage();
  // Fetch orders with patient info and categories
  const orders = await prisma.order.findMany({
    include: {
      patient: true,
      orderTests: {
        include: {
          category: true,
        },
      },
      cultureResults: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 40,
  });

  return <CultureClient initialOrders={JSON.parse(JSON.stringify(orders))} />;
}
