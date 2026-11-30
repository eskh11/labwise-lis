import type { Metadata } from 'next';
import './globals.css';
import GlobalShortcuts from '@/components/GlobalShortcuts';
import { AuthProvider } from '@/context/AuthContext';
import AppShell from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'LabWise LIS — El-Obour Hospital Laboratory',
  description: 'Complete Laboratory Information System for El-Obour Hospital',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" dir="ltr" className="light">
      <body className="light-mode-canvas min-h-screen text-slate-800 antialiased font-sans">
        <AuthProvider>
          <GlobalShortcuts />
          <AppShell>{children}</AppShell>
        </AuthProvider>
      </body>
    </html>
  );
}
