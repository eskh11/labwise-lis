import React from 'react';
import prisma from '@/lib/prisma';
import Link from 'next/link';
import { requireAuthenticatedPage } from '@/lib/auth';
import { filterVerifiedCultureResults } from '@/lib/reportAppearance';
import PatientHistoryClient from './PatientHistoryClient';

export const dynamic = 'force-dynamic';

export default async function PatientDetailPage({
  params,
}: {
  params: { id: string };
}) {
  await requireAuthenticatedPage();
  const patient = await prisma.patient.findUnique({
    where: { id: params.id },
    include: {
      orders: {
        orderBy: { createdAt: 'desc' },
        include: {
          orderTests: {
            include: {
              category: {
                include: {
                  tests: {
                    orderBy: { sortOrder: 'asc' },
                    include: { referenceRanges: true },
                  },
                },
              },
              testDefinition: {
                include: {
                  referenceRanges: true,
                },
              },
            },
          },
          testResults: {
            include: {
              testDefinition: {
                include: {
                  referenceRanges: true,
                  category: true,
                },
              },
            },
          },
          invoices: true,
          cultureResults: true,
        },
      },
    },
  });

  if (!patient) {
    return (
      <div className="max-w-4xl mx-auto py-16 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-800">Patient Not Found</h2>
        <p className="text-sm text-slate-500">لم يتم العثور على ملف المريض المطلوب</p>
        <Link
          href="/patients"
          className="inline-block px-5 py-2.5 brand-blue-pill text-white rounded-full text-sm font-semibold"
        >
          ← Return to Patients List
        </Link>
      </div>
    );
  }

  const sanitizedPatient = {
    ...patient,
    orders: patient.orders.map((ord) => ({
      ...ord,
      cultureResults: filterVerifiedCultureResults(ord.cultureResults),
    })),
  };

  return <PatientHistoryClient patient={JSON.parse(JSON.stringify(sanitizedPatient))} />;
}
