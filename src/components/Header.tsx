'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Menu, Microscope, Search, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Badge } from '@/components/ui';
import { springSmooth } from '@/components/ui/Motion';
import MobileCameraTrigger from '@/components/MobileCameraTrigger';
import GlobalSearchModal from '@/components/GlobalSearchModal';

interface HeaderProps {
  isMobileMenuOpen?: boolean;
  onMobileMenuToggle?: () => void;
}

function HeaderClock() {
  const [currentTime, setCurrentTime] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      if (typeof window !== 'undefined' && window.innerWidth < 1280) return;
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!currentTime) return null;

  return (
    <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F8F8F8] border border-[#F0F0F0] text-xs font-mono font-semibold text-[#404040]">
      <span className="w-2 h-2 rounded-full bg-[#2953E8]" aria-hidden="true" />
      <span>{currentTime}</span>
    </div>
  );
}

function AnalyzerStatusBadge() {
  const [summary, setSummary] = useState<{ total: number; online: number } | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      try {
        const res = await fetch('/api/analyzers/summary', { cache: 'no-store' });
        if (res.ok && active) {
          const data = await res.json();
          setSummary({ total: Number(data.total) || 0, online: Number(data.online) || 0 });
        }
      } catch {
        // Leave unknown gracefully
      }
    };
    void load();
    const timer = setInterval(load, 60000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const isOnline = Boolean(summary && summary.online > 0);
  const label = summary
    ? `${summary.online}/${summary.total} Analyzers Active`
    : 'Analyzers';

  return (
    <Link
      href="/analyzers"
      className={`hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2953E8]/40 ${
        isOnline
          ? 'bg-[#E2FFE7] hover:bg-[#D1FAD8] text-[#166534]'
          : 'bg-[#F4F4F4] hover:bg-[#EEF2FF] text-[#404040]'
      }`}
      title="View Analyzer Hub"
    >
      <span
        className={`w-2 h-2 rounded-full shrink-0 ${isOnline ? 'bg-[#16A34A]' : 'bg-[#666666]'}`}
        aria-hidden="true"
      />
      <span>{label}</span>
    </Link>
  );
}

function getVoraPageTitle(pathname: string | null): { full: string; short: string } {
  if (!pathname || pathname === '/') return { full: 'Dashboard', short: 'Dashboard' };
  if (pathname.startsWith('/workstation')) return { full: 'Workstation', short: 'Workstation' };
  if (pathname.startsWith('/patients')) return { full: 'Patients', short: 'Patients' };
  if (pathname.startsWith('/orders/new')) return { full: 'Order Test', short: 'Order Test' };
  if (pathname.startsWith('/worklists')) return { full: 'Worklists & Logs', short: 'Worklists' };
  if (pathname.startsWith('/culture')) return { full: 'Microbiology & Culture', short: 'Culture Lab' };
  if (pathname.startsWith('/analyzers')) return { full: 'Analyzer Hub', short: 'Analyzers' };
  if (pathname.startsWith('/qc')) return { full: 'Quality Control', short: 'QC' };
  if (pathname.startsWith('/billing')) return { full: 'Billing & Cashier', short: 'Billing' };
  if (pathname.startsWith('/inventory')) return { full: 'Reagents & Stock', short: 'Inventory' };
  if (pathname.startsWith('/analytics')) return { full: 'Lab Analytics', short: 'Analytics' };
  if (pathname.startsWith('/settings')) return { full: 'Settings & Catalog', short: 'Settings' };
  if (pathname.startsWith('/reports')) return { full: 'Medical Reports', short: 'Reports' };
  return { full: 'LabWise LIS', short: 'LabWise' };
}

