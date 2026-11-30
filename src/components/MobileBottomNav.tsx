'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import MobileCameraScannerModal from '@/components/MobileCameraScannerModal';

interface MobileBottomNavProps {
  onOpenMenu: () => void;
}

export default function MobileBottomNav({ onOpenMenu }: MobileBottomNavProps) {
  const pathname = usePathname();
  const [scannerOpen, setScannerOpen] = useState(false);

  if (
    pathname === '/login' ||
    pathname?.startsWith('/barcode') ||
    pathname?.startsWith('/reports')
  ) {
    return null;
  }

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : Boolean(pathname?.startsWith(href));

  return (
    <>
      <nav
        aria-label="Mobile quick navigation"
        data-testid="mobile-bottom-nav"
        className="md:hidden no-print fixed bottom-[max(0.625rem,env(safe-area-inset-bottom))] left-2.5 right-2.5 z-40 glass-popover-solid rounded-[24px] px-1.5 py-1.5 border border-white/95 shadow-2xl grid grid-cols-5 items-center gap-1"
      >
        <Link
          href="/"
          className={`min-h-[48px] rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
            isActive('/') ? 'text-blue-600 bg-blue-50/90' : 'text-slate-600'
          }`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
            />
          </svg>
          <span>الرئيسية</span>
        </Link>

        <Link
          href="/workstation"
          className={`min-h-[48px] rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
            isActive('/workstation') ? 'text-blue-600 bg-blue-50/90' : 'text-slate-600'
          }`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"
            />
          </svg>
          <span>المحطة</span>
        </Link>

        <button
          type="button"
          onClick={() => setScannerOpen(true)}
          data-testid="mobile-dock-scan-btn"
          aria-label="مسح باركود أو QR بالكاميرا"
          className="min-h-[48px] rounded-2xl brand-blue-pill text-white keep-white flex flex-col items-center justify-center gap-0.5 text-[10px] font-extrabold shadow-brand-blue cursor-pointer active:scale-95 transition-transform"
        >
          <span className="text-base leading-none" aria-hidden="true">
            📷
          </span>
          <span>مسح</span>
        </button>

        <Link
          href="/patients"
          className={`min-h-[48px] rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
            isActive('/patients') ? 'text-blue-600 bg-blue-50/90' : 'text-slate-600'
          }`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
            />
          </svg>
          <span>المرضى</span>
        </Link>

        <button
          type="button"
          onClick={onOpenMenu}
          data-testid="mobile-dock-more-btn"
          aria-label="فتح المزيد من الأقسام"
          className="min-h-[48px] rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
        >
          <span className="text-lg leading-none" aria-hidden="true">
            ☰
          </span>
          <span>الأقسام</span>
        </button>
      </nav>

      <MobileCameraScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        title="مسح باركود العينة أو QR التقرير"
      />
    </>
  );
}
