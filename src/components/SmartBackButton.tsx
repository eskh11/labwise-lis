'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface SmartBackButtonProps {
  fallbackHref: string;
  explicitFrom?: string;
  cultureOrderId?: string;
  patientId?: string;
  className?: string;
  title?: string;
  children: React.ReactNode;
}

export function resolveExplicitBackHref(
  from: string | undefined,
  cultureOrderId?: string,
  patientId?: string
): string | null {
  if (!from) return null;
  if (from === 'culture') {
    return cultureOrderId ? `/culture?orderId=${encodeURIComponent(cultureOrderId)}` : '/culture';
  }
  if (from === 'workstation') {
    return cultureOrderId
      ? `/workstation?orderId=${encodeURIComponent(cultureOrderId)}`
      : '/workstation';
  }
  if (from === 'order-workstation' && cultureOrderId) {
    return `/workstation/${encodeURIComponent(cultureOrderId)}`;
  }
  if (from === 'patients' && patientId) {
    return `/patients/${encodeURIComponent(patientId)}`;
  }
  if (from === 'worklists' && cultureOrderId) {
    return `/worklists/order/${encodeURIComponent(cultureOrderId)}`;
  }
  if (from === 'worklists') {
    return '/worklists';
  }
  return null;
}

export default function SmartBackButton({
  fallbackHref,
  explicitFrom,
  cultureOrderId,
  patientId,
  className,
  title,
  children,
}: SmartBackButtonProps) {
  const router = useRouter();
  const [fromParam, setFromParam] = useState<string>(explicitFrom || '');
  const [urlOrderId, setUrlOrderId] = useState<string>('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const f = explicitFrom || sp.get('from') || '';
      const oid = sp.get('orderId') || '';
      if (f) setFromParam(f);
      if (oid) setUrlOrderId(oid);
    } else if (explicitFrom) {
      setFromParam(explicitFrom);
    }
  }, [explicitFrom]);

  const effectiveOrderId = cultureOrderId || urlOrderId || undefined;
  const explicitTarget = resolveExplicitBackHref(fromParam, effectiveOrderId, patientId);
  if (explicitTarget) {
    return (
      <Link href={explicitTarget} className={className} title={title}>
        {children}
      </Link>
    );
  }

  const handleClick = (e: React.MouseEvent) => {
    if (typeof window === 'undefined') return;
    try {
      const ref = document.referrer;
      if (
        ref &&
        ref.startsWith(window.location.origin) &&
        new URL(ref).pathname !== window.location.pathname &&
        window.history.length > 1
      ) {
        e.preventDefault();
        router.back();
      }
    } catch {
      // Fall through to Link fallbackHref
    }
  };

  return (
    <Link href={fallbackHref} onClick={handleClick} className={className} title={title}>
      {children}
    </Link>
  );
}