export default function Header({ isMobileMenuOpen = false, onMobileMenuToggle }: HeaderProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  if (pathname === '/login') {
    return null;
  }

  const pageTitle = getVoraPageTitle(pathname);
  const avatarInitial =
    (user?.fullNameAr || user?.fullName || user?.username || 'A').trim().charAt(0).toUpperCase();

  return (
    <motion.header
      dir="ltr"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={springSmooth}
      className="bg-white border-b border-[#EEEEEE] px-3.5 sm:px-7 py-2.5 sm:py-3.5 no-print z-30 flex-shrink-0"
    >
      <div className="flex items-center justify-between gap-2 sm:gap-4">
        {/* Left Side: Mobile Menu Button, Desktop Sidebar Toggle & Page Title */}
        <div className="flex items-center gap-2.5 sm:gap-4 min-w-0 flex-1 xl:flex-initial">
          {onMobileMenuToggle && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.14 }}
              onClick={onMobileMenuToggle}
              data-testid="mobile-nav-toggle"
              aria-label={isMobileMenuOpen ? 'إغلاق القائمة الجانبية' : 'فتح القائمة الجانبية'}
              aria-expanded={isMobileMenuOpen}
              className={`lg:hidden w-11 h-11 sm:w-10 sm:h-10 shrink-0 rounded-2xl flex items-center justify-center text-lg font-bold transition-colors cursor-pointer border ${
                isMobileMenuOpen
                  ? 'bg-[#09268A] text-white keep-white border-[#09268A]'
                  : 'bg-[#F8F8F8] hover:bg-[#EEF2FF] text-[#3E4954] border-[#F0F0F0]'
              }`}
              title={isMobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            >
              {isMobileMenuOpen ? (
                <X className="w-5 h-5" strokeWidth={2.2} />
              ) : (
                <Menu className="w-5 h-5" strokeWidth={2.2} />
              )}
            </motion.button>
          )}

          {/* Desktop Sidebar Toggle */}
          <motion.button
            whileTap={{ scale: 0.97 }}
            transition={{ duration: 0.14 }}
            onClick={() => window.dispatchEvent(new CustomEvent('toggle-sidebar'))}
            aria-label="Toggle Sidebar"
            className="hidden lg:flex w-10 h-10 shrink-0 rounded-2xl hover:bg-[#EEF2FF] items-center justify-center text-[#3E4954] hover:text-[#2953E8] transition-colors cursor-pointer"
            title="Toggle Sidebar (إظهار / إخفاء الشريط الجانبي)"
          >
            <Menu className="w-5 h-5" strokeWidth={2.2} />
          </motion.button>

          <div className="flex items-center gap-3 min-w-0">
            <h1 className="font-semibold text-base sm:text-xl text-[#000000] tracking-tight truncate">
              <span className="sm:hidden">{pageTitle.short}</span>
              <span className="hidden sm:inline">{pageTitle.full}</span>
            </h1>
            <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF2FF] text-[#2953E8] text-[11px] font-semibold whitespace-nowrap shrink-0">
              <Microscope className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
              <span>معمل مستشفى العبور</span>
            </span>
          </div>
        </div>

        {/* Center: Vora Pill Search Bar (xl+) */}
        <div className="hidden xl:flex flex-1 min-w-[160px] max-w-md mx-2">
          <motion.div
            whileTap={{ scale: 0.99 }}
            transition={{ duration: 0.14 }}
            className="w-full relative"
          >
            <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[#5A5A5A] pointer-events-none" strokeWidth={2} />
            <input
              type="text"
              dir="rtl"
              placeholder="بحث سريع..."
              className="w-full h-11 pl-10 pr-16 text-right text-[13px] rounded-[31px] bg-white border border-[#F1F1F1] text-[#0F0F0F] placeholder-[#AAAAAA] focus:outline-none focus:ring-2 focus:ring-[#2953E8]/20 focus:border-[#2953E8] transition-colors cursor-pointer"
              readOnly
              onClick={() => {
                window.dispatchEvent(new CustomEvent('labwise:open-global-search'));
              }}
            />
            <kbd className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold bg-[#F4F4F4] text-[#7A7A7A] border border-[#E6E6E6] px-2 py-0.5 rounded-lg font-mono pointer-events-none">
              Ctrl+/
            </kbd>
          </motion.div>
        </div>

        {/* Right Side: Quick Search Icon, Camera Scan, Clock, Analyzers Badge & User Profile */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            aria-label="Global Search"
            onClick={() => {
              window.dispatchEvent(new CustomEvent('labwise:open-global-search'));
            }}
            className="hidden md:flex xl:hidden w-10 h-10 rounded-full items-center justify-center bg-[#F8F8F8] hover:bg-[#EEF2FF] border border-[#F1F1F1] text-[#67636D] cursor-pointer shrink-0"
            title="بحث سريع (Ctrl+/)"
          >
            <Search className="w-4 h-4" strokeWidth={2} />
          </button>

          {/* Tablet Camera Scanner (phones already have prominent Scan button in MobileBottomNav) */}
          <div className="hidden md:block">
            <MobileCameraTrigger
              label="مسح"
              className="!px-3 !min-h-[40px] text-xs"
              title="مسح باركود العينة أو QR التقرير"
            />
          </div>

          {/* Live System Time */}
          <HeaderClock />

          {/* Quick Analyzer Status Pill */}
          <div>
            <AnalyzerStatusBadge />
          </div>

          <div className="hidden sm:block w-px h-8 bg-[#F6F6F6]" />

          {/* User Avatar & Power Off */}
          <div className="flex items-center gap-2.5">
            <div className="relative w-10 h-10 rounded-full bg-[#EEF2FF] text-[#2953E8] hidden sm:flex items-center justify-center font-bold text-sm shrink-0">
              <span>{avatarInitial}</span>
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#54D969] border-2 border-white" />
            </div>

            <div className="text-left hidden sm:block">
              <div className="text-xs font-semibold text-[#000000] leading-tight whitespace-nowrap">
                {user?.fullNameAr || user?.fullName || user?.username || '...'}
              </div>
              <div className="text-[11px] font-medium text-[#8F8F8F] capitalize">
                {user?.role || '...'} • El-Obour Lab
              </div>
            </div>

            <motion.button
              type="button"
              aria-label="Logout"
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.14 }}
              onClick={() => logout()}
              className="w-10 h-10 rounded-full flex items-center justify-center bg-[#F8F8F8] hover:bg-[#FFEBEB] text-[#67636D] hover:text-[#FF4C41] transition-colors cursor-pointer shrink-0"
              title="تسجيل الخروج (Power Off / Logout)"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
                <line x1="12" y1="2" x2="12" y2="12" />
              </svg>
            </motion.button>
          </div>
        </div>
      </div>
      <GlobalSearchModal />
    </motion.header>
  );
}
