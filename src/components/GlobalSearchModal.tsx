'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  BarChart3,
  ClipboardList,
  CreditCard,
  FilePlus2,
  FlaskConical,
  Home,
  Loader2,
  Microscope,
  Package,
  Search,
  Settings,
  ShieldCheck,
  User,
  Users,
  X,
} from 'lucide-react';
import { easeApple } from '@/components/ui/Motion';

interface PatientResult {
  id: string;
  patientCode: string;
  name: string;
  nameAr?: string | null;
  phone?: string | null;
  department?: string | null;
  _count?: { orders: number };
}

interface OrderLookupResult {
  orderId: string;
  orderNumber: string;
  patientName: string;
  patientCode: string;
}

const QUICK_ROUTES = [
  { href: '/', label: 'الرئيسية', keywords: 'dashboard home رئيسية', Icon: Home },
  { href: '/workstation', label: 'محطة العمل', keywords: 'workstation results نتائج محطة عمل', Icon: FlaskConical },
  { href: '/patients', label: 'المرضى', keywords: 'patients مرضى استقبال', Icon: Users },
  { href: '/orders/new', label: 'طلب فحص جديد', keywords: 'new order test طلب فحص جديد تحليل', Icon: FilePlus2 },
  { href: '/worklists', label: 'أوراق العمل', keywords: 'worklists logs اوراق عمل', Icon: ClipboardList },
  { href: '/culture', label: 'المزارع والميكروبيولوجي', keywords: 'culture microbiology مزارع ميكروبيولوجي', Icon: Microscope },
  { href: '/analyzers', label: 'ربط الأجهزة', keywords: 'analyzers devices اجهزة', Icon: Activity },
  { href: '/qc', label: 'ضبط الجودة', keywords: 'qc quality جودة', Icon: ShieldCheck },
  { href: '/billing', label: 'الخزينة والحسابات', keywords: 'billing cashier خزينة حسابات فواتير', Icon: CreditCard },
  { href: '/inventory', label: 'المخزون والكواشف', keywords: 'inventory stock مخزون كواشف', Icon: Package },
  { href: '/analytics', label: 'الإحصائيات', keywords: 'analytics stats احصائيات', Icon: BarChart3 },
  { href: '/settings', label: 'الإعدادات', keywords: 'settings catalog اعدادات دليل تحاليل', Icon: Settings },
];

