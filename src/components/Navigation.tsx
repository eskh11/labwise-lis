'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import { Bell, Check, ChevronDown, Plus, Siren, X } from 'lucide-react';
import { springSmooth, easeApple } from '@/components/ui/Motion';
import { useAuth } from '@/context/AuthContext';

interface NavigationProps {
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
}

interface AlertItem {
  id: string;
  orderId: string;
  orderNumber: string;
  patientName: string;
  patientCode: string;
  testName: string;
  value: string;
  unit: string;
  flag: string;
  enteredAt?: string;
}

function formatAlertAge(iso?: string): string {
  if (!iso) return '';
  const diffMs = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 0) return 'الآن';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'الآن';
  if (mins < 60) return `منذ ${mins} د`;
  const hrs = Math.floor(mins / 60);
  return `منذ ${hrs} س`;
}

export default function Navigation({ isMobileOpen = false, onMobileClose }: NavigationProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMoreExpanded, setIsMoreExpanded] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isDesktop, setIsDesktop] = useState(true);

  // Live Alerts State
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [criticalCount, setCriticalCount] = useState(0);
  const [notifyingIds, setNotifyingIds] = useState<Record<string, boolean>>({});
  const [showAlertsDropdown, setShowAlertsDropdown] = useState(false);
  const [popoverCoords, setPopoverCoords] = useState<{ top: number; left: number; width: number }>({
    top: 70,
    left: 24,
    width: 300,
  });

  const alertsBtnRef = useRef<HTMLButtonElement>(null);
  const alertsPopoverRef = useRef<HTMLDivElement>(null);

  // Responsive check & persistent collapse state
  useEffect(() => {
    setMounted(true);

    const checkDesktop = () => {
      setIsDesktop(window.innerWidth >= 1024);
    };
    checkDesktop();
    window.addEventListener('resize', checkDesktop);

    try {
      const saved = localStorage.getItem('labwise_sidebar_collapsed');
      if (saved !== null) {
        setIsCollapsed(saved === 'true');
      }
    } catch (e) {
      console.error(e);
    }

    const handleToggleEvent = () => {
      setIsCollapsed((prev) => {
        const next = !prev;
        try {
          localStorage.setItem('labwise_sidebar_collapsed', String(next));
        } catch {}
        return next;
      });
    };

    window.addEventListener('toggle-sidebar', handleToggleEvent);
    return () => {
      window.removeEventListener('resize', checkDesktop);
      window.removeEventListener('toggle-sidebar', handleToggleEvent);
    };
  }, []);

  const fetchAlerts = async () => {
    if (!user) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      return;
    }
    try {
      const res = await fetch('/api/alerts', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setAlerts(data.alerts || []);
        setCriticalCount(data.criticalCount || 0);
      }
    } catch (err) {
      console.error('Failed to load lab alerts:', err);
    }
  };

  // Fetch real-time critical laboratory alerts (skip when tab hidden or unauthenticated)
  useEffect(() => {
    if (!user) return;
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 25000);
    const handleAlertsEvent = () => {
      void fetchAlerts();
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void fetchAlerts();
      }
    };
    window.addEventListener('labwise-alerts-updated', handleAlertsEvent);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearInterval(interval);
      window.removeEventListener('labwise-alerts-updated', handleAlertsEvent);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [user]);

  const handleMarkNotified = async (alertId: string) => {
    if (notifyingIds[alertId]) return;
    setNotifyingIds((prev) => ({ ...prev, [alertId]: true }));

    // Optimistic hide after brief check feedback
    const prevAlerts = alerts;
    const prevCount = criticalCount;

    try {
      const res = await fetch('/api/alerts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: alertId }),
      });
      if (!res.ok) throw new Error('Failed to acknowledge alert');

      setAlerts((curr) => curr.filter((a) => a.id !== alertId));
      setCriticalCount((curr) => Math.max(0, curr - 1));
      void fetchAlerts();
    } catch (err) {
      console.error('Failed to mark alert notified:', err);
      setAlerts(prevAlerts);
      setCriticalCount(prevCount);
    } finally {
      setNotifyingIds((prev) => {
        const copy = { ...prev };
        delete copy[alertId];
        return copy;
      });
    }
  };

  // Compute portal popover position cleanly when opened or sidebar toggles
  const updatePopoverPosition = () => {
    if (!alertsBtnRef.current) return;
    const rect = alertsBtnRef.current.getBoundingClientRect();
    const collapsedView = isDesktop && isCollapsed;
    if (collapsedView) {
      setPopoverCoords({
        top: Math.max(12, rect.top),
        left: rect.right + 14,
        width: 340,
      });
    } else {
      setPopoverCoords({
        top: rect.bottom + 8,
        left: rect.left,
        width: Math.max(rect.width, 330),
      });
    }
  };

  useEffect(() => {
    if (showAlertsDropdown) {
      updatePopoverPosition();
      window.addEventListener('resize', updatePopoverPosition);
      window.addEventListener('scroll', updatePopoverPosition, true);
    }
    return () => {
      window.removeEventListener('resize', updatePopoverPosition);
      window.removeEventListener('scroll', updatePopoverPosition, true);
    };
  }, [showAlertsDropdown, isCollapsed, isDesktop]);

  // Close alerts dropdown on outside click or Escape key
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        alertsBtnRef.current &&
        !alertsBtnRef.current.contains(target) &&
        alertsPopoverRef.current &&
        !alertsPopoverRef.current.contains(target)
      ) {
        setShowAlertsDropdown(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowAlertsDropdown(false);
    };
    if (showAlertsDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      window.addEventListener('keydown', handleEscape);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [showAlertsDropdown]);

  if (pathname === '/login') {
    return null;
  }

  const collapsedMode = isDesktop && isCollapsed;

  // 1. The 4 Primary Core Modules (Always Visible, Available for All Staff)
  const primaryNavItems = [
    {
      href: '/',
      labelEn: 'Dashboard',
      labelAr: 'الرئيسية',
      icon: (
        <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
      ),
    },
    {
      href: '/workstation',
      labelEn: 'Workstation',
      labelAr: 'محطة العمل',
      badge: 'Core',
      badgeColor: 'bg-[#EEF2FF] text-[#2953E8]',
      icon: (
        <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
        </svg>
      ),
    },
    {
      href: '/patients',
      labelEn: 'Patients',
      labelAr: 'المرضى والاستقبال',
      icon: (
        <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
    },
    {
      href: '/orders/new',
      labelEn: 'Order Test',
      labelAr: 'طلب فحص جديد',
      icon: (
        <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
        </svg>
      ),
    },
    {
      href: '/worklists',
      labelEn: 'Worklists & Logs',
      labelAr: 'أوراق العمل والإحصاء',
      icon: (
        <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
    },
    {
      href: '/culture',
      labelEn: 'Microbiology & Culture',
      labelAr: 'الميكروبيولوجي والمزارع',
      icon: (
        <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
        </svg>
      ),
    },
  ];

  // 2. Secondary Modules inside "المزيد (More)" (Always Available for All Staff)
  const secondaryNavItems = [
    {
      href: '/analyzers',
      labelEn: 'Analyzer Hub',
      labelAr: 'ربط الأجهزة المخبرية',
      badge: '6 Live',
      badgeColor: 'bg-[#E2FFE7] text-[#379941]',
      icon: (
        <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
        </svg>
      ),
    },
    {
      href: '/qc',
      labelEn: 'Quality Control',
      labelAr: 'ضبط الجودة (QC)',
      icon: (
        <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      ),
    },
    {
      href: '/billing',
      labelEn: 'Billing & Cashier',
      labelAr: 'الخزينة والحسابات',
      icon: (
        <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
    },
    {
      href: '/inventory',
      labelEn: 'Reagents & Stock',
      labelAr: 'المخزون والكواشف',
      icon: (
        <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      ),
    },
    {
      href: '/analytics',
      labelEn: 'Analytics',
      labelAr: 'الإحصائيات والمؤشرات',
      icon: (
        <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
        </svg>
      ),
    },
    {
      href: '/settings',
      labelEn: 'Settings & Catalog',
      labelAr: 'إعدادات المعمل ودليل التحاليل',
      badge: 'Admin',
      badgeColor: 'bg-[#EEF2FF] text-[#2953E8]',
      icon: (
        <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
    },
  ];

  const services = [
    { name: 'Cobas c311 LIS', status: 'Online', color: 'bg-emerald-500' },
    { name: 'Sysmex XN-550', status: 'Online', color: 'bg-emerald-500' },
    { name: 'Tosoh HbA1c HPLC', status: 'Ready', color: 'bg-blue-500' },
  ];

  // Auto-expand "More" if currently visiting a secondary route
  const isVisitingSecondary = secondaryNavItems.some(
    (item) => pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href))
  );

  // Portal-rendered Critical Alerts Popover (never clipped by collapsed sidebar, crisp high-opacity surface)
  const alertsPopover =
    mounted &&
    createPortal(
      <AnimatePresence>
        {showAlertsDropdown && (
          <motion.div
            ref={alertsPopoverRef}
            initial={{ opacity: 0, scale: 0.94, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: -6 }}
            transition={springSmooth}
            style={{
              position: 'fixed',
              top: popoverCoords.top,
              left: popoverCoords.left,
              width: popoverCoords.width,
              zIndex: 9999,
            }}
            className="glass-popover-solid rounded-2xl p-3.5"
          >
            <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-200/80 text-xs">
              <div>
                <span className="font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Siren className="w-4 h-4 text-rose-600 shrink-0" strokeWidth={2} />
                  <span>النتائج الحرجة والتنبيهات</span>
                </span>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  تختفي تلقائياً بعد 24 ساعة أو عند تأكيد التبليغ
                </p>
              </div>
              <span className="text-[10px] bg-rose-100 text-rose-800 border border-rose-200 px-2 py-0.5 rounded-full font-bold shrink-0">
                {criticalCount} عاجل
              </span>
            </div>

            <div className="py-2.5 space-y-2 max-h-72 overflow-y-auto no-scrollbar">
              {alerts.length === 0 ? (
                <div className="py-5 text-center text-xs text-slate-500 font-medium">
                  لا توجد نتائج حرجة غير مبلّغ عنها خلال آخر 24 ساعة.
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {alerts.map((alt) => {
                    const isMarking = Boolean(notifyingIds[alt.id]);
                    return (
                      <motion.div
                        key={alt.id}
                        layout
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: 16, height: 0, marginBottom: 0 }}
                        transition={{ duration: 0.16 }}
                        className="p-2.5 rounded-xl bg-rose-50 hover:bg-rose-100/80 border border-rose-200 transition-colors text-xs shadow-2xs"
                      >
                        <Link
                          href={`/workstation/${alt.orderId}`}
                          onClick={() => {
                            setShowAlertsDropdown(false);
                            if (onMobileClose) onMobileClose();
                          }}
                          className="block"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900 truncate">{alt.patientName}</span>
                            <span className="text-[10px] font-black text-white bg-rose-600 px-1.5 py-0.5 rounded-md uppercase font-mono flex-shrink-0">
                              {alt.flag}
                            </span>
                          </div>
                          <div className="text-[11px] text-rose-900 font-semibold mt-1 flex items-center justify-between gap-2">
                            <span className="truncate">{alt.testName}</span>
                            <span className="font-bold font-mono flex-shrink-0">
                              {alt.value} {alt.unit}
                            </span>
                          </div>
                        </Link>

                        <div className="mt-2 pt-1.5 border-t border-rose-200/70 flex items-center justify-between gap-2">
                          <span className="text-[10px] font-mono text-slate-500 truncate">
                            {alt.orderNumber}
                            {alt.enteredAt ? ` · ${formatAlertAge(alt.enteredAt)}` : ''}
                          </span>

                          <label
                            onClick={(e) => e.stopPropagation()}
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg border text-[11px] font-bold transition-colors select-none cursor-pointer shrink-0 ${
                              isMarking
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-700 opacity-75'
                                : 'bg-white hover:bg-emerald-50 border-rose-200 hover:border-emerald-300 text-slate-700 hover:text-emerald-800'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isMarking}
                              disabled={isMarking}
                              onChange={() => handleMarkNotified(alt.id)}
                              aria-label={`تم التبليغ لنتيجة ${alt.testName}`}
                              className="w-3.5 h-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer accent-emerald-600"
                            />
                            <span>تم التبليغ</span>
                          </label>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              )}
            </div>

            <Link
              href="/workstation"
              onClick={() => {
                setShowAlertsDropdown(false);
                if (onMobileClose) onMobileClose();
              }}
              className="mt-1 block w-full py-2 text-center text-xs font-bold brand-blue-pill text-white rounded-xl shadow-brand-blue hover:brightness-105 transition"
            >
              فتح محطة العمل (Workstation) →
            </Link>
          </motion.div>
        )}
      </AnimatePresence>,
      document.body
    );

  const sidebarShell = (
    <div className="w-full h-full bg-white border-r border-[#EEEEEE] shadow-vora-sidebar py-4 px-3 flex flex-col relative">
      {/* Vora Brand Logo Zone */}
      <div
        className={`flex items-center gap-3 px-2 pb-4 mb-2 border-b border-[#F0F0F0] flex-shrink-0 ${
          collapsedMode ? 'justify-center px-0' : ''
        }`}
      >
        <Link
          href="/"
          onClick={onMobileClose}
          className="flex items-center gap-3 min-w-0"
          title="LabWise LIS — El-Obour Hospital"
        >
          <div className="w-11 h-11 shrink-0 rounded-[16px] bg-[#2953E8] text-white flex items-center justify-center shadow-brand-blue relative overflow-hidden">
            <svg className="w-5 h-5 relative z-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 18h8"/><path d="M3 22h18"/><path d="M14 22a7 7 0 1 0 0-14h-1"/><path d="M9 14h2"/><path d="M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2Z"/><path d="M12 6V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3"/>
            </svg>
          </div>
          {!collapsedMode && (
            <div className="min-w-0">
              <div className="font-vora-display text-[25px] leading-none text-[#3E486B] tracking-tight">
                LabWise<span className="text-[#2953E8]">.</span>
              </div>
              <div className="text-[10px] font-medium text-[#9B9B9B] truncate mt-0.5">
                El-Obour LIS
              </div>
            </div>
          )}
        </Link>
      </div>

      {/* Mobile / Tablet Drawer Header with Clear Close Button */}
      {!isDesktop && (
        <div
          dir="rtl"
          className="flex items-center justify-between px-2 pb-2.5 mb-2 border-b border-[#F0F0F0]"
        >
          <span className="text-xs font-bold text-[#0F0F0F]">القائمة الرئيسية</span>
          <button
            type="button"
            onClick={onMobileClose}
            data-testid="mobile-nav-close"
            aria-label="إغلاق القائمة الجانبية"
            className="min-h-[36px] px-3 rounded-full bg-[#F4F4F4] hover:bg-[#EEF2FF] text-[#404040] font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" strokeWidth={2.2} />
            <span>إغلاق</span>
          </button>
        </div>
      )}

          {/* Top Section: Live Lab Alerts & Top Action */}
          <div className="w-full space-y-2 flex-shrink-0">
            {/* 1. Live Alerts Capsule */}
            <motion.button
              ref={alertsBtnRef}
              type="button"
              whileTap={{ scale: 0.985 }}
              transition={{ duration: 0.14 }}
              onClick={() => setShowAlertsDropdown((prev) => !prev)}
              className={`w-full h-11 rounded-[16px] border text-xs font-semibold transition-all cursor-pointer select-none flex items-center overflow-hidden ${
                criticalCount > 0
                  ? 'bg-[#FFEBEB] hover:bg-[#FFE0DE] text-[#FF4C41] border-transparent'
                  : 'bg-[#F8F8F8] hover:bg-[#EEF2FF] text-[#404040] border-[#F0F0F0] hover:border-[#2953E8]/30'
              }`}
              title={
                criticalCount > 0
                  ? `${criticalCount} نتائج حرجة تستوجب الإبلاغ الفوري`
                  : 'التنبيهات (لا توجد نتائج حرجة)'
              }
            >
              {/* Fixed 44x44 Left Anchor Icon Box - Never Jumps! */}
              <div className="w-11 h-11 flex items-center justify-center flex-shrink-0 relative">
                <Bell className="w-4 h-4" strokeWidth={2} />
                {criticalCount > 0 && (
                  <span
                    className={`absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#FF4C41] text-white text-[9px] font-black flex items-center justify-center border-2 border-white shadow-xs ${
                      collapsedMode ? 'opacity-100' : 'opacity-90'
                    }`}
                  >
                    {criticalCount}
                  </span>
                )}
              </div>

              <AnimatePresence initial={false}>
                {!collapsedMode && (
                  <motion.div
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: 'auto' }}
                    exit={{ opacity: 0, width: 0 }}
                    transition={{ duration: 0.18, ease: easeApple }}
                    className="flex-1 flex items-center justify-between pr-3 overflow-hidden whitespace-nowrap"
                  >
                    <span className="inline-flex items-center gap-1 truncate text-[11px]">
                      {criticalCount > 0 ? (
                        <>
                          <Siren className="w-3.5 h-3.5 text-[#FF4C41] shrink-0" strokeWidth={2.2} />
                          <span>{criticalCount} نتائج حرجة</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#379941] shrink-0" strokeWidth={2.4} />
                          <span>حالة المعمل مستقرة</span>
                        </>
                      )}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 opacity-70 ml-1 shrink-0" strokeWidth={2} />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>

            {/* 2. Top Prominent Action: "+ طلب فحص جديد" */}
            <motion.div whileTap={{ scale: 0.985 }} transition={{ duration: 0.14 }}>
              <Link
                href="/orders/new"
                onClick={onMobileClose}
                className="w-full h-12 brand-blue-pill text-white font-semibold rounded-[18px] flex items-center text-xs select-none overflow-hidden transition-all"
                title="طلب فحص جديد (New Order)"
              >
                {/* Fixed 44x48 Icon Box */}
                <div className="w-11 h-12 flex items-center justify-center flex-shrink-0">
                  <Plus className="w-5 h-5" strokeWidth={2.4} />
                </div>

                <AnimatePresence initial={false}>
                  {!collapsedMode && (
                    <motion.span
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: 'auto' }}
                      exit={{ opacity: 0, width: 0 }}
                      transition={{ duration: 0.18, ease: easeApple }}
                      className="pr-3 whitespace-nowrap overflow-hidden truncate"
                    >
                      طلب فحص جديد (New Order)
                    </motion.span>
                  )}
                </AnimatePresence>
              </Link>
            </motion.div>
          </div>

          {/* Divider */}
          <div className="my-2.5 border-t border-[#F0F0F0] flex-shrink-0" />

          {/* Middle Scrollable Section: The Core Navigation Links + "More" Accordion */}
          <LayoutGroup id="sidebar-nav">
            <div className="flex-1 w-full overflow-y-auto overflow-x-hidden space-y-1.5 no-scrollbar pb-2">
              <nav className="space-y-1 w-full">
                {primaryNavItems.map((item) => {
                  const isActive =
                    pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));

                  return (
                    <motion.div
                      key={item.href}
                      whileTap={{ scale: 0.985 }}
                      transition={{ duration: 0.14 }}
                    >
                      <Link
                        href={item.href}
                        onClick={onMobileClose}
                        className={`relative w-full h-11 flex items-center rounded-[14px] text-[13px] transition-colors select-none overflow-hidden ${
                          isActive
                            ? 'text-[#2953E8] font-semibold bg-[#EEF2FF]/65'
                            : 'text-[#9B9B9B] font-medium hover:text-[#2953E8] hover:bg-[#F8F8F8]'
                        }`}
                        title={`${item.labelEn} (${item.labelAr})`}
                      >
                        {isActive && (
                          <motion.div
                            layoutId="sidebar-active-pill"
                            transition={springSmooth}
                            className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#2953E8] rounded-r-[22px] pointer-events-none"
                          />
                        )}

                        <div
                          className={`relative z-10 w-11 h-11 flex items-center justify-center flex-shrink-0 ${
                            isActive ? 'text-[#2953E8]' : 'text-[#9B9B9B]'
                          }`}
                        >
                          {item.icon}
                        </div>

                        <AnimatePresence initial={false}>
                          {!collapsedMode && (
                            <motion.div
                              initial={{ opacity: 0, width: 0 }}
                              animate={{ opacity: 1, width: 'auto' }}
                              exit={{ opacity: 0, width: 0 }}
                              transition={{ duration: 0.18, ease: easeApple }}
                              className="relative z-10 flex-1 flex items-center justify-between pr-2 min-w-0 overflow-hidden whitespace-nowrap"
                            >
                              <span className="truncate">{item.labelEn}</span>
                              {item.badge && (
                                <span
                                  className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ml-1.5 ${
                                    item.badgeColor || 'bg-[#F4F4F4] text-[#656565]'
                                  }`}
                                >
                                  {item.badge}
                                </span>
                              )}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </Link>
                    </motion.div>
                  );
                })}
              </nav>

              {/* "المزيد (More)" Collapsible Accordion */}
              <div className="pt-1.5 w-full">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  transition={{ duration: 0.14 }}
                  onClick={() => {
                    if (collapsedMode) {
                      setIsCollapsed(false);
                      try {
                        localStorage.setItem('labwise_sidebar_collapsed', 'false');
                      } catch {}
                      setIsMoreExpanded(true);
                    } else {
                      setIsMoreExpanded((prev) => !prev);
                    }
                  }}
                  className={`relative w-full h-11 flex items-center rounded-[14px] text-[13px] transition-colors cursor-pointer select-none overflow-hidden ${
                    collapsedMode && isVisitingSecondary
                      ? 'text-[#2953E8] font-semibold bg-[#EEF2FF]/65'
                      : 'text-[#656565] font-medium hover:text-[#2953E8] hover:bg-[#F8F8F8]'
                  }`}
                  title="المزيد من الأقسام (More Modules)"
                >
                  {collapsedMode && isVisitingSecondary && (
                    <motion.div
                      layoutId="sidebar-active-pill"
                      transition={springSmooth}
                      className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#2953E8] rounded-r-[22px] pointer-events-none"
                    />
                  )}

                  <div className="relative z-10 w-11 h-11 flex items-center justify-center flex-shrink-0 text-lg font-black text-[#2953E8]">
                    ⋯
                  </div>

                  <AnimatePresence initial={false}>
                    {!collapsedMode && (
                      <motion.div
                        initial={{ opacity: 0, width: 0 }}
                        animate={{ opacity: 1, width: 'auto' }}
                        exit={{ opacity: 0, width: 0 }}
                        transition={{ duration: 0.18, ease: easeApple }}
                        className="relative z-10 flex-1 flex items-center justify-between pr-2 overflow-hidden whitespace-nowrap"
                      >
                        <span>المزيد من الأقسام (More)</span>
                        <motion.span
                          animate={{ rotate: isMoreExpanded || isVisitingSecondary ? 180 : 0 }}
                          transition={springSmooth}
                          className="text-xs inline-block"
                        >
                          ▾
                        </motion.span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.button>

                {/* Smooth Framer Motion Accordion for Secondary Links */}
                <AnimatePresence initial={false}>
                  {!collapsedMode && (isMoreExpanded || isVisitingSecondary) && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: easeApple }}
                      className="overflow-hidden"
                    >
                      <div className="space-y-1 pt-1">
                        {secondaryNavItems.map((item) => {
                          const isActive =
                            pathname === item.href ||
                            (item.href !== '/' && pathname.startsWith(item.href));

                          return (
                            <motion.div
                              key={item.href}
                              whileTap={{ scale: 0.985 }}
                              transition={{ duration: 0.14 }}
                            >
                              <Link
                                href={item.href}
                                onClick={onMobileClose}
                                className={`relative w-full h-10 flex items-center rounded-[12px] text-[12.5px] transition-colors select-none overflow-hidden ${
                                  isActive
                                    ? 'text-[#2953E8] font-semibold bg-[#EEF2FF]/65'
                                    : 'text-[#9B9B9B] font-normal hover:text-[#2953E8] hover:bg-[#F8F8F8]'
                                }`}
                              >
                                {isActive && (
                                  <motion.div
                                    layoutId="sidebar-active-pill"
                                    transition={springSmooth}
                                    className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#2953E8] rounded-r-[22px] pointer-events-none"
                                  />
                                )}
                                <div
                                  className={`relative z-10 w-11 h-10 flex items-center justify-center flex-shrink-0 ${
                                    isActive ? 'text-[#2953E8]' : 'text-[#9B9B9B]'
                                  }`}
                                >
                                  {item.icon}
                                </div>
                                <div className="relative z-10 flex-1 flex items-center justify-between pr-2 min-w-0">
                                  <span className="truncate">{item.labelEn}</span>
                                  {item.badge && (
                                    <span
                                      className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ml-1.5 ${
                                        item.badgeColor || 'bg-[#F4F4F4] text-[#656565]'
                                      }`}
                                    >
                                      {item.badge}
                                    </span>
                                  )}
                                </div>
                              </Link>
                            </motion.div>
                          );
                        })}

                        {/* Connected Services Card inside More */}
                        <div className="pt-2 px-1">
                          <div className="bg-[#F8F8F8] rounded-[18px] p-3 space-y-1.5 border border-[#F0F0F0]">
                            <div className="text-[10px] font-semibold text-[#9B9B9B] uppercase tracking-wider px-1">
                              Analyzers Interface
                            </div>
                            {services.map((s) => (
                              <div
                                key={s.name}
                                className="flex items-center justify-between p-1 rounded-xl hover:bg-white text-xs transition-colors"
                              >
                                <div className="flex items-center gap-2">
                                  <span className={`w-2 h-2 rounded-full ${s.color}`} />
                                  <span className="font-medium text-[#404040] text-[11px]">{s.name}</span>
                                </div>
                                <span className="text-[10px] text-[#858585] font-medium">{s.status}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </LayoutGroup>

          {!collapsedMode && (
            <div className="pt-3 px-2 border-t border-[#F0F0F0] text-[11px] text-[#9B9B9B] leading-tight flex-shrink-0">
              <div className="font-semibold text-[#656565]">LabWise LIS × Vora DS</div>
              <div className="mt-0.5">El-Obour Hospital Laboratory</div>
            </div>
          )}
        </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar (completely hidden on phones & tablets < 1024px) */}
      {(!mounted || isDesktop) && (
        <motion.aside
          initial={false}
          animate={mounted ? { width: collapsedMode ? 88 : 275 } : undefined}
          transition={springSmooth}
          style={{ willChange: 'width' }}
          className={`hidden lg:flex lg:sticky top-0 left-0 h-screen z-40 flex-col flex-shrink-0 no-print ${
            !mounted ? (collapsedMode ? 'w-[88px]' : 'w-[275px]') : ''
          }`}
        >
          {sidebarShell}
        </motion.aside>
      )}

      {/* Mobile & Tablet Slide-Over Drawer (mounted ONLY when opened via Header toggle) */}
      <AnimatePresence>
        {mounted && !isDesktop && isMobileOpen && (
          <>
            <motion.div
              key="mobile-nav-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[55] lg:hidden"
              onClick={onMobileClose}
            />
            <motion.aside
              key="mobile-nav-drawer"
              data-testid="mobile-nav-drawer"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={springSmooth}
              className="fixed inset-y-0 left-0 w-[275px] max-w-[85vw] z-[60] flex flex-col p-3 no-print lg:hidden"
            >
              {sidebarShell}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Portal-rendered Alerts Popover */}
      {alertsPopover}
    </>
  );
}
