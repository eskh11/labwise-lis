import React from 'react';
import { redirect } from 'next/navigation';
import { verifyLicense } from '@/lib/license';

export const dynamic = 'force-dynamic';

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (process.env.NEXT_PHASE !== 'phase-production-build') {
    const license = verifyLicense();
    if (!license.valid) {
      redirect('/license-required');
    }
  }

  return <>{children}</>;
}