export default function GlobalSearchModal() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [patients, setPatients] = useState<PatientResult[]>([]);
  const [matchedOrder, setMatchedOrder] = useState<OrderLookupResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const openSearch = () => {
      setOpen(true);
      setQuery('');
      setPatients([]);
      setMatchedOrder(null);
      setTimeout(() => inputRef.current?.focus(), 30);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        !e.shiftKey &&
        (e.code === 'Slash' || e.key === '/')
      ) {
        e.preventDefault();
        if (open) {
          setOpen(false);
        } else {
          openSearch();
        }
        return;
      }
      if (e.key === 'Escape' && open) {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
      }
    };

    const handleOpenEvent = () => openSearch();

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('labwise:open-global-search', handleOpenEvent);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('labwise:open-global-search', handleOpenEvent);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (!q) {
      setPatients([]);
      setMatchedOrder(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const [patRes, lookupRes] = await Promise.all([
          fetch(`/api/patients?search=${encodeURIComponent(q)}`, { cache: 'no-store' }),
          q.length >= 2
            ? fetch(`/api/patients/lookup?query=${encodeURIComponent(q)}`, { cache: 'no-store' })
            : Promise.resolve(null),
        ]);

        if (cancelled) return;

        if (patRes.ok) {
          const data = await patRes.json();
          setPatients(Array.isArray(data) ? data.slice(0, 8) : []);
        } else {
          setPatients([]);
        }

        if (lookupRes && lookupRes.ok) {
          const lookup = await lookupRes.json();
          if (lookup?.found && lookup?.matchedOrder?.id) {
            setMatchedOrder({
              orderId: lookup.matchedOrder.id,
              orderNumber: lookup.matchedOrder.orderNumber,
              patientName: lookup.patient?.nameAr || lookup.patient?.name || '',
              patientCode: lookup.patient?.patientCode || '',
            });
          } else {
            setMatchedOrder(null);
          }
        } else {
          setMatchedOrder(null);
        }
      } catch {
        if (!cancelled) {
          setPatients([]);
          setMatchedOrder(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, open]);

  const filteredRoutes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return QUICK_ROUTES.slice(0, 6);
    return QUICK_ROUTES.filter(
      (r) => r.label.toLowerCase().includes(q) || r.keywords.toLowerCase().includes(q)
    );
  }, [query]);

  const navigateTo = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const handleEnterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (matchedOrder) {
      navigateTo(`/workstation?orderId=${encodeURIComponent(matchedOrder.orderId)}`);
    } else if (patients.length > 0) {
      navigateTo(`/patients/${encodeURIComponent(patients[0].id)}`);
    } else if (filteredRoutes.length > 0) {
      navigateTo(filteredRoutes[0].href);
    }
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center pt-[10vh] px-3 sm:px-4"
          dir="rtl"
          role="dialog"
          aria-modal="true"
          aria-label="البحث السريع في النظام"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
            onClick={() => setOpen(false)}
          />

          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: easeApple }}
            className="relative z-10 w-full max-w-xl bg-white rounded-3xl border border-[#EAEAEA] shadow-2xl overflow-hidden"
          >
            {/* Search Input Header */}
            <form onSubmit={handleEnterSubmit} className="flex items-center gap-2.5 px-4 py-3 border-b border-[#F0F0F0]">
              {loading ? (
                <Loader2 className="w-5 h-5 text-[#2953E8] animate-spin shrink-0" />
              ) : (
                <Search className="w-5 h-5 text-[#5A5A5A] shrink-0" strokeWidth={2} />
              )}
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث باسم المريض، الكود، الهاتف، الرقم القومي أو الباركود..."
                className="flex-1 min-w-0 h-10 text-base sm:text-sm text-[#0F0F0F] placeholder-[#9B9B9B] bg-transparent focus:outline-none"
              />
              <button
                type="button"
                aria-label="Close"
                onClick={() => setOpen(false)}
                className="modal-close-btn w-8 h-8 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] text-[#555] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </form>

            {/* Results Body */}
            <div className="max-h-[60vh] overflow-y-auto p-3 space-y-3">
              {/* Exact Barcode / Order Match */}
              {matchedOrder && (
                <div>
                  <div className="text-[11px] font-bold text-[#858585] px-2 mb-1">الطلب المطابق</div>
                  <button
                    type="button"
                    onClick={() => navigateTo(`/workstation?orderId=${encodeURIComponent(matchedOrder.orderId)}`)}
                    className="w-full text-right flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl bg-[#EEF2FF] hover:bg-[#E0E7FF] transition cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FlaskConical className="w-4 h-4 text-[#2953E8] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#0F0F0F] truncate">
                          {matchedOrder.patientName || matchedOrder.orderNumber}
                        </div>
                        <div className="text-[11px] text-[#2953E8] font-mono">
                          {matchedOrder.orderNumber} • {matchedOrder.patientCode}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-[#2953E8] shrink-0">فتح النتائج ←</span>
                  </button>
                </div>
              )}

              {/* Patients Results */}
              {query.trim().length > 0 && (
                <div>
                  <div className="text-[11px] font-bold text-[#858585] px-2 mb-1">المرضى</div>
                  {patients.length === 0 ? (
                    !loading && (
                      <div className="text-xs text-[#9B9B9B] px-3 py-2">
                        لا يوجد مرضى مطابقون للبحث «{query.trim()}»
                      </div>
                    )
                  ) : (
                    <div className="space-y-1">
                      {patients.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => navigateTo(`/patients/${encodeURIComponent(p.id)}`)}
                          className="w-full text-right flex items-center justify-between gap-3 px-3 py-2 rounded-2xl hover:bg-[#F6F8FF] transition cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-[#EEF2FF] text-[#2953E8] flex items-center justify-center shrink-0">
                              <User className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-[#0F0F0F] truncate">
                                {p.nameAr || p.name}
                              </div>
                              <div className="text-[11px] text-[#858585] truncate flex items-center gap-1.5">
                                <span className="font-mono">{p.patientCode}</span>
                                {p.phone && <span className="font-mono">• {p.phone}</span>}
                                {p.department && <span>• {p.department}</span>}
                              </div>
                            </div>
                          </div>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F4F4F4] text-[#656565] shrink-0">
                            {p._count?.orders ?? 0} طلب
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Quick Navigation Shortcuts */}
              {filteredRoutes.length > 0 && (
                <div>
                  <div className="text-[11px] font-bold text-[#858585] px-2 mb-1">
                    {query.trim() ? 'أقسام مطابقة' : 'انتقال سريع للأقسام'}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                    {filteredRoutes.map(({ href, label, Icon }) => (
                      <button
                        key={href}
                        type="button"
                        onClick={() => navigateTo(href)}
                        className="w-full text-right flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#F4F6FC] text-sm font-medium text-[#333] hover:text-[#2953E8] transition cursor-pointer"
                      >
                        <Icon className="w-4 h-4 text-[#2953E8] shrink-0" strokeWidth={2} />
                        <span className="truncate">{label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer Hints */}
            <div className="px-4 py-2 bg-[#FAFAFA] border-t border-[#F0F0F0] flex items-center justify-between text-[11px] text-[#858585]">
              <span>اضغط <kbd className="px-1.5 py-0.5 bg-white border border-[#E0E0E0] rounded font-mono text-[10px]">Enter</kbd> لفتح أول نتيجة</span>
              <span className="flex items-center gap-2" dir="ltr">
                <kbd className="px-1.5 py-0.5 bg-white border border-[#E0E0E0] rounded font-mono text-[10px]">Ctrl+/</kbd>
                <span>•</span>
                <kbd className="px-1.5 py-0.5 bg-white border border-[#E0E0E0] rounded font-mono text-[10px]">Esc</kbd>
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
