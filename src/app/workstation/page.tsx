'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import {
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  FileText,
  FlaskConical,
  Globe,
  Lock,
  Pencil,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  Siren,
  Tag,
  Trash2,
  Zap,
} from 'lucide-react';
import { springSmooth } from '@/components/ui/Motion';
import { useFeedback } from '@/components/ui/Feedback';
import { RowsListSkeleton } from '@/components/ui/Skeleton';
import MobileCameraTrigger from '@/components/MobileCameraTrigger';
import type { ScanLookupResponse } from '@/components/MobileCameraScannerModal';
import ReportPrintStatusButton from '@/components/ReportPrintStatusButton';
import AddOrderTestsModal from '@/components/AddOrderTestsModal';
import ResultEntryForm from '@/app/workstation/[orderId]/ResultEntryForm';
import {
  hasEnteredResultValue,
  summarizeOrderPrintState,
} from '@/lib/reportHelpers';
import {
  expandCompactSpecimenBarcode,
  expandOrderFileBarcode,
  expandPatientFollowUpBarcode,
} from '@/lib/barcode128';
import { useAuth } from '@/context/AuthContext';
import { getPatientAgeDisplayAr } from '@/lib/ageHelper';

interface Order {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: string;
  priority: string;
  isExternalSample?: boolean;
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
    ageValue?: number | null;
    ageUnit?: string | null;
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
  const { notify } = useFeedback();
  const { hasRole } = useAuth();
  const isAdmin = hasRole(['admin']);
  const WORKSTATION_DATE_KEY = 'labwise_workstation_date';
  const WORKSTATION_ORDER_KEY = 'labwise_workstation_order_id';

