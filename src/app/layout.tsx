import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { Cairo, Poppins } from 'next/font/google';
import './globals.css';
import GlobalShortcuts from '@/components/GlobalShortcuts';
import { AuthProvider } from '@/context/AuthContext';
import AppShell from '@/components/AppShell';
import { getSessionFromCookies } from '@/lib/auth';
import { verifyLicense } from '@/lib/license';
import { ensureBridgeBootedOnce } from '@/lib/analyzerBridge';
import { ensureBackupSchedulerStarted } from '@/lib/backupScheduler';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-poppins',
  display: 'swap',
});

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-cairo',
  display: 'swap',
});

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
    <html lang="en" dir="ltr" className={`light ${poppins.variable} ${cairo.variable}`}>
      <body className="light-mode-canvas min-h-screen text-[#0F0F0F] antialiased font-sans">
        <AuthProvider initialUser={initialUser} isInternalPdfRender={isInternalPdfRender}>
          {!isInternalPdfRender && <GlobalShortcuts />}
          <AppShell isInternalPdfRender={isInternalPdfRender}>{children}</AppShell>
        </AuthProvider>
      </body>
    </html>
  );
}
