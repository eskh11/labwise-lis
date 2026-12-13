import React from 'react';
import prisma from '@/lib/prisma';
import { requireAuthenticatedPage } from '@/lib/auth';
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
  await requireAuthenticatedPage();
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
    requestedTab === 'security' ||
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
    <div className="space-y-5 sm:space-y-6 max-w-6xl mx-auto pb-24 md:pb-16">
      <div className="relative overflow-hidden glass-panel p-5 sm:p-6 md:p-7 rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-light-glass flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="relative z-10 space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Laboratory Settings &amp; Test Catalog
            </h2>
            <span className="bg-blue-50 text-blue-700 border border-blue-200 text-xs px-2.5 py-0.5 rounded-full font-bold whitespace-nowrap shrink-0">
              معمل مستشفى العبور
            </span>
          </div>
          <p className="text-xs text-slate-600 font-medium">
            بيانات المعمل، إعدادات التقارير، النسخ الاحتياطي، ودليل التحاليل الطبية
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
