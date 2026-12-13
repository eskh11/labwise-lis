import React from 'react';
import prisma from '@/lib/prisma';
import { requireAuthenticatedPage } from '@/lib/auth';
import InventoryClient from './InventoryClient';

export const dynamic = 'force-dynamic';

export default async function InventoryPage() {
  await requireAuthenticatedPage();
  const items = await prisma.inventoryItem.findMany({
    include: {
      transactions: {
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
    },
    orderBy: { name: 'asc' },
  });

  return <InventoryClient initialItems={JSON.parse(JSON.stringify(items))} />;
}
