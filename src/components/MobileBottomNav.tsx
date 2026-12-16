'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Camera, FlaskConical, Home, Menu, Users } from 'lucide-react';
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
          className={`min-h-[48px] rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
            isActive('/') ? 'text-[#2953E8] bg-[#EEF2FF]' : 'text-[#656565]'
          }`}
        >
          <Home className="w-5 h-5" strokeWidth={2} />
          <span>الرئيسية</span>
        </Link>

        <Link
          href="/workstation"
          className={`min-h-[48px] rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
            isActive('/workstation') ? 'text-[#2953E8] bg-[#EEF2FF]' : 'text-[#656565]'
          }`}
        >
          <FlaskConical className="w-5 h-5" strokeWidth={2} />
          <span>المحطة</span>
        </Link>

        <button
          type="button"
          onClick={() => setScannerOpen(true)}
          data-testid="mobile-dock-scan-btn"
          aria-label="مسح باركود أو QR بالكاميرا"
          className="min-h-[48px] rounded-2xl brand-blue-pill text-white keep-white flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold shadow-brand-blue cursor-pointer active:scale-95 transition-transform"
        >
          <Camera className="w-5 h-5" strokeWidth={2.1} aria-hidden="true" />
          <span>مسح</span>
        </button>

        <Link
          href="/patients"
          className={`min-h-[48px] rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
            isActive('/patients') ? 'text-[#2953E8] bg-[#EEF2FF]' : 'text-[#656565]'
          }`}
        >
          <Users className="w-5 h-5" strokeWidth={2} />
          <span>المرضى</span>
        </Link>

        <button
          type="button"
          onClick={onOpenMenu}
          data-testid="mobile-dock-more-btn"
          aria-label="فتح المزيد من الأقسام"
          className="min-h-[48px] rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[#656565] hover:bg-[#F4F4F4] cursor-pointer"
        >
          <Menu className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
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
