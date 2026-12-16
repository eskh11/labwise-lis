import React from 'react';
import { requireAuthenticatedPage } from '@/lib/auth';
import WorklistsClient from './WorklistsClient';

export const dynamic = 'force-dynamic';

export default async function WorklistsPage({
  searchParams,
}: {
  searchParams?: { tab?: string; dept?: string };
}) {
  await requireAuthenticatedPage();

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;

  return (
    <WorklistsClient
      initialDate={todayStr}
      initialTab={searchParams?.tab || 'patient-detailed'}
      initialLogGroup={searchParams?.dept || ''}
    />
  );
}