  // Format today's date in local YYYY-MM-DD
  const getTodayString = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [selectedDate, setSelectedDate] = useState<string>(getTodayString());
  const [dateReady, setDateReady] = useState(false);
  const [showAllDates, setShowAllDates] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchFilter, setSearchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sidebarChipFilter, setSidebarChipFilter] = useState<'all' | 'pending' | 'printed'>('all');

  // Sorting State: Newest First vs Oldest First
  const [sortDirection, setSortDirection] = useState<'newest' | 'oldest'>('newest');

  // Language & Layout Settings loaded from /api/settings
  const [showArabicNames, setShowArabicNames] = useState(true);
  const [defaultEntryView, setDefaultEntryView] = useState<'summary' | 'expanded'>('summary');

  // Batch Selection State
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);

  // Secret Developer Safe Delete Modal State
  const [showDeveloperDeleteModal, setShowDeveloperDeleteModal] = useState(false);
  const [developerPin, setDeveloperPin] = useState('');
  const [deletingOrders, setDeletingOrders] = useState(false);
  const [revealDeleteOrderId, setRevealDeleteOrderId] = useState<string | null>(null);

  // Edit Tests (Add / Remove Tests) to Existing Order Modal State
  const [orderToEdit, setOrderToEdit] = useState<Order | null>(null);

  // RealLab Master-Detail Split View State
  const [workspaceView, setWorkspaceView] = useState<'split' | 'table'>('split');
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [activeOrderDetail, setActiveOrderDetail] = useState<any | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const activeOrderIdRef = useRef<string | null>(null);
  const selectionRequestSeqRef = useRef(0);
  const failedPreferredOrderIdRef = useRef<string | null>(null);

  const selectOrderForSplit = async (
    orderId: string,
    syncDateFromOrder = false,
    silent = false
  ) => {
    const reqId = ++selectionRequestSeqRef.current;
    activeOrderIdRef.current = orderId;
    setActiveOrderId(orderId);
    setRevealDeleteOrderId((prev) => (prev && prev !== orderId ? null : prev));
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(WORKSTATION_ORDER_KEY, orderId);
      try {
        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.set('orderId', orderId);
        window.history.replaceState(window.history.state, '', nextUrl.toString());
      } catch {
        // ignore URL sync error
      }
    }
    if (!silent) {
      setLoadingDetail(true);
    }
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, { cache: 'no-store' });
      if (reqId !== selectionRequestSeqRef.current) return;
      if (res.status === 404) {
        failedPreferredOrderIdRef.current = orderId;
        activeOrderIdRef.current = null;
        setActiveOrderId(null);
        setActiveOrderDetail(null);
        if (typeof window !== 'undefined') {
          if (sessionStorage.getItem(WORKSTATION_ORDER_KEY) === orderId) {
            sessionStorage.removeItem(WORKSTATION_ORDER_KEY);
          }
          try {
            const nextUrl = new URL(window.location.href);
            if (nextUrl.searchParams.get('orderId') === orderId) {
              nextUrl.searchParams.delete('orderId');
              window.history.replaceState(window.history.state, '', nextUrl.toString());
            }
          } catch {
            // ignore URL sync error
          }
        }
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (reqId !== selectionRequestSeqRef.current) return;
        failedPreferredOrderIdRef.current = null;
        setActiveOrderDetail(data);
        if (syncDateFromOrder && data?.createdAt) {
          const orderDay = new Date(data.createdAt).toLocaleDateString('en-CA');
          if (/^\d{4}-\d{2}-\d{2}$/.test(orderDay)) {
            setSelectedDate(orderDay);
            setShowAllDates(false);
            if (typeof window !== 'undefined') {
              sessionStorage.setItem(WORKSTATION_DATE_KEY, orderDay);
            }
          }
        }
      }
    } catch (err) {
      console.error('Failed to load order detail:', err);
    } finally {
      if (!silent && reqId === selectionRequestSeqRef.current) {
        setLoadingDetail(false);
      }
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const paramDate = params.get('date');
    const savedDate = sessionStorage.getItem(WORKSTATION_DATE_KEY);
    const validDateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (paramDate && validDateRegex.test(paramDate)) {
      setSelectedDate(paramDate);
      sessionStorage.setItem(WORKSTATION_DATE_KEY, paramDate);
    } else if (savedDate && validDateRegex.test(savedDate)) {
      setSelectedDate(savedDate);
    }

    const paramOrderId = params.get('orderId');
    const savedOrderId = sessionStorage.getItem(WORKSTATION_ORDER_KEY);
    if (paramOrderId) {
      void selectOrderForSplit(paramOrderId, !paramDate);
    } else if (savedOrderId) {
      activeOrderIdRef.current = savedOrderId;
      setActiveOrderId(savedOrderId);
    }
    setDateReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (workspaceView !== 'split') return;
    const withTests = orders.filter((o) => o.orderTests && o.orderTests.length > 0);
    if (withTests.length === 0) return;

    const urlOrderId =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('orderId')
        : null;
    const preferredId =
      urlOrderId ||
      activeOrderIdRef.current ||
      activeOrderId ||
      (typeof window !== 'undefined' ? sessionStorage.getItem(WORKSTATION_ORDER_KEY) : null);

    if (preferredId && preferredId !== failedPreferredOrderIdRef.current) {
      if (withTests.some((o) => o.id === preferredId)) {
        if ((!activeOrderDetail || activeOrderDetail.id !== preferredId) && !loadingDetail) {
          void selectOrderForSplit(preferredId);
        }
      } else if (activeOrderDetail?.id === preferredId) {
        // Preserve explicitly loaded/selected patient order without jumping back to queue #1
        return;
      } else if (!loadingDetail) {
        // Preferred order may belong to a different date; load it directly instead of jumping to queue #1
        void selectOrderForSplit(preferredId, true);
      }
    } else if (!urlOrderId && !loadingDetail && !activeOrderDetail) {
      void selectOrderForSplit(withTests[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceView, orders]);

  const loadOrders = async (date: string, all: boolean, silent = false) => {
    if (!silent) {
      setLoading(true);
    }
    try {
      const url = all ? '/api/orders?all=true' : `/api/orders?date=${date}`;
      const res = await fetch(url, { cache: 'no-store' });
      const data = await res.json();
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load orders:', err);
    } finally {
      if (!silent) {
        setLoading(false);
      }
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
        setWorkspaceView(sMap['workstation_layout_mode'] === 'table' ? 'table' : 'split');
        setDefaultEntryView(sMap['workstation_entry_view'] === 'expanded' ? 'expanded' : 'summary');
      }
    } catch (err) {
      console.error('Failed to load settings:', err);
    }
  };

  useEffect(() => {
    if (!dateReady) return;
    void loadOrders(selectedDate, showAllDates);
    void loadSettings();
  }, [dateReady, selectedDate, showAllDates]);

  // Global Keyboard Shortcuts (Escape to dismiss, Ctrl+Shift+Q to reveal delete icon on active patient)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Escape key: Close any active modal, hide delete icon, or deselect
      if (e.key === 'Escape') {
        if (e.defaultPrevented) return;
        if (showDeveloperDeleteModal) {
          setShowDeveloperDeleteModal(false);
          setDeveloperPin('');
        } else if (revealDeleteOrderId) {
          setRevealDeleteOrderId(null);
        } else if (orderToEdit) {
          setOrderToEdit(null);
        } else if (selectedOrderIds.length > 0) {
          setSelectedOrderIds([]);
        }
        return;
      }

      // 2. Delete Icon Toggle Shortcut: Ctrl + Shift + Q (AR/EN layout safe via e.code)
      const isDeleteRevealCombo =
        e.ctrlKey &&
        e.shiftKey &&
        !e.altKey &&
        !e.metaKey &&
        (e.code === 'KeyQ' || e.key.toLowerCase() === 'q');

      if (isDeleteRevealCombo) {
        const targetOrderId = activeOrderId || selectedOrderIds[0] || null;
        if (isAdmin && targetOrderId) {
          e.preventDefault();
          setRevealDeleteOrderId((prev) => (prev === targetOrderId ? null : targetOrderId));
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAdmin, showDeveloperDeleteModal, revealDeleteOrderId, orderToEdit, selectedOrderIds, activeOrderId]);

  const updateSelectedDate = (nextDate: string) => {
    setShowAllDates(false);
    setSelectedDate(nextDate);
    setSelectedOrderIds([]);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(WORKSTATION_DATE_KEY, nextDate);
    }
  };

  // Navigate date
  const changeDateByDays = (days: number) => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const current = new Date(y, m - 1, d);
    current.setDate(current.getDate() + days);
    const year = current.getFullYear();
    const month = String(current.getMonth() + 1).padStart(2, '0');
    const day = String(current.getDate()).padStart(2, '0');
    updateSelectedDate(`${year}-${month}-${day}`);
  };

  const setToday = () => {
    const today = getTodayString();
    updateSelectedDate(today);
    void loadOrders(today, false);
  };

  const handleRefreshToToday = () => {
    const today = getTodayString();
    selectionRequestSeqRef.current += 1;
    activeOrderIdRef.current = null;
    failedPreferredOrderIdRef.current = null;
    setActiveOrderId(null);
    setActiveOrderDetail(null);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(WORKSTATION_DATE_KEY, today);
      sessionStorage.removeItem(WORKSTATION_ORDER_KEY);
      try {
        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.delete('orderId');
        window.history.replaceState(window.history.state, '', nextUrl.toString());
      } catch {
        // ignore URL sync error
      }
    }
    setShowAllDates(false);
    setStatusFilter('all');
    setSidebarChipFilter('all');
    setSearchFilter('');
    setSelectedOrderIds([]);
    if (selectedDate !== today) {
      setSelectedDate(today);
    } else {
      void loadOrders(today, false);
    }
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
      setRevealDeleteOrderId(null);
      if (failedIds.length === 0) {
        setShowDeveloperDeleteModal(false);
        setDeveloperPin('');
      } else {
        notify(`تعذر حذف ${failedIds.length} حالة: ${lastError}`, 'error');
      }
      loadOrders(selectedDate, showAllDates);
    } catch (err) {
      console.error(err);
      notify('حدث خطأ أثناء حذف الحالات المحددة', 'error');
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
        if (statusFilter === 'verified' && ord.status !== 'verified') {
          return false;
        }
        if (statusFilter === 'printed' && !ord.reportPrintedAt) {
          return false;
        }
      }

      if (sidebarChipFilter === 'pending' && (ord.status === 'completed' || ord.status === 'verified')) {
        return false;
      }
      if (sidebarChipFilter === 'printed' && !ord.reportPrintedAt) {
        return false;
      }

      if (!searchFilter.trim()) return true;
      const rawSearch = searchFilter.trim();
      const q = rawSearch.toLowerCase();
      const baseOrderQuery =
        q.includes('-') && /^[a-z0-9]+$/i.test(q.slice(q.lastIndexOf('-') + 1))
          ? q.slice(0, q.lastIndexOf('-'))
          : q;
      const expandedOrders = [
        ...expandCompactSpecimenBarcode(rawSearch),
        ...expandOrderFileBarcode(rawSearch),
      ].map((c) => c.toLowerCase());
      const expandedPatients = expandPatientFollowUpBarcode(rawSearch).map((c) =>
        c.toLowerCase()
      );
      const ordNumLower = ord.orderNumber.toLowerCase();
      const patCodeLower = ord.patient.patientCode.toLowerCase();
      const dailyNum = getDailyDisplayNumber(ord.orderNumber).toLowerCase();
      return (
        dailyNum.includes(q) ||
        ordNumLower.includes(q) ||
        ordNumLower.includes(baseOrderQuery) ||
        expandedOrders.includes(ordNumLower) ||
        expandedPatients.includes(patCodeLower) ||
        ord.patient.name.toLowerCase().includes(q) ||
        (ord.patient.nameAr && ord.patient.nameAr.includes(rawSearch)) ||
        patCodeLower.includes(q) ||
        (ord.patient.department && ord.patient.department.toLowerCase().includes(q)) ||
        (ord.patient.insuranceNumber && ord.patient.insuranceNumber.toLowerCase().includes(q))
      );
    });
  }, [orders, statusFilter, sidebarChipFilter, searchFilter]);

  // Sort filtered orders: Newest First vs Oldest First
  const sortedOrders = useMemo(() => {
    return [...filteredOrders].sort((a, b) => {
      const timeA = new Date(a.createdAt).getTime();
      const timeB = new Date(b.createdAt).getTime();
      return sortDirection === 'newest' ? timeB - timeA : timeA - timeB;
    });
  }, [filteredOrders, sortDirection]);

  const sidebarOrders = useMemo(
    () => sortedOrders.filter((ord) => ord.orderTests && ord.orderTests.length > 0),
    [sortedOrders]
  );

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
    <div
      className={
        workspaceView === 'split'
          ? 'w-full max-w-none flex flex-col gap-2.5 lg:flex-1 lg:min-h-0 lg:overflow-hidden pb-20 lg:pb-0'
          : 'space-y-5 sm:space-y-6 w-full max-w-[1640px] mx-auto pb-24'
      }
    >
      {/* ── Table View Top Strip ONLY (Split Mode keeps top clean so Results & Patients Sidebar fill full height) ── */}
      {workspaceView !== 'split' && (
      <>
      <div className="relative overflow-hidden glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-7 border border-slate-200/80 shadow-light-glass flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="absolute -top-20 -left-20 w-60 h-60 bg-blue-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Laboratory Workstation Queue
            </h1>
          </div>
          <p className="text-xs text-slate-600 font-medium">
            قائمة فحوصات المرضى وإدخال النتائج المخبرية (يمكن تغيير نمط العرض من الإعدادات)
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap sm:flex-nowrap items-center gap-2 w-full md:w-auto shrink-0">
          <Link
            href="/orders/new"
            className="w-full md:w-auto min-h-[44px] sm:min-h-[40px] px-5 py-2.5 brand-blue-pill text-white font-bold rounded-pill text-sm shadow-brand-blue hover:brightness-105 transition-[background-color,border-color,color,box-shadow,transform] flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <span className="text-lg leading-none font-bold">+</span>
            <span>طلب فحص جديد (New Order)</span>
          </Link>
        </div>
      </div>

      {/* ── Date Filter & Control Bar (Table View) ── */}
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
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.14 }}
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
                updateSelectedDate(e.target.value);
              }
            }}
            className="min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 bg-white text-slate-800 border border-slate-200/90 shadow-2xs rounded-pill text-sm sm:text-xs font-mono font-bold focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 shrink-0"
          />

          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.14 }}
            onClick={() => changeDateByDays(1)}
            className="min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 shadow-2xs rounded-pill text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1"
            title="اليوم التالي"
          >
            <span>التالي</span>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.14 }}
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
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.14 }}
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
      </>
      )}

      {/* ── Filter, Sort, and Search Bar (Table view only — Split View keeps search inside Right Sidebar per RealLab) ── */}
      {workspaceView === 'table' && (
      <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col xl:flex-row items-stretch xl:items-center gap-3">
        {/* Search Field + Mobile/Tablet Camera Scan Trigger */}
        <div className="flex-1 flex flex-wrap sm:flex-nowrap items-center gap-2 min-w-0">
          <div className="flex-1 min-w-[200px] relative">
            <input
              type="text"
              placeholder="بحث برقم الطلب اليومي (#1)، كود الطلب (OBR-...)، اسم المريض، كود المريض، أو القسم..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="w-full min-h-[44px] sm:min-h-[40px] pl-4 pr-10 py-2.5 text-base sm:text-sm bg-white text-slate-900 placeholder-slate-400 border border-slate-200 rounded-pill focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-[background-color,border-color,color,box-shadow,transform] shadow-xs"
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
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.14 }}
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
      )}

      {/* ── MASTER-DETAIL SPLIT VIEW (Exact RealLab frmResults layout: RTL so Sidebar sits RIGHT, Fixed Viewport, Inner Scroll) ── */}
      {workspaceView === 'split' ? (
        loading ? (
          <div className="glass-panel rounded-3xl border border-slate-300/80 p-4 flex-1 min-h-0">
            <RowsListSkeleton rows={6} />
          </div>
        ) : (
          <div
            dir="rtl"
            className="flex-1 min-h-0 flex flex-col lg:flex-row gap-3 overflow-hidden"
          >
            {/* RIGHT SIDEBAR (RTL right column): Clean Vora Patient Queue */}
            <aside className="w-full lg:w-[300px] xl:w-[335px] shrink-0 lg:h-full rounded-[20px] border border-[#F0F0F0] bg-white shadow-vora-card flex flex-col overflow-hidden">
              {/* 1. Pinned Top Box: عدد المرضى + البحث في سطر واحد */}
              <div className="bg-[#FEFEFE] text-[#0F0F0F] px-3.5 py-3 flex items-center gap-2 shrink-0 border-b border-[#F0F0F0]">
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-xs font-bold text-[#0F0F0F] whitespace-nowrap">
                    المرضى
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EEF2FF] text-[#2953E8] font-mono font-bold text-xs">
                    {sidebarOrders.length}
                  </span>
                </div>

                <div className="flex-1 relative min-w-0">
                  <input
                    type="text"
                    placeholder="بحث اسم / كود / #..."
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    className="w-full pl-2 pr-7 py-1.5 text-xs font-medium bg-[#F8F8F8] border border-[#EAEAEA] rounded-full text-[#0F0F0F] placeholder:text-[#AAAAAA] focus:outline-none focus:border-[#2953E8]"
                  />
                  <Search className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9B9B9B] pointer-events-none" />
                </div>

                <MobileCameraTrigger
                  label=""
                  title="مسح باركود الأنبوبة أو المريض"
                  subtitle="وجّه الكاميرا نحو الملصق لفتح نتائج المريض"
                  onDetected={(decodedText: string, resolved: ScanLookupResponse | null) => {
                    if (resolved?.found && resolved.matchedOrder?.id) {
                      void selectOrderForSplit(resolved.matchedOrder.id);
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

              {/* 2. Scrollable Patients List Box */}
              <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-200 bg-white max-h-[340px] lg:max-h-none">
                {sidebarOrders.length === 0 ? (
                  <div className="py-16 px-4 text-center text-xs text-slate-500 space-y-2">
                    <ClipboardList className="w-7 h-7 mx-auto text-slate-400" />
                    <div className="font-bold">لا يوجد مرضى مطابقون في هذا اليوم</div>
                  </div>
                ) : (
                  sidebarOrders.map((ord) => {
                    const isActive = ord.id === activeOrderId;
                    const isVerified = ord.status === 'verified';
                    const isCompleted = ord.status === 'completed';
                    const hasCritical = ord.testResults?.some((r) =>
                      r.flag?.toLowerCase().includes('critical')
                    );
                    const isPrinted = Boolean(ord.reportPrintedAt);

                    return (
                      <button
                        key={ord.id}
                        type="button"
                        onClick={() => void selectOrderForSplit(ord.id)}
                        className={`w-full text-right px-3.5 py-3 transition-[background-color,border-color,color,box-shadow,transform] duration-150 flex items-center justify-between gap-2 cursor-pointer ${
                          isActive
                            ? 'bg-[#EEF2FF] text-[#0F0F0F] shadow-[inset_-4px_0_0_#2953E8]'
                            : 'bg-white hover:bg-[#F8F9FC] text-[#0F0F0F]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <span className="shrink-0">
                            {hasCritical ? (
                              <Siren className="w-4 h-4 text-[#FF4C41]" />
                            ) : isPrinted ? (
                              <Printer className={`w-4 h-4 ${isActive ? 'text-[#2953E8]' : 'text-[#379941]'}`} />
                            ) : isVerified ? (
                              <ShieldCheck className={`w-4 h-4 ${isActive ? 'text-[#2953E8]' : 'text-[#379941]'}`} />
                            ) : isCompleted ? (
                              <CheckCircle2 className="w-4 h-4 text-[#2953E8]" />
                            ) : (
                              <Clock className="w-4 h-4 text-[#9B9B9B]" />
                            )}
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className={`font-bold text-[13px] font-arabic truncate ${isActive ? 'text-[#2953E8]' : 'text-[#0F0F0F]'}`}>
                              {ord.patient.nameAr || ord.patient.name}
                            </div>
                            <div className="text-[11px] truncate flex items-center gap-1.5 text-[#858585]">
                              <span className="font-mono font-semibold">{getDailyDisplayNumber(ord.orderNumber)}</span>
                              {ord.patient.department && (
                                <span className="truncate">• {ord.patient.department}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isActive && revealDeleteOrderId === ord.id && isAdmin && (
                            <span
                              role="button"
                              tabIndex={0}
                              title="حذف هذا المريض"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedOrderIds([ord.id]);
                                setShowDeveloperDeleteModal(true);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setSelectedOrderIds([ord.id]);
                                  setShowDeveloperDeleteModal(true);
                                }
                              }}
                              className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-rose-600 hover:bg-rose-700 text-white shadow-sm transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={2.2} />
                            </span>
                          )}
                          <span className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full shrink-0 ${
                            isActive ? 'bg-[#2953E8] text-white' : 'bg-[#F4F4F4] text-[#656565]'
                          }`}>
                            {ord.orderTests.length}
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* 3. Pinned 2-Row Compact Footer */}
              <div className="p-2.5 bg-[#FEFEFE] border-t border-[#F0F0F0] space-y-2 shrink-0">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleRefreshToToday}
                    title="تحديث والعودة إلى تاريخ اليوم"
                    className="w-9 h-9 sm:w-8 sm:h-8 shrink-0 rounded-full bg-[#2953E8] hover:bg-[#1F43C3] text-white inline-flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>

                  <div className="grid grid-cols-3 gap-1 flex-1 text-[11px] font-semibold bg-[#F4F4F4] p-0.5 rounded-full">
                    {[
                      { key: 'all', label: 'الكل' },
                      { key: 'pending', label: 'غير مكتملة' },
                      { key: 'printed', label: 'مطبوعة' },
                    ].map((chip) => (
                      <button
                        key={chip.key}
                        type="button"
                        onClick={() => setSidebarChipFilter(chip.key as 'all' | 'pending' | 'printed')}
                        className={`h-9 sm:h-7 px-1.5 rounded-full transition truncate cursor-pointer ${
                          sidebarChipFilter === chip.key
                            ? 'bg-white text-[#2953E8] shadow-vora-sm'
                            : 'text-[#656565] hover:text-[#0F0F0F]'
                        }`}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => changeDateByDays(-1)}
                    title="اليوم السابق"
                    className="h-9 sm:h-8 px-2.5 sm:px-2 rounded-lg bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-[11px] font-bold inline-flex items-center gap-0.5 cursor-pointer shrink-0"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                    <span>السابق</span>
                  </button>

                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => {
                      if (e.target.value) {
                        updateSelectedDate(e.target.value);
                      }
                    }}
                    className="flex-1 min-w-0 h-9 sm:h-8 px-2 bg-white text-slate-900 border border-slate-300 rounded-lg text-base sm:text-xs font-mono font-bold text-center focus:outline-none focus:border-blue-500"
                  />

                  <button
                    type="button"
                    onClick={() => changeDateByDays(1)}
                    title="اليوم التالي"
                    className="h-9 sm:h-8 px-2.5 sm:px-2 rounded-lg bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-[11px] font-bold inline-flex items-center gap-0.5 cursor-pointer shrink-0"
                  >
                    <span>التالي</span>
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </aside>

            {/* MAIN WORKSPACE ON LEFT: Compact Patient Header + Expanded Results Table + Bottom Buttons */}
            <section className="flex-1 min-w-0 lg:h-full flex flex-col overflow-hidden">
              {loadingDetail ? (
                <div className="glass-panel rounded-2xl border-2 border-slate-300 p-6 flex-1">
                  <RowsListSkeleton rows={6} />
                </div>
              ) : activeOrderDetail ? (
                <ResultEntryForm
                  key={activeOrderDetail.id}
                  order={activeOrderDetail}
                  embedded={true}
                  fillHeight={true}
                  defaultViewMode={defaultEntryView}
                  onSavedCallback={(savedOrderId) => {
                    const targetOrderId = savedOrderId || activeOrderIdRef.current || activeOrderDetail?.id;
                    void loadOrders(selectedDate, showAllDates, true);
                    if (targetOrderId) {
                      void selectOrderForSplit(targetOrderId, false, true);
                    }
                  }}
                />
              ) : (
                <div className="glass-panel rounded-2xl border-2 border-slate-300 p-8 sm:p-12 text-center text-sm text-slate-600 font-bold flex-1 flex items-center justify-center">
                  <span className="lg:hidden">اختر مريضاً من القائمة بالأعلى لعرض تحاليله وإدخال النتائج</span>
                  <span className="hidden lg:inline">اختر مريضاً من القائمة على اليمين لعرض تحاليله وإدخال النتائج</span>
                </div>
              )}
            </section>
          </div>
        )
      ) : (
      /* ── Orders Table (Desktop) & Dedicated Cards (Mobile Phone) ── */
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
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : 'bg-slate-100 text-slate-700 border-slate-300'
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
                          <span className="whitespace-nowrap">• {getPatientAgeDisplayAr(ord.patient)}</span>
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
                          className={`h-full transition-[background-color,border-color,color,box-shadow,transform] ${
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
                          className="min-h-[44px] ds-btn-secondary font-bold text-xs rounded-pill flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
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
                        <Link
                          href={`/worklists/order/${ord.id}`}
                          className="col-span-2 min-h-[40px] ds-btn-blue-soft font-bold text-xs rounded-pill flex items-center justify-center gap-1.5 whitespace-nowrap"
                        >
                          <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          <span>أمر شغل / ظرف المريض</span>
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
                          ? 'bg-accent-blue/10 shadow-[inset_-4px_0_0_#2953E8]'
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
                          <span>{getPatientAgeDisplayAr(ord.patient)}</span>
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
                            <span className="inline-block px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-slate-300 font-mono font-bold text-[11px] 2xl:text-xs">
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
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : 'bg-slate-100 text-slate-700 border-slate-300'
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
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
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
                          <motion.div whileTap={{ scale: 0.98 }} transition={{ duration: 0.14 }}>
                            <Link
                              href={`/workstation/${ord.id}`}
                              className="inline-flex items-center justify-center gap-1 h-8 px-2.5 2xl:px-3.5 brand-blue-pill text-white keep-white font-bold text-xs rounded-pill shadow-brand-blue hover:brightness-105 whitespace-nowrap shrink-0"
                            >
                              <span>النتائج</span>
                              <span>→</span>
                            </Link>
                          </motion.div>

                          <motion.div whileTap={{ scale: 0.98 }} transition={{ duration: 0.14 }}>
                            <Link
                              href={`/reports/${ord.id}`}
                              className="inline-flex items-center justify-center h-8 px-2.5 2xl:px-3 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-pill transition-colors border border-slate-200/90 shadow-2xs whitespace-nowrap shrink-0"
                            >
                              التقرير
                            </Link>
                          </motion.div>

                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.98 }}
                            transition={{ duration: 0.14 }}
                            onClick={() => setOrderToEdit(ord)}
                            className="inline-flex items-center justify-center gap-1 h-8 px-2.5 2xl:px-3 ds-btn-secondary font-semibold text-xs rounded-pill cursor-pointer whitespace-nowrap shrink-0"
                            title="تعديل تحاليل الحالة"
                          >
                            <Pencil className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                            <span>تعديل</span>
                          </motion.button>

                          <motion.div whileTap={{ scale: 0.98 }} transition={{ duration: 0.14 }}>
                            <Link
                              href={`/barcode/${ord.id}`}
                              className="inline-flex items-center justify-center h-8 w-8 ds-btn-secondary text-xs font-mono rounded-pill shrink-0"
                              title="طباعة باركود العينات"
                            >
                              <Tag className="w-3.5 h-3.5" strokeWidth={2} />
                            </Link>
                          </motion.div>
                          <motion.div whileTap={{ scale: 0.98 }} transition={{ duration: 0.14 }}>
                            <Link
                              href={`/worklists/order/${ord.id}`}
                              className="inline-flex items-center justify-center h-8 px-2.5 ds-btn-blue-soft text-[11px] font-bold rounded-pill shrink-0 gap-1 whitespace-nowrap"
                              title="طباعة أمر شغل وظرف المريض"
                            >
                              <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                              <span>أمر شغل / ظرف</span>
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
      )}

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
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[2px] z-50 flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto"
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
