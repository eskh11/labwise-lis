'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileText,
  FlaskConical,
  Globe,
  Lock,
  Pencil,
  Printer,
  Search,
  Siren,
  Tag,
  Trash2,
  Zap,
} from 'lucide-react';
import { springSmooth, springBouncy } from '@/components/ui/Motion';
import { RowsListSkeleton } from '@/components/ui/Skeleton';
import MobileCameraTrigger from '@/components/MobileCameraTrigger';
import type { ScanLookupResponse } from '@/components/MobileCameraScannerModal';
import ReportPrintStatusButton from '@/components/ReportPrintStatusButton';
import AddOrderTestsModal from '@/components/AddOrderTestsModal';
import {
  hasEnteredResultValue,
  summarizeOrderPrintState,
} from '@/lib/reportHelpers';
import { useAuth } from '@/context/AuthContext';

interface Order {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: string;
  priority: string;
  reportPrintedAt?: string | null;
  reportPrintedBy?: string | null;
  reportPrintCount?: number;
  patient: {
    id: string;
    patientCode: string;
    name: string;
    nameAr?: string | null;
    gender: string;
    ageYears?: number | null;
    department?: string | null;
    insuranceNumber?: string | null;
  };
  orderTests: Array<{
    id: string;
    categoryId: string;
    testDefinitionId?: string | null;
    testDefinition?: {
      id: string;
      code?: string;
      name: string;
      nameAr?: string | null;
    } | null;
    category: {
      id: string;
      code?: string;
      name: string;
      nameAr?: string | null;
      tests?: Array<{ id: string; name: string }>;
      _count?: { tests: number };
    };
  }>;
  testResults: Array<{
    id: string;
    flag?: string;
    resultValue?: string;
    printedAt?: string | null;
    printedValue?: string | null;
  }>;
}

// Helper: Extract Daily Sequence Number from Order Number (e.g. OBR-261118-001 -> #1, or OBR-00001 -> #1)
function getDailyDisplayNumber(orderNumber: string): string {
  if (!orderNumber) return '#1';
  const parts = orderNumber.split('-');
  const lastPart = parts[parts.length - 1];
  const num = parseInt(lastPart, 10);
  return isNaN(num) ? `#${orderNumber}` : `#${num}`;
}

// Helper: Formats Order Test Badges respecting language settings (Arabic vs English)
function getOrderTestBadges(orderTests: any[], showArabic: boolean = true): string[] {
  const badges: string[] = [];
  const coagTests = orderTests.filter((ot) => ot.category?.code === 'COAG');
  if (coagTests.length > 0) {
    const hasPt = coagTests.some((ot) =>
      ['PT_PATIENT', 'PT_CONTROL', 'INR', 'PT_CONC'].includes(ot.testDefinition?.code)
    );
    const hasPtt = coagTests.some((ot) => ot.testDefinition?.code === 'PTT');
    if (hasPt) badges.push(showArabic ? 'سيولة PT & INR' : 'PT & INR');
    if (hasPtt) badges.push(showArabic ? 'تجلط aPTT' : 'aPTT');
  }

  orderTests.forEach((ot) => {
    if (ot.category?.code === 'COAG') return;

    if (!ot.testDefinitionId) {
      // Whole category profile (e.g. CBC or Urine)
      const label = showArabic
        ? (ot.category?.nameAr || ot.category?.name || 'فحص')
        : (ot.category?.name || ot.category?.nameAr || 'Test');
      if (!badges.includes(label)) badges.push(label);
    } else {
      // Discrete test definition (e.g. ALT, Creatinine, Urea)
      const label = showArabic
        ? (ot.testDefinition?.nameAr || ot.testDefinition?.name || ot.category?.nameAr || ot.category?.name || 'فحص')
        : (ot.testDefinition?.name || ot.testDefinition?.nameAr || ot.category?.name || 'Test');
      if (!badges.includes(label)) badges.push(label);
    }
  });

  return badges;
}

