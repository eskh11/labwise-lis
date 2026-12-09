import type { Metadata } from 'next';
import { headers } from 'next/headers';
import './globals.css';
import GlobalShortcuts from '@/components/GlobalShortcuts';
import { AuthProvider } from '@/context/AuthContext';
import AppShell from '@/components/AppShell';
import { getSessionFromCookies } from '@/lib/auth';
import { ensureBridgeBootedOnce } from '@/lib/analyzerBridge';
import { ensureBackupSchedulerStarted } from '@/lib/backupScheduler';

export const metadata: Metadata = {
  title: 'LabWise LIS — El-Obour Hospital Laboratory',
  description: 'Complete Laboratory Information System for El-Obour Hospital',
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (process.env.NEXT_PHASE !== 'phase-production-build') {
    ensureBridgeBootedOnce();
    ensureBackupSchedulerStarted();
  }

  const reqHeaders = headers();
  const isInternalPdfRender = reqHeaders.get('x-labwise-pdf-render') === '1';
  const initialUser = isInternalPdfRender ? null : await getSessionFromCookies();

  return (
    <html lang="en" dir="ltr" className="light">
      <body className="light-mode-canvas min-h-screen text-slate-800 antialiased font-sans">
        <AuthProvider initialUser={initialUser} isInternalPdfRender={isInternalPdfRender}>
          {!isInternalPdfRender && <GlobalShortcuts />}
          <AppShell isInternalPdfRender={isInternalPdfRender}>{children}</AppShell>
        </AuthProvider>
      </body>
    </html>
  );
}
