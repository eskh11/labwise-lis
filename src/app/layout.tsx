import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import './globals.css';
import GlobalShortcuts from '@/components/GlobalShortcuts';
import { AuthProvider } from '@/context/AuthContext';
import AppShell from '@/components/AppShell';
import { getSessionFromCookies } from '@/lib/auth';
import { verifyLicense } from '@/lib/license';
import { ensureBridgeBootedOnce } from '@/lib/analyzerBridge';
import { ensureBackupSchedulerStarted } from '@/lib/backupScheduler';

export const metadata: Metadata = {
  title: 'LabWise LIS — El-Obour Hospital Laboratory',
  description: 'Complete Laboratory Information System for El-Obour Hospital',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/labwise-logo.png', type: 'image/png', sizes: '512x512' },
    ],
    shortcut: '/favicon.ico',
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (process.env.NEXT_PHASE !== 'phase-production-build' && verifyLicense().valid) {
    ensureBridgeBootedOnce();
    ensureBackupSchedulerStarted();
  }

  const reqHeaders = headers();
  const isInternalPdfRender = reqHeaders.get('x-labwise-pdf-render') === '1';
  const initialUser = isInternalPdfRender ? null : await getSessionFromCookies();

  return (
    <html lang="en" dir="ltr" className="light">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&family=Fredoka+One&family=Poppins:wght@300;400;500;600;700&display=swap"
        />
      </head>
      <body className="light-mode-canvas min-h-screen text-[#0F0F0F] antialiased font-sans">
        <AuthProvider initialUser={initialUser} isInternalPdfRender={isInternalPdfRender}>
          {!isInternalPdfRender && <GlobalShortcuts />}
          <AppShell isInternalPdfRender={isInternalPdfRender}>{children}</AppShell>
        </AuthProvider>
      </body>
    </html>
  );
}
