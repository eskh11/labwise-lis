'use client';

import React, { useEffect, useState } from 'react';
import Navigation from '@/components/Navigation';
import Header from '@/components/Header';
import MobileBottomNav from '@/components/MobileBottomNav';
import { usePathname } from 'next/navigation';
import { MotionConfig, motion } from 'framer-motion';
import { springSmooth, easeApple } from '@/components/ui/Motion';

export default function AppShell({
  children,
  isInternalPdfRender = false,
}: {
  children: React.ReactNode;
  isInternalPdfRender?: boolean;
}) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const pathname = usePathname();

  // Always close mobile drawer on route change or scanner open
  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    const closeNav = () => setMobileNavOpen(false);
    window.addEventListener('labwise:close-mobile-nav', closeNav);
    return () => window.removeEventListener('labwise:close-mobile-nav', closeNav);
  }, []);

  // If on login page, render full screen without app shell
  if (pathname === '/login') {
    return (
      <MotionConfig transition={springSmooth} reducedMotion="user">
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: easeApple }}
        >
          {children}
        </motion.div>
      </MotionConfig>
    );
  }

  // If printing or rendering internal PDF, render pure children without sidebar or header
  if (isInternalPdfRender || pathname?.startsWith('/barcode') || pathname?.startsWith('/reports/print')) {
    return (
      <MotionConfig transition={springSmooth} reducedMotion="user">
        <main>{children}</main>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig transition={springSmooth} reducedMotion="user">
      <div className="flex print:block min-h-dvh print:min-h-0 print:h-auto overflow-x-hidden print:overflow-visible light-mode-canvas print:bg-none print:bg-white text-slate-800 selection:bg-blue-600/15 selection:text-blue-700">
        {/* macOS Frosted Glass Sidebar */}
        <Navigation
          isMobileOpen={mobileNavOpen}
          onMobileClose={() => setMobileNavOpen(false)}
        />

        {/* Main Viewport */}
        <div className="flex-1 flex flex-col print:block min-w-0 min-h-dvh print:min-h-0 lg:h-dvh print:h-auto lg:overflow-hidden print:overflow-visible">
          <Header
            isMobileMenuOpen={mobileNavOpen}
            onMobileMenuToggle={() => setMobileNavOpen((prev) => !prev)}
          />
          <main className="flex-1 overflow-y-auto print:overflow-visible px-3 sm:px-6 lg:px-8 pb-28 md:pb-10 print:p-0 print:m-0">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 12, scale: 0.994 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.3, ease: easeApple }}
              className="print:!transform-none print:!opacity-100"
            >
              {children}
            </motion.div>
          </main>
        </div>

        {/* Dedicated Phone Bottom Dock */}
        <MobileBottomNav onOpenMenu={() => setMobileNavOpen(true)} />
      </div>
    </MotionConfig>
  );
}
