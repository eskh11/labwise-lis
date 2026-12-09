'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Menu, Microscope, Search, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Badge } from '@/components/ui';
import { springSmooth, springBouncy } from '@/components/ui/Motion';
import MobileCameraTrigger from '@/components/MobileCameraTrigger';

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
    <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/70 border border-slate-200/80 text-xs font-mono font-bold text-slate-700 shadow-xs">
      <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
      <span>{currentTime}</span>
    </div>
  );
}

export default function Header({ isMobileMenuOpen = false, onMobileMenuToggle }: HeaderProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  if (pathname === '/login') {
    return null;
  }

  return (
    <motion.header
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={springSmooth}
      className="px-3 sm:px-6 pt-3 sm:pt-4 pb-2 no-print z-30"
    >
      <div className="glass-light-surface rounded-[22px] sm:rounded-[24px] px-2.5 sm:px-5 py-2.5 sm:py-3 flex items-center justify-between gap-1.5 sm:gap-4 border border-white/85 shadow-light-glass">
        {/* Left Side: Mobile Menu Button, Desktop Sidebar Toggle & Hospital Branding */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 xl:flex-initial">
          {onMobileMenuToggle && (
            <motion.button
              type="button"
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.92 }}
              transition={springBouncy}
              onClick={onMobileMenuToggle}
              data-testid="mobile-nav-toggle"
              aria-label={isMobileMenuOpen ? 'إغلاق القائمة الجانبية' : 'فتح القائمة الجانبية'}
              aria-expanded={isMobileMenuOpen}
              className={`lg:hidden w-11 h-11 sm:w-10 sm:h-10 shrink-0 rounded-xl flex items-center justify-center text-lg font-bold transition-colors cursor-pointer border shadow-2xs ${
                isMobileMenuOpen
                  ? 'bg-slate-900 text-white keep-white border-slate-900'
                  : 'bg-white/90 hover:bg-white text-slate-700 border-slate-200/90'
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
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.9 }}
            transition={springBouncy}
            onClick={() => window.dispatchEvent(new CustomEvent('toggle-sidebar'))}
            aria-label="Toggle Sidebar"
            className="hidden lg:flex w-9 h-9 shrink-0 rounded-xl hover:bg-black/5 items-center justify-center text-slate-500 hover:text-blue-600 transition-colors cursor-pointer border border-transparent hover:border-slate-200"
            title="Toggle Sidebar (إظهار / إخفاء الشريط الجانبي)"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <line x1="9" y1="3" x2="9" y2="21" />
            </svg>
          </motion.button>

          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <motion.div
              whileHover={{ scale: 1.08, rotate: 6 }}
              transition={springBouncy}
              className="w-9 h-9 shrink-0 rounded-xl brand-blue-pill flex items-center justify-center text-white shadow-brand-blue"
            >
              <Microscope className="w-5 h-5" strokeWidth={2} />
            </motion.div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-xs min-[390px]:text-sm sm:text-base text-slate-900 tracking-tight truncate">
                  معمل مستشفي العبور
                </h1>
                <Badge variant="completed" dot={true} className="hidden sm:inline-flex text-[10px] py-0 shrink-0">
                  LIS Active
                </Badge>
              </div>
              <p className="text-[11px] text-slate-500 hidden lg:block truncate">
                El-Obour Hospital Laboratory Information System
              </p>
            </div>
          </div>
        </div>

        {/* Center: Frosted Glass Search Bar (xl+) */}
        <div className="hidden xl:flex flex-1 min-w-[130px] max-w-xs 2xl:max-w-md mx-2">
          <motion.div
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            transition={springSmooth}
            className="w-full relative"
          >
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" strokeWidth={2} />
            <input
              type="text"
              placeholder="Search patients, MRN, sample barcode... (Press ⌘K)"
              className="w-full pl-9 pr-14 py-2 text-xs rounded-full bg-white/70 border border-slate-200/80 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:bg-white transition-colors shadow-xs cursor-pointer"
              readOnly
              onClick={() => {
                const event = new KeyboardEvent('keydown', { key: 'k', metaKey: true });
                window.dispatchEvent(event);
              }}
            />
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded border border-slate-200">
              ⌘K
            </kbd>
          </motion.div>
        </div>

        {/* Right Side: Quick Search Icon (md..lg), Mobile Camera Scan, Clock, Analyzers Badge & User Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            aria-label="Global Search"
            onClick={() => {
              const event = new KeyboardEvent('keydown', { key: 'k', metaKey: true });
              window.dispatchEvent(event);
            }}
            className="hidden md:flex xl:hidden w-10 h-10 rounded-full items-center justify-center bg-white/80 hover:bg-white border border-slate-200/80 text-slate-600 text-xs shadow-2xs cursor-pointer shrink-0"
            title="Search (⌘K)"
          >
            <Search className="w-4 h-4" strokeWidth={2} />
          </button>

          {/* Phone & Tablet Camera Scanner (hidden on desktop) */}
          <MobileCameraTrigger
            label="مسح"
            className="!px-2.5 sm:!px-3 !min-h-[42px] sm:!min-h-[40px] text-xs"
            title="مسح باركود العينة أو QR التقرير"
          />

          {/* Live System Time (isolated so Header stays idle on phones) */}
          <HeaderClock />

          {/* Quick Analyzer Status Pill */}
          <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.95 }} transition={springBouncy}>
            <Link
              href="/analyzers"
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 text-emerald-700 text-xs font-bold transition-colors shadow-xs whitespace-nowrap"
              title="View Analyzer Hub"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping shrink-0" />
              <span>6 Analyzers Online</span>
            </Link>
          </motion.div>

          {/* User Capsule & Power Off */}
          <div className="flex items-center gap-2 pl-2 border-l border-slate-200/70">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-bold text-slate-900 leading-tight whitespace-nowrap">
                {user?.fullNameAr || user?.fullName || user?.username || '...'}
              </div>
              <div className="text-[10px] font-semibold text-blue-600 capitalize">
                {user?.role || '...'}
              </div>
            </div>

            <motion.button
              type="button"
              aria-label="Logout"
              whileHover={{ scale: 1.1, rotate: -6 }}
              whileTap={{ scale: 0.9 }}
              transition={springBouncy}
              onClick={() => logout()}
              className="w-10 h-10 sm:w-9 sm:h-9 rounded-full flex items-center justify-center hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200/80 hover:border-rose-200 transition-colors text-xs cursor-pointer shadow-2xs shrink-0"
              title="تسجيل الخروج (Power Off / Logout)"
            >
              <svg className="w-4 h-4 text-slate-500 hover:text-rose-600 transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
                <line x1="12" y1="2" x2="12" y2="12" />
              </svg>
            </motion.button>
          </div>
        </div>
      </div>
    </motion.header>
  );
}
