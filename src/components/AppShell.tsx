'use client';

import React, { useEffect, useState } from 'react';
import Navigation from '@/components/Navigation';
import Header from '@/components/Header';
import MobileBottomNav from '@/components/MobileBottomNav';
import { usePathname } from 'next/navigation';
import { MotionConfig, motion } from 'framer-motion';
import { springSmooth, easeApple } from '@/components/ui/Motion';
import { FeedbackProvider } from '@/components/ui/Feedback';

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

  // If on login or license-required page, render full screen without app shell
  if (pathname === '/login' || pathname === '/license-required') {
    return (
      <MotionConfig transition={springSmooth} reducedMotion="user">
        <FeedbackProvider>
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: easeApple }}
          className="vora-app-font"
        >
          {children}
        </motion.div>
        </FeedbackProvider>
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

  const isWorkstationRoute = pathname === '/workstation';
  const isPrintProtectedRoute =
    Boolean(pathname?.startsWith('/reports')) ||
    Boolean(pathname?.startsWith('/worklists')) ||
    Boolean(pathname?.startsWith('/barcode'));

  return (
    <MotionConfig transition={springSmooth} reducedMotion="user">
      <FeedbackProvider>
      <div className={`flex print:block min-h-dvh print:min-h-0 print:h-auto overflow-x-hidden print:overflow-visible light-mode-canvas print:bg-none print:bg-white text-[#0F0F0F] selection:bg-[#2953E8]/15 selection:text-[#2953E8] ${isPrintProtectedRoute ? '' : 'vora-app-font'}`}>
        {/* Vora White Elevated Sidebar */}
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
          <motion.main
            layoutScroll
            className={`flex-1 print:overflow-visible print:p-0 print:m-0 ${
              isWorkstationRoute
                ? 'overflow-y-auto lg:overflow-hidden flex flex-col px-3 sm:px-5 lg:px-6 pb-24 lg:pb-4 pt-2'
                : 'overflow-y-auto px-3 sm:px-6 lg:px-8 pb-28 md:pb-10 pt-2'
            }`}
          >
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 12, scale: 0.994 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.28, ease: easeApple }}
              className={`print:!transform-none print:!opacity-100 ${
                isWorkstationRoute ? 'lg:flex-1 lg:min-h-0 lg:flex lg:flex-col' : ''
              } ${isPrintProtectedRoute ? 'font-sans' : ''}`}
            >
              {children}
            </motion.div>
          </motion.main>
        </div>

        {/* Dedicated Phone Bottom Dock */}
        <MobileBottomNav onOpenMenu={() => setMobileNavOpen(true)} />
      </div>
      </FeedbackProvider>
    </MotionConfig>
  );
}
