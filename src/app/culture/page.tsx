import React from 'react';
import prisma from '@/lib/prisma';
import { requireAuthenticatedPage } from '@/lib/auth';
import presetsData from '@/data/reallabCulturePresets.json';
import CultureClient from './CultureClient';

export const dynamic = 'force-dynamic';

export default async function CulturePage({
  searchParams,
}: {
  searchParams?: Promise<{ orderId?: string; tab?: string; cultureCode?: string }>;
}) {
  await requireAuthenticatedPage();
  const resolvedParams = searchParams ? await searchParams : {};

  const orderInclude = {
    patient: true,
    orderTests: {
      include: {
        category: true,
        testDefinition: true,
      },
    },
    testResults: {
      include: {
        testDefinition: {
          include: { category: true },
        },
      },
    },
    cultureResults: {
      orderBy: { createdAt: 'asc' },
    },
  } as const;

  const [ordersRaw, specificOrder, cultureCategory, masterAntibiotics, cultureAntibiotics] =
    await Promise.all([
      prisma.order.findMany({
        where: {
          OR: [
            { orderTests: { some: { category: { code: 'CULTURE' } } } },
            { orderTests: { some: { testDefinition: { code: { startsWith: 'CULT_' } } } } },
            { cultureResults: { some: {} } },
          ],
        },
        include: orderInclude,
        orderBy: { createdAt: 'desc' },
        take: 150,
      }),
      resolvedParams?.orderId
        ? prisma.order.findUnique({
            where: { id: resolvedParams.orderId },
            include: orderInclude,
          })
        : Promise.resolve(null),
      prisma.testCategory.findUnique({
        where: { code: 'CULTURE' },
        include: {
          tests: {
            where: { isActive: true },
            orderBy: { sortOrder: 'asc' },
          },
        },
      }),
      prisma.antibioticMaster.findMany({
        orderBy: [{ scientificName: 'asc' }, { symbol: 'asc' }],
      }),
      prisma.cultureAntibiotic.findMany({
        select: {
          id: true,
          cultureCode: true,
          cultureName: true,
          antiNum: true,
          symbol: true,
          scientificName: true,
          sensitivityThreshold: true,
          unit: true,
          allowPregnant: true,
          allowChildren: true,
          commercialNamesJson: true,
        },
        orderBy: [{ cultureCode: 'asc' }, { antiNum: 'asc' }, { scientificName: 'asc' }],
      }),
    ]);

  const orders =
    specificOrder && !ordersRaw.some((o) => o.id === specificOrder.id)
      ? [specificOrder, ...ordersRaw]
      : ordersRaw;

  const parsedCultureAntibiotics = cultureAntibiotics.map(({ commercialNamesJson, ...row }) => {
    let commercialNames = [];
    try {
      commercialNames = JSON.parse(commercialNamesJson || '[]');
    } catch {
      commercialNames = [];
    }
    return {
      ...row,
      commercialNames,
    };
  });

  return (
    <CultureClient
      initialOrders={JSON.parse(JSON.stringify(orders))}
      culturesMeta={(presetsData as any).cultures || []}
      initialMaster={JSON.parse(JSON.stringify(masterAntibiotics))}
      initialCultureAntibiotics={JSON.parse(JSON.stringify(parsedCultureAntibiotics))}
      initialOrderId={resolvedParams?.orderId || null}
      initialCultureCode={resolvedParams?.cultureCode || null}
      cultureCategory={cultureCategory ? JSON.parse(JSON.stringify(cultureCategory)) : null}
      initialTab={resolvedParams?.tab === 'antibiotics' ? 'antibiotics' : 'entry'}
    />
  );
}