export default function WorkstationQueuePage() {
  const router = useRouter();
  const { hasRole } = useAuth();
  const isAdmin = hasRole(['admin']);

  // Format today's date in local YYYY-MM-DD
  const getTodayString = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [selectedDate, setSelectedDate] = useState<string>(getTodayString());
  const [showAllDates, setShowAllDates] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchFilter, setSearchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Sorting State: Newest First vs Oldest First
  const [sortDirection, setSortDirection] = useState<'newest' | 'oldest'>('newest');

  // Language settings: Show Arabic vs Pure English
  const [showArabicNames, setShowArabicNames] = useState(true);

  // Batch Selection State
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);

  // Secret Developer Safe Delete Modal State
  const [showDeveloperDeleteModal, setShowDeveloperDeleteModal] = useState(false);
  const [developerPin, setDeveloperPin] = useState('');
  const [deletingOrders, setDeletingOrders] = useState(false);

  // Edit Tests (Add / Remove Tests) to Existing Order Modal State
  const [orderToEdit, setOrderToEdit] = useState<Order | null>(null);

  const loadOrders = async (date: string, all: boolean) => {
    setLoading(true);
    try {
      const url = all ? '/api/orders?all=true' : `/api/orders?date=${date}`;
      const res = await fetch(url);
      const data = await res.json();
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load orders:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadSettings = async () => {
    try {
      const settingsRes = await fetch('/api/settings');
      const settings = await settingsRes.json();

      if (Array.isArray(settings)) {
        const sMap: Record<string, string> = {};
        settings.forEach((s: any) => (sMap[s.key] = s.value));
        setShowArabicNames(sMap['show_arabic_test_names'] !== 'false');
      }
    } catch (err) {
      console.error('Failed to load settings:', err);
    }
  };

  useEffect(() => {
    loadOrders(selectedDate, showAllDates);
    loadSettings();
  }, [selectedDate, showAllDates]);

  // Global Keyboard Shortcuts (Escape to dismiss, Ctrl+Alt+Del for Developer Delete)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Escape key: Close any active modal or deselect
      if (e.key === 'Escape') {
        if (showDeveloperDeleteModal) {
          setShowDeveloperDeleteModal(false);
          setDeveloperPin('');
        } else if (orderToEdit) {
          setOrderToEdit(null);
        } else if (selectedOrderIds.length > 0) {
          setSelectedOrderIds([]);
        }
        return;
      }

      // 2. Secret Developer Shortcut: Ctrl + Alt + Delete (or Ctrl + Alt + Backspace or Ctrl + Shift + Delete)
      const isDeleteKey = e.key === 'Delete' || e.key === 'Backspace' || e.code === 'Delete';
      const isDeveloperCombo =
        (e.ctrlKey && e.altKey && isDeleteKey) ||
        (e.ctrlKey && e.shiftKey && isDeleteKey);

      if (isDeveloperCombo) {
        if (isAdmin && selectedOrderIds.length > 0) {
          e.preventDefault();
          setShowDeveloperDeleteModal(true);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAdmin, showDeveloperDeleteModal, orderToEdit, selectedOrderIds]);

  // Navigate date
  const changeDateByDays = (days: number) => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + days);
    const year = current.getFullYear();
    const month = String(current.getMonth() + 1).padStart(2, '0');
    const day = String(current.getDate()).padStart(2, '0');
    setShowAllDates(false);
    setSelectedDate(`${year}-${month}-${day}`);
    setSelectedOrderIds([]);
  };

  const setToday = () => {
    setShowAllDates(false);
    setSelectedDate(getTodayString());
    setSelectedOrderIds([]);
  };

  // Admin Permanent Delete: Delete selected orders permanently
  const handleDeveloperDelete = async () => {
    if (selectedOrderIds.length === 0 || !isAdmin) return;
    setDeletingOrders(true);
    const failedIds: string[] = [];
    let lastError = '';
    try {
      for (const id of selectedOrderIds) {
        const res = await fetch(`/api/orders/${id}`, { method: 'DELETE' });
        if (!res.ok) {
          failedIds.push(id);
          const payload = await res.json().catch(() => ({}));
          lastError = payload?.error || `HTTP ${res.status}`;
        }
      }
      setSelectedOrderIds(failedIds);
      if (failedIds.length === 0) {
        setShowDeveloperDeleteModal(false);
        setDeveloperPin('');
      } else {
        alert(`تعذر حذف ${failedIds.length} حالة: ${lastError}`);
      }
      loadOrders(selectedDate, showAllDates);
    } catch (err) {
      console.error(err);
      alert('حدث خطأ أثناء حذف الحالات المحددة');
    } finally {
      setDeletingOrders(false);
    }
  };

  // Filter orders by search text & status
  const filteredOrders = useMemo(() => {
    return orders.filter((ord) => {
      if (statusFilter !== 'all') {
        if (statusFilter === 'pending' && (ord.status === 'completed' || ord.status === 'verified')) {
          return false;
        }
        if (statusFilter === 'completed' && ord.status !== 'completed' && ord.status !== 'verified') {
          return false;
        }
      }

      if (!searchFilter.trim()) return true;
      const q = searchFilter.trim().toLowerCase();
      const baseOrderQuery =
        q.includes('-') && /^[a-z0-9]+$/i.test(q.slice(q.lastIndexOf('-') + 1))
          ? q.slice(0, q.lastIndexOf('-'))
          : q;
      const dailyNum = getDailyDisplayNumber(ord.orderNumber).toLowerCase();
      return (
        dailyNum.includes(q) ||
        ord.orderNumber.toLowerCase().includes(q) ||
        ord.orderNumber.toLowerCase().includes(baseOrderQuery) ||
        ord.patient.name.toLowerCase().includes(q) ||
        (ord.patient.nameAr && ord.patient.nameAr.includes(q)) ||
        ord.patient.patientCode.toLowerCase().includes(q) ||
        (ord.patient.department && ord.patient.department.toLowerCase().includes(q)) ||
        (ord.patient.insuranceNumber && ord.patient.insuranceNumber.toLowerCase().includes(q))
      );
    });
  }, [orders, statusFilter, searchFilter]);

  // Sort filtered orders: Newest First vs Oldest First
  const sortedOrders = useMemo(() => {
    return [...filteredOrders].sort((a, b) => {
      const timeA = new Date(a.createdAt).getTime();
      const timeB = new Date(b.createdAt).getTime();
      return sortDirection === 'newest' ? timeB - timeA : timeA - timeB;
    });
  }, [filteredOrders, sortDirection]);

  // Selection handlers
  const allVisibleSelected =
    sortedOrders.length > 0 && sortedOrders.every((o) => selectedOrderIds.includes(o.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedOrderIds([]);
    } else {
      setSelectedOrderIds(sortedOrders.map((o) => o.id));
    }
  };

  const toggleSelectOrder = (id: string) => {
    setSelectedOrderIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const formattedDisplayDate = () => {
    if (showAllDates) return 'جميع التواريخ (All Dates)';
    try {
      const [y, m, d] = selectedDate.split('-').map(Number);
      const dateObj = new Date(y, m - 1, d);
      return dateObj.toLocaleDateString('ar-EG', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return selectedDate;
    }
  };

  const handleOrderPrintStatusUpdated = (updatedOrder: any) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === updatedOrder.id
          ? {
              ...o,
              reportPrintedAt: updatedOrder.reportPrintedAt,
              reportPrintedBy: updatedOrder.reportPrintedBy,
              reportPrintCount: updatedOrder.reportPrintCount,
              testResults: o.testResults.map((tr) => {
                const match = (updatedOrder.testResults || []).find(
                  (u: any) => u.id === tr.id
                );
                return match
                  ? {
                      ...tr,
                      printedAt: match.printedAt,
                      printedValue: match.printedValue,
                    }
                  : tr;
              }),
            }
          : o
      )
    );
  };

  return (
    <div className="space-y-5 sm:space-y-6 max-w-7xl mx-auto pb-24">
      {/* ── Page Header / Banner ── */}
      <div className="relative overflow-hidden glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-7 border border-slate-200/80 shadow-light-glass flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        {/* Ambient Glow */}
        <div className="absolute -top-20 -left-20 w-60 h-60 bg-blue-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Laboratory Workstation Queue
            </h1>
            <span className="bg-blue-50 text-blue-700 border border-blue-200 text-xs px-2.5 py-0.5 rounded-full font-bold whitespace-nowrap shrink-0">
              معمل مستشفى العبور
            </span>
          </div>
          <p className="text-xs text-slate-600 font-medium">
            قائمة فحوصات المرضى وإدخال النتائج المخبرية — مرقمة يومياً وتبدأ من رقم 1 كل صباح مع التنبيه الفوري للنتائج الحرجة
          </p>
        </div>

        <motion.div
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.95 }}
          transition={springBouncy}
          className="relative z-10 flex items-center gap-2 w-full md:w-auto shrink-0"
        >
          <Link
            href="/orders/new"
            className="w-full md:w-auto min-h-[44px] sm:min-h-[40px] px-5 py-2.5 brand-blue-pill text-white font-bold rounded-pill text-sm shadow-brand-blue hover:brightness-105 transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <span className="text-lg leading-none font-bold">+</span>
            <span>طلب فحص جديد (New Order)</span>
          </Link>
        </motion.div>
      </div>

      {/* ── Date Filter & Control Bar ── */}
      <div className="glass-panel p-3.5 sm:p-4 rounded-2xl text-slate-900 shadow-light-glass border border-slate-200/80 flex flex-col xl:flex-row justify-between items-stretch xl:items-center gap-3 sm:gap-4">
        {/* Date Picker & Quick Navigation */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            dir="rtl"
            className="text-xs font-bold text-blue-700 flex items-center gap-1.5 ml-1 whitespace-nowrap shrink-0"
          >
            <Calendar className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span>تاريخ الفحوصات:</span>
          </span>

          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.95 }}
            transition={springBouncy}
            onClick={() => changeDateByDays(-1)}
            className="min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 shadow-2xs rounded-pill text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1"
            title="اليوم السابق"
          >
            <ChevronLeft className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
            <span>السابق</span>
          </motion.button>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) {
                setShowAllDates(false);
                setSelectedDate(e.target.value);
                setSelectedOrderIds([]);
              }
            }}
            className="min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 bg-white text-slate-800 border border-slate-200/90 shadow-2xs rounded-pill text-sm sm:text-xs font-mono font-bold focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 shrink-0"
          />

          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.95 }}
            transition={springBouncy}
            onClick={() => changeDateByDays(1)}
            className="min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 shadow-2xs rounded-pill text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1"
            title="اليوم التالي"
          >
            <span>التالي</span>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.95 }}
            transition={springBouncy}
            onClick={setToday}
            className={`min-h-[40px] sm:min-h-[36px] px-4 py-1.5 rounded-pill text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              selectedDate === getTodayString() && !showAllDates
                ? 'brand-blue-pill text-white shadow-brand-blue'
                : 'bg-white hover:bg-slate-50 text-blue-700 border border-slate-200/90 shadow-2xs'
            }`}
          >
            <Zap className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span>اليوم</span>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.95 }}
            transition={springBouncy}
            onClick={() => {
              setShowAllDates(!showAllDates);
              setSelectedOrderIds([]);
            }}
            className={`min-h-[40px] sm:min-h-[36px] px-4 py-1.5 rounded-pill text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              showAllDates
                ? 'brand-blue-pill text-white shadow-brand-blue'
                : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 shadow-2xs'
            }`}
          >
            <Globe className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span>جميع الأيام</span>
          </motion.button>
        </div>

        {/* Selected Date Badge & Case Count (RTL-isolated to avoid overlapping labels) */}
        <div
          dir="rtl"
          className="grid grid-cols-2 sm:inline-flex items-stretch bg-slate-50/90 rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden shrink-0"
        >
          <div className="px-4 py-2 text-right min-w-0">
            <span className="text-slate-400 block text-[10px] leading-tight whitespace-nowrap">
              اليوم المعروض
            </span>
            <span className="font-bold text-xs sm:text-sm text-blue-600 block mt-0.5 whitespace-nowrap">
              {formattedDisplayDate()}
            </span>
          </div>
          <div className="border-r border-slate-200/90 px-4 py-2 text-right bg-white/70 shrink-0">
            <span className="text-slate-400 block text-[10px] leading-tight whitespace-nowrap">
              عدد الحالات
            </span>
            <span className="font-bold font-mono text-slate-900 text-xs sm:text-sm block mt-0.5 whitespace-nowrap">
              {sortedOrders.length} مريض
            </span>
          </div>
        </div>
      </div>

      {/* ── Filter, Sort, and Search Bar ── */}
      <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col xl:flex-row items-stretch xl:items-center gap-3">
        {/* Search Field + Mobile/Tablet Camera Scan Trigger */}
        <div className="flex-1 flex flex-wrap sm:flex-nowrap items-center gap-2 min-w-0">
          <div className="flex-1 min-w-[200px] relative">
            <input
              type="text"
              placeholder="بحث برقم الطلب اليومي (#1)، كود الطلب (OBR-...)، اسم المريض، كود المريض، أو القسم..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="w-full min-h-[44px] sm:min-h-[40px] pl-4 pr-10 py-2.5 text-base sm:text-sm bg-white text-slate-900 placeholder-slate-400 border border-slate-200 rounded-pill focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all shadow-xs"
            />
            <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" strokeWidth={2} />
          </div>
          <MobileCameraTrigger
            label="مسح أنبوبة"
            title="مسح باركود الأنبوبة أو QR"
            subtitle="وجّه الكاميرا نحو ملصق الأنبوبة لفتح نتائج الفحص مباشرة"
            onDetected={(decodedText: string, resolved: ScanLookupResponse | null) => {
              if (resolved?.found && resolved.matchedOrder?.id) {
                router.push(`/workstation/${resolved.matchedOrder.id}`);
                return;
              }
              if (resolved?.found && resolved.patient?.patientCode) {
                setSearchFilter(resolved.patient.patientCode);
                return;
              }
              setSearchFilter(decodedText);
            }}
          />
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          {/* Chronological Sort Toggle: Newest First vs Oldest First */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.94 }}
            transition={springBouncy}
            onClick={() => setSortDirection((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
            className={`min-h-[42px] sm:min-h-[38px] px-3.5 py-2 text-xs font-bold rounded-pill border transition-colors flex items-center justify-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap ${
              sortDirection === 'newest'
                ? 'bg-accent-blue/15 text-accent-blue border-accent-blue/30 hover:bg-accent-blue/25'
                : 'bg-accent-amber/15 text-accent-amber border-accent-amber/30 hover:bg-accent-amber/25'
            }`}
            title="انقر للتبديل بين ترتيب الأحدث أولاً أو الأقدم أولاً"
          >
            {sortDirection === 'newest' ? (
              <ArrowDown className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
            ) : (
              <ArrowUp className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
            )}
            <span>{sortDirection === 'newest' ? 'الأحدث أولاً' : 'الأقدم أولاً'}</span>
          </motion.button>

          {/* Status Tab Filter (Sliding Blue Pill via Framer Motion layoutId) */}
          <LayoutGroup id="workstation-tabs">
            <div
              dir="rtl"
              className="flex flex-wrap sm:flex-nowrap gap-1 bg-slate-100 p-1 rounded-2xl sm:rounded-pill border border-slate-200 max-w-full shrink-0"
            >
              {[
                { key: 'all', label: `الكل (${orders.length})`, sub: '' },
                { key: 'pending', label: 'قيد الفحص', sub: '(Pending)' },
                { key: 'completed', label: 'مكتمل', sub: '(Completed)' },
              ].map((tab) => {
                const active = statusFilter === tab.key;
                return (
                  <motion.button
                    key={tab.key}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    transition={springBouncy}
                    onClick={() => setStatusFilter(tab.key)}
                    className={`relative min-h-[36px] sm:min-h-[32px] px-3 sm:px-3.5 py-1.5 text-xs font-bold rounded-pill transition-colors cursor-pointer whitespace-nowrap shrink-0 flex-1 sm:flex-initial inline-flex items-center justify-center gap-1 ${
                      active ? 'text-white keep-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="workstation-status-pill"
                        transition={springSmooth}
                        className="absolute inset-0 brand-blue-pill rounded-pill pointer-events-none"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                    {tab.sub && (
                      <span className="relative z-10 hidden sm:inline opacity-80 font-normal">
                        {tab.sub}
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </LayoutGroup>
        </div>
      </div>

      {/* ── Orders Table (Desktop) & Dedicated Cards (Mobile Phone) ── */}
      <div className="glass-panel rounded-3xl border border-slate-200/80 shadow-light-glass overflow-hidden">
        {loading ? (
          <RowsListSkeleton rows={6} />
        ) : sortedOrders.length === 0 ? (
          <div className="text-center py-16 text-slate-400 space-y-2">
            <div className="inline-flex w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 items-center justify-center mb-1">
              <ClipboardList className="w-6 h-6" strokeWidth={1.8} />
            </div>
            <p className="text-base font-bold text-slate-900">
              لا توجد طلبات تحاليل مسجلة في هذا اليوم ({selectedDate})
            </p>
            <p className="text-xs text-slate-500">
              يمكنك اختيار يوم آخر من شريط التاريخ بالأعلى أو الضغط على &quot;+ طلب فحص جديد&quot;
            </p>
          </div>
        ) : (
          <>
            {/* Mobile & Tablet Touch Cards (< xl) */}
            <div className="xl:hidden p-3 sm:p-4 grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-50/40">
              {sortedOrders.map((ord) => {
                const hasSpecificTests = ord.orderTests.some((ot) => ot.testDefinitionId);
                const totalExpectedTests = hasSpecificTests
                  ? ord.orderTests.length
                  : ord.orderTests.reduce(
                      (sum, ot) => sum + (ot.category?._count?.tests ?? ot.category?.tests?.length ?? 0),
                      0
                    );
                const filledResults = ord.testResults.filter((r) =>
                  r.resultValue !== undefined
                    ? hasEnteredResultValue(r.resultValue)
                    : true
                ).length;
                const percent =
                  totalExpectedTests > 0
                    ? Math.min(100, Math.round((filledResults / totalExpectedTests) * 100))
                    : 0;
                const hasCritical = ord.testResults.some((r) =>
                  r.flag?.toLowerCase().includes('critical')
                );
                const isSelected = selectedOrderIds.includes(ord.id);
                const isCompleted = ord.status === 'completed' || ord.status === 'verified';
                const printState = summarizeOrderPrintState(ord);

                return (
                  <div
                    key={ord.id}
                    className={`rounded-2xl p-4 bg-white border flex flex-col justify-between gap-3 shadow-2xs transition-colors ${
                      isSelected
                        ? 'border-blue-500 ring-2 ring-blue-500/20'
                        : hasCritical
                        ? 'border-rose-300 bg-rose-50/40'
                        : 'border-slate-200/90'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectOrder(ord.id)}
                            className="rounded text-accent-blue h-5 w-5 cursor-pointer shrink-0"
                          />
                          <span className="text-sm px-2.5 py-0.5 rounded-xl brand-blue-pill text-white font-black font-mono shrink-0 whitespace-nowrap">
                            {getDailyDisplayNumber(ord.orderNumber)}
                          </span>
                          <span className="text-xs font-mono font-bold text-blue-700 truncate">
                            {ord.orderNumber}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {hasCritical && (
                            <span
                              className="inline-flex items-center justify-center bg-rose-600 text-white keep-white p-1 rounded-full animate-pulse whitespace-nowrap"
                              title="حالة حرجة"
                            >
                              <Siren className="w-3 h-3" strokeWidth={2.5} />
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border whitespace-nowrap ${
                              isCompleted
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {(ord.status === 'completed' || ord.status === 'verified') && (
                              <Check className="w-3 h-3 shrink-0" strokeWidth={2.5} />
                            )}
                            <span>
                              {ord.status === 'completed'
                                ? 'مكتمل'
                                : ord.status === 'verified'
                                ? 'معتمد'
                                : 'قيد الفحص'}
                            </span>
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1 min-w-0">
                        <Link
                          href={`/patients/${ord.patient.id}`}
                          className="text-base font-extrabold text-slate-900 block leading-tight truncate"
                        >
                          {ord.patient.nameAr || ord.patient.name}
                        </Link>
                        <div className="text-xs text-slate-500 flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full whitespace-nowrap">
                            {ord.patient.patientCode}
                          </span>
                          <span className="whitespace-nowrap">• {ord.patient.gender === 'male' ? 'ذكر' : 'أنثى'}</span>
                          <span className="whitespace-nowrap">• {ord.patient.ageYears ? `${ord.patient.ageYears} سنة` : '—'}</span>
                          {ord.patient.department && (
                            <span className="text-blue-700 font-semibold whitespace-nowrap">• {ord.patient.department}</span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {getOrderTestBadges(ord.orderTests, showArabicNames).map((badge, idx) => (
                          <span
                            key={idx}
                            title={badge}
                            className="inline-flex items-center text-[11px] bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full font-medium border border-slate-200 whitespace-nowrap max-w-full truncate"
                          >
                            {badge}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <ReportPrintStatusButton
                          orderId={ord.id}
                          compact={true}
                          isPrinted={printState.isPrinted}
                          reportPrintedAt={printState.reportPrintedAt}
                          reportPrintCount={printState.reportPrintCount}
                          unprintedCount={printState.unprintedCount}
                          totalEnteredCount={printState.totalEnteredCount}
                          onStatusChanged={handleOrderPrintStatusUpdated}
                        />
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono">
                          <span>
                            {filledResults} / {totalExpectedTests}
                          </span>
                          <span className="font-bold text-slate-900">{percent}%</span>
                        </div>
                      </div>
                      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${percent}%` }}
                          className={`h-full transition-all ${
                            percent === 100 ? 'bg-emerald-500' : 'brand-blue-pill'
                          }`}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <Link
                          href={`/workstation/${ord.id}`}
                          className="min-h-[44px] brand-blue-pill text-white keep-white font-bold text-xs rounded-pill shadow-brand-blue flex items-center justify-center gap-1.5 whitespace-nowrap"
                        >
                          <FlaskConical className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                          <span>النتائج →</span>
                        </Link>
                        <Link
                          href={`/reports/${ord.id}`}
                          className="min-h-[44px] bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold text-xs rounded-pill flex items-center justify-center gap-1.5 whitespace-nowrap shadow-2xs"
                        >
                          <FileText className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                          <span>التقرير</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => setOrderToEdit(ord)}
                          className="min-h-[44px] bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-xs rounded-pill flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <Pencil className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                          <span>تعديل التحاليل</span>
                        </button>
                        <Link
                          href={`/barcode/${ord.id}`}
                          className="min-h-[44px] bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-bold text-xs rounded-pill flex items-center justify-center gap-1.5 whitespace-nowrap"
                        >
                          <Tag className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                          <span>الباركود</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table (xl+) */}
            <div className="hidden xl:block overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/90 text-slate-500 text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-2 2xl:px-3 w-8 text-center">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAll}
                      className="rounded text-accent-blue focus:ring-accent-blue h-4 w-4 cursor-pointer"
                      title="تحديد كافة الحالات المعروضة"
                    />
                  </th>
                  <th className="py-3 px-2 2xl:px-3.5 w-24 2xl:w-32">رقم الحالة اليومي (Order #)</th>
                  <th className="py-3 px-2 2xl:px-3.5 min-w-[145px] 2xl:min-w-[210px]">بيانات المريض والقسم والتأمين</th>
                  <th className="py-3 px-2 2xl:px-3.5 min-w-[155px] 2xl:min-w-[220px]">التحاليل المطلوبة (Profiles)</th>
                  <th className="py-3 px-2 2xl:px-3.5 w-28 2xl:w-36">الإنجاز وحالة التقرير</th>
                  <th className="py-3 px-2 2xl:px-3.5 text-right whitespace-nowrap">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle/40">
                {sortedOrders.map((ord) => {
                  const hasSpecificTests = ord.orderTests.some((ot) => ot.testDefinitionId);
                  const totalExpectedTests = hasSpecificTests
                    ? ord.orderTests.length
                    : ord.orderTests.reduce(
                        (sum, ot) => sum + (ot.category?._count?.tests ?? ot.category?.tests?.length ?? 0),
                        0
                      );
                  const filledResults = ord.testResults.filter((r) =>
                    r.resultValue !== undefined
                      ? hasEnteredResultValue(r.resultValue)
                      : true
                  ).length;
                  const percent = totalExpectedTests > 0 ? Math.min(100, Math.round((filledResults / totalExpectedTests) * 100)) : 0;
                  const hasCritical = ord.testResults.some((r) => r.flag?.toLowerCase().includes('critical'));
                  const isSelected = selectedOrderIds.includes(ord.id);
                  const isCompleted = ord.status === 'completed' || ord.status === 'verified';
                  const printState = summarizeOrderPrintState(ord);

                  return (
                    <tr
                      key={ord.id}
                      className={`transition-colors group ${
                        isSelected
                          ? 'bg-accent-blue/10 border-r-4 border-r-accent-blue'
                          : hasCritical
                          ? 'bg-accent-rose/10 hover:bg-accent-rose/15'
                          : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="py-3.5 px-2 2xl:px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectOrder(ord.id)}
                          className="rounded text-accent-blue focus:ring-accent-blue h-4 w-4 cursor-pointer"
                        />
                      </td>

                      {/* Daily Order Number & Time (Resets to 1 Daily) */}
                      <td className="py-3.5 px-2.5 2xl:px-4 font-mono font-bold whitespace-nowrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm 2xl:text-base px-2 2xl:px-2.5 py-0.5 rounded-xl brand-blue-pill text-white font-black shadow-brand-blue font-mono">
                            {getDailyDisplayNumber(ord.orderNumber)}
                          </span>
                          {hasCritical && (
                            <span
                              className="inline-flex items-center gap-1 text-[10px] bg-accent-rose text-white font-black px-2 py-0.5 rounded-full animate-alert-pulse shadow-xs"
                              title="يحتوي هذا الطلب على نتائج حرجة تستوجب الإبلاغ الفوري"
                            >
                              <Siren className="w-3 h-3 shrink-0" strokeWidth={2.3} />
                              <span>CRITICAL</span>
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-blue-600 font-bold mt-1 font-mono">
                          {ord.orderNumber}
                        </div>
                        <div className="text-[10px] text-slate-500 font-normal">
                          {new Date(ord.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>

                      {/* Patient Name, Demographics, Ward, and Insurance */}
                      <td className="py-3.5 px-2.5 2xl:px-4 space-y-1">
                        <div>
                          <Link
                            href={`/patients/${ord.patient.id}`}
                            className="text-sm 2xl:text-base font-bold text-slate-900 hover:text-blue-600 transition block leading-tight"
                          >
                            {ord.patient.nameAr || ord.patient.name}
                          </Link>
                          {ord.patient.nameAr && ord.patient.name && (
                            <div className="text-xs text-slate-500 font-mono mt-0.5">{ord.patient.name}</div>
                          )}
                        </div>

                        {/* Demographics row */}
                        <div className="text-xs text-slate-500 flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                            {ord.patient.patientCode}
                          </span>
                          <span>•</span>
                          <span className="text-slate-700">{ord.patient.gender === 'male' ? 'ذكر' : 'أنثى'}</span>
                          <span>•</span>
                          <span>{ord.patient.ageYears ? `${ord.patient.ageYears} سنة` : 'السن غير محدد'}</span>
                        </div>

                        {/* Merged Department & Insurance Badges */}
                        <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                          {ord.patient.department ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-bold text-[11px] 2xl:text-xs">
                              <Building2 className="w-3 h-3 shrink-0" strokeWidth={2} />
                              <span>{ord.patient.department}</span>
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400">قسم عام</span>
                          )}

                          {ord.patient.insuranceNumber ? (
                            <span className="inline-block px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-mono font-bold text-[11px] 2xl:text-xs">
                              تأمين: {ord.patient.insuranceNumber}
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400">بدون تأمين</span>
                          )}
                        </div>
                      </td>

                      {/* Tests List */}
                      <td className="py-3.5 px-2 2xl:px-3.5">
                        <div className="flex flex-wrap gap-1.5 max-w-[230px] 2xl:max-w-md">
                          {getOrderTestBadges(ord.orderTests, showArabicNames).map((badge, idx) => (
                            <span
                              key={idx}
                              title={badge}
                              className="inline-flex items-center text-[11px] 2xl:text-xs bg-slate-100 text-slate-700 px-2 2xl:px-2.5 py-0.5 rounded-full font-medium border border-slate-200 whitespace-nowrap max-w-[220px] 2xl:max-w-[250px] truncate"
                            >
                              {badge}
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* Merged: Status, Progress Bar, and Priority */}
                      <td className="py-3.5 px-2.5 2xl:px-4 space-y-1.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] 2xl:text-xs font-bold px-2 2xl:px-2.5 py-0.5 rounded-full border ${
                              isCompleted
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {(ord.status === 'completed' || ord.status === 'verified') && (
                              <Check className="w-3 h-3 shrink-0" strokeWidth={2.5} />
                            )}
                            <span>
                              {ord.status === 'completed'
                                ? 'مكتمل'
                                : ord.status === 'verified'
                                ? 'معتمد'
                                : 'قيد الفحص'}
                            </span>
                          </span>

                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 2xl:px-2 py-0.5 rounded-full uppercase ${
                              ord.priority === 'stat'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200 animate-alert-pulse'
                                : ord.priority === 'urgent'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {ord.priority === 'stat' && <Siren className="w-3 h-3 shrink-0" strokeWidth={2.2} />}
                            <span>
                              {ord.priority === 'stat' ? 'STAT' : ord.priority === 'urgent' ? 'عاجل' : 'عادي'}
                            </span>
                          </span>
                        </div>

                        {/* Progress Bar & Report Print Check Button */}
                        <div className="space-y-1.5">
                          <div className="w-28 2xl:w-32 space-y-0.5">
                            <div className="flex justify-between text-[11px] text-slate-500 font-medium font-mono">
                              <span>{filledResults} / {totalExpectedTests}</span>
                              <span className="font-bold text-slate-900">{percent}%</span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden border border-slate-200">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${percent}%` }}
                                transition={springSmooth}
                                className={`h-full ${
                                  percent === 100 ? 'bg-emerald-500' : 'brand-blue-pill'
                                }`}
                              />
                            </div>
                          </div>
                          <div>
                            <ReportPrintStatusButton
                              orderId={ord.id}
                              compact={true}
                              isPrinted={printState.isPrinted}
                              reportPrintedAt={printState.reportPrintedAt}
                              reportPrintCount={printState.reportPrintCount}
                              unprintedCount={printState.unprintedCount}
                              totalEnteredCount={printState.totalEnteredCount}
                              onStatusChanged={handleOrderPrintStatusUpdated}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-2 2xl:px-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex flex-nowrap items-center justify-end gap-1 2xl:gap-1.5">
                          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.95 }} transition={springBouncy}>
                            <Link
                              href={`/workstation/${ord.id}`}
                              className="inline-flex items-center justify-center gap-1 h-8 px-2.5 2xl:px-3.5 brand-blue-pill text-white keep-white font-bold text-xs rounded-pill shadow-brand-blue hover:brightness-105 whitespace-nowrap shrink-0"
                            >
                              <span>النتائج</span>
                              <span>→</span>
                            </Link>
                          </motion.div>

                          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.95 }} transition={springBouncy}>
                            <Link
                              href={`/reports/${ord.id}`}
                              className="inline-flex items-center justify-center h-8 px-2.5 2xl:px-3 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-pill transition-colors border border-slate-200/90 shadow-2xs whitespace-nowrap shrink-0"
                            >
                              التقرير
                            </Link>
                          </motion.div>

                          <motion.button
                            type="button"
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.95 }}
                            transition={springBouncy}
                            onClick={() => setOrderToEdit(ord)}
                            className="inline-flex items-center justify-center gap-1 h-8 px-2.5 2xl:px-3 bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold text-xs rounded-pill border border-amber-200/90 shadow-2xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
                            title="تعديل تحاليل الحالة"
                          >
                            <Pencil className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                            <span>تعديل</span>
                          </motion.button>

                          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.95 }} transition={springBouncy}>
                            <Link
                              href={`/barcode/${ord.id}`}
                              className="inline-flex items-center justify-center h-8 w-8 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 text-xs font-mono rounded-pill border border-slate-200/90 transition-colors shadow-2xs shrink-0"
                              title="طباعة باركود العينات"
                            >
                              <Tag className="w-3.5 h-3.5" strokeWidth={2} />
                            </Link>
                          </motion.div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {/* ========================================================= */}
      {/* FLOATING ACTION BAR FOR BATCH PRINTING & ACTIONS          */}
      {/* ========================================================= */}
      <AnimatePresence>
        {selectedOrderIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 24, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 24, x: '-50%' }}
            transition={springSmooth}
            className="fixed bottom-24 md:bottom-6 left-1/2 z-40 glass-popover-solid text-slate-900 px-4 sm:px-6 py-3 rounded-2xl sm:rounded-full flex flex-wrap sm:flex-nowrap items-center justify-center gap-3 w-[92vw] sm:w-auto max-w-2xl"
          >
            <div className="flex items-center gap-2 border-l border-slate-200 pl-4 ml-1">
              <ClipboardList className="w-5 h-5 text-blue-600 shrink-0" strokeWidth={2} />
              <div>
                <div className="text-xs text-slate-500">الحالات المحددة:</div>
                <div className="font-mono font-black text-sm text-blue-600">
                  {selectedOrderIds.length} مريض
                </div>
              </div>
            </div>

            {/* Batch Print Button */}
            <button
              type="button"
              onClick={() => {
                window.open(`/reports/batch?orderIds=${selectedOrderIds.join(',')}`, '_blank');
              }}
              className="px-4 py-2 brand-blue-pill hover:brightness-105 text-white font-bold text-xs rounded-pill shadow-brand-blue transition flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
              <span>طباعة التقارير المحددة (Batch Print)</span>
            </button>

            {/* Deselect All */}
            <button
              type="button"
              onClick={() => setSelectedOrderIds([])}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-pill text-xs font-semibold transition border border-slate-200 active:scale-95 cursor-pointer"
            >
              إلغاء التحديد (Esc)
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* MODAL: SECRET DEVELOPER SECURE DELETE                     */}
      {/* ========================================================= */}
      <AnimatePresence>
        {showDeveloperDeleteModal && (
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-50 flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={springSmooth}
              className="glass-popover-solid rounded-2xl sm:rounded-3xl max-w-md w-full p-4 sm:p-6 my-auto max-h-[90dvh] overflow-y-auto border border-rose-200 space-y-4 text-slate-900"
            >
              <div className="flex items-center gap-2 text-rose-600 font-bold text-base">
                <Lock className="w-5 h-5 shrink-0" strokeWidth={2} />
                <span>لوحة المطور الخاصة (Developer Console)</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                أنت على وشك حذف <strong className="text-rose-600 font-mono font-bold">({selectedOrderIds.length})</strong> حالة نهائياً من قاعدة البيانات مع كافة نتائجها المخبرية وفحوصاتها. هذا الإجراء خاص بالمطور فقط ولا يمكن التراجع عنه.
              </p>

              <div className="space-y-1.5 bg-slate-50 p-3 rounded-2xl border border-slate-200">
                <label className="text-[11px] font-bold text-slate-600 block">
                  اكتب كلمة DELETE لتأكيد الحذف النهائي (متاح للمدير فقط):
                </label>
                <input
                  type="text"
                  placeholder="DELETE"
                  value={developerPin}
                  onChange={(e) => setDeveloperPin(e.target.value)}
                  autoFocus
                  className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowDeveloperDeleteModal(false);
                    setDeveloperPin('');
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-pill text-xs font-bold transition border border-slate-200 cursor-pointer active:scale-95"
                >
                  إلغاء (Esc)
                </button>
                <button
                  type="button"
                  onClick={handleDeveloperDelete}
                  disabled={deletingOrders || developerPin.trim().toUpperCase() !== 'DELETE'}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-pill text-xs font-bold shadow-lg transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                  <span>{deletingOrders ? 'جاري الحذف...' : 'تأكيد الحذف النهائي'}</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* MODAL: MODIFY / ADD TESTS IN EXISTING ORDER               */}
      {/* ========================================================= */}
      <AddOrderTestsModal
        isOpen={Boolean(orderToEdit)}
        onClose={() => setOrderToEdit(null)}
        order={orderToEdit}
        showArabicNames={showArabicNames}
        onOrderUpdated={(updated) => {
          setOrderToEdit(updated);
          loadOrders(selectedDate, showAllDates);
        }}
      />
    </div>
  );
}
