import React from 'react';
import prisma from '@/lib/prisma';
import { ensureBackupSchedulerStarted } from '@/lib/backupScheduler';
import { filterPublicSettings } from '@/lib/backupService';
import SettingsClientView from './SettingsClientView';

export const dynamic = 'force-dynamic';

export default async function SettingsPage({
  searchParams,
}: {
  searchParams?: {
    tab?: string;
    gdrive?: string;
    gdrive_error?: string;
    email?: string;
  };
}) {
  ensureBackupSchedulerStarted();

  const rawSettings = await prisma.labSetting.findMany({
    orderBy: { key: 'asc' },
  });
  const settings = filterPublicSettings(rawSettings);

  const categories = await prisma.testCategory.findMany({
    include: {
      tests: {
        include: {
          referenceRanges: true,
        },
      },
    },
    orderBy: { sortOrder: 'asc' },
  });

  const requestedTab = searchParams?.tab;
  const initialTab =
    requestedTab === 'backup' ||
    requestedTab === 'catalog' ||
    requestedTab === 'reports' ||
    requestedTab === 'system' ||
    requestedTab === 'info'
      ? requestedTab
      : 'info';

  const oauthNotice = searchParams?.gdrive_error
    ? { type: 'error' as const, message: searchParams.gdrive_error }
    : searchParams?.gdrive === 'connected'
    ? {
        type: 'success' as const,
        message: searchParams.email
          ? `تم ربط حساب Google (${searchParams.email}) بنجاح لحفظ النسخ الاحتياطية في Google Drive.`
          : 'تم ربط حساب Google بنجاح لحفظ النسخ الاحتياطية في Google Drive.',
      }
    : null;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-24 md:pb-16">
      <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Laboratory Settings & Test Catalog</h2>
          <p className="text-xs text-slate-500 font-medium">
            بيانات المعمل، إعدادات التقارير، النسخ الاحتياطي ودليل التحاليل الطبية — معمل مستشفي العبور
          </p>
        </div>
      </div>

      <SettingsClientView
        initialSettings={settings}
        categories={categories}
        initialTab={initialTab}
        oauthNotice={oauthNotice}
      />
    </div>
  );
}
