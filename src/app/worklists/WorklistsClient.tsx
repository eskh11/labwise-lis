'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart3,
  Building2,
  Check,
  ClipboardList,
  ExternalLink,
  FileSpreadsheet,
  Filter,
  FlaskConical,
  Layers,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { springSmooth } from '@/components/ui/Motion';
import type { PrintableWorkItem } from '@/lib/reallabWorklists';

type WorklistTab =
  | 'patient-detailed'
  | 'patient-compact'
  | 'by-test'
  | 'department-log'
  | 'test-count';

interface WorklistOrder {
  orderId: string;
  orderNumber: string;
  dailySeq: number;
  scanCode: string;
  barcodeSvg: string;
  patientId: string;
  patientCode: string;
  patientName: string;
  patientNameEn: string;
  gender: string;
  ageNumStr: string;
  ageUnitStr: string;
  dateStr: string;
  department: string;
  referredBy: string;
  insuranceNumber: string;
  totalAmount: number;
  paidAmount: number;
  items: PrintableWorkItem[];
}

interface TestGroup {
  testCode: string;
  numericCode: number;
  testName: string;
  sortOrder: number;
  patients: Array<{
    orderId: string;
    orderNumber: string;
    scanCode: string;
    barcodeSvg: string;
    patientName: string;
    resultValue: string;
  }>;
}

interface TestCountRow {
  testCode: string;
  testName: string;
  count: number;
  sortOrder: number;
}

interface WorklistTestOption {
  code: string;
  name: string;
  nameAr: string;
  categoryCode: string;
  categoryName: string;
  logGroup: string;
  kind: 'panel' | 'test' | 'group';
}

interface WorklistsResponse {
  orders: WorklistOrder[];
  testGroups: TestGroup[];
  testCounts: TestCountRow[];
  totalTestCount: number;
  meta: {
    printedBy: string;
    printedAtStr: string;
    labNameAr: string;
    labNameEn: string;
    enablePricing: boolean;
    logGroups: Array<{ id: string; label: string }>;
    testOptions: WorklistTestOption[];
  };
}

function toLocalYyyyMmDd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function RealLabSheetHeader({
  leftMetricLabel,
  leftMetricValue,
  printedBy,
  labNameAr,
  title,
  printedAtStr,
  hideTitleRow = false,
}: {
  leftMetricLabel?: string;
  leftMetricValue?: string;
  printedBy: string;
  labNameAr: string;
  title?: string;
  printedAtStr: string;
  hideTitleRow?: boolean;
}) {
  return (
    <div dir="ltr" className="mb-3 text-black">
      <div className="flex flex-col-reverse sm:flex-row print:flex-row sm:items-end print:items-end justify-between gap-2 sm:gap-4 pb-1.5 border-b-[2px] border-black">
        <div className="text-[11px] font-bold space-y-0.5 min-w-0 sm:min-w-[190px] print:min-w-[190px]">
          {leftMetricLabel && leftMetricValue ? (
            <div className="flex items-center justify-between sm:justify-start gap-4">
              <span>{leftMetricLabel}</span>
              <span className="font-mono font-black">{leftMetricValue}</span>
            </div>
          ) : (
            <div className="font-mono text-[11px]">{printedAtStr}</div>
          )}
          <div className="flex items-center justify-between sm:justify-start gap-4">
            <span>Printed By</span>
            <span>{printedBy}</span>
          </div>
        </div>

        <div className="text-center sm:text-right print:text-right font-arabic" dir="rtl">
          <div className="text-base sm:text-xl font-black text-black leading-tight">
            {labNameAr}
          </div>
        </div>
      </div>

      {!hideTitleRow && title && (
        <div className="mt-[2px] border-t border-b-[2px] border-black bg-slate-100/80 py-1 px-3 flex flex-wrap items-center justify-center gap-6 text-xs font-extrabold tracking-wide">
          <span>{title}</span>
          <span className="font-mono font-bold text-[11px]">{printedAtStr}</span>
        </div>
      )}
    </div>
  );
}

/** Shared compact table matching RealLab Work paper by patient names & <DEPT> Log */
function CompactPatientTable({
  orders,
  showSignatures = false,
}: {
  orders: WorklistOrder[];
  showSignatures?: boolean;
}) {
  return (
    <div dir="ltr" className="text-black overflow-x-auto print:overflow-visible">
      <table className="w-full min-w-[540px] sm:min-w-0 border-collapse text-[11px]">
        <thead>
          <tr className="border-b-[2px] border-black text-black font-bold italic">
            <th className="py-1 px-1.5 text-center w-[18%]">Patient ID</th>
            <th className="py-1 px-2 text-center w-[24%]">Patient Name</th>
            <th className="py-1 px-1.5 text-center w-[9%]">Gender</th>
            <th className="py-1 px-1.5 text-center w-[11%]">Age</th>
            <th className="py-1 px-1.5 text-center w-[12%]">Date</th>
            <th className="py-1 px-2 text-center w-[18%]">Department</th>
            <th className="py-1 px-1.5 text-center w-[8%]">OK</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((ord) => (
            <React.Fragment key={ord.orderId}>
              <tr className="border-t-[1.5px] border-black bg-white">
                <td className="py-1 px-1.5 align-middle">
                  <div className="w-[105px] mx-auto flex flex-col items-center">
                    <div
                      className="w-full h-[22px] overflow-hidden"
                      dangerouslySetInnerHTML={{ __html: ord.barcodeSvg }}
                    />
                    <div className="font-mono font-bold text-[9px] leading-none mt-[1px]">
                      {ord.scanCode}
                    </div>
                  </div>
                </td>
                <td className="py-1 px-2 align-middle text-center">
                  <div className="border border-slate-300 px-1.5 py-0.5 font-arabic font-bold text-xs">
                    {ord.patientName}
                  </div>
                </td>
                <td className="py-1 px-1.5 align-middle text-center">
                  <div className="border border-slate-300 px-1 py-0.5 font-semibold">
                    {ord.gender}
                  </div>
                </td>
                <td className="py-1 px-1.5 align-middle text-center">
                  <div className="border border-slate-300 px-1 py-0.5 font-semibold flex items-center justify-center gap-1">
                    <span className="font-mono">{ord.ageNumStr}</span>
                    {ord.ageUnitStr && <span>{ord.ageUnitStr}</span>}
                  </div>
                </td>
                <td className="py-1 px-1.5 align-middle text-center">
                  <div className="border border-slate-300 px-1 py-0.5 font-mono font-bold">
                    {ord.dateStr}
                  </div>
                </td>
                <td className="py-1 px-2 align-middle text-center">
                  <div className="border border-slate-300 px-1.5 py-0.5 font-arabic font-semibold truncate max-w-[140px]">
                    {ord.department || ord.referredBy}
                  </div>
                </td>
                <td className="py-1 px-1.5 align-middle text-center">
                  <div className="w-8 h-4 border border-slate-500 mx-auto bg-white" />
                </td>
              </tr>

              {ord.items.map((item, idx) => (
                <tr
                  key={item.id}
                  className={
                    idx === ord.items.length - 1
                      ? 'border-b-[2px] border-black'
                      : 'border-b border-slate-300'
                  }
                >
                  <td colSpan={7} className="py-[2px] px-2 text-left text-[10.5px] font-medium">
                    <div className="flex items-center justify-between gap-2">
                      <span>{item.testName}</span>
                      {item.resultValue && (
                        <span className="font-mono font-bold text-[10px] text-slate-700">
                          [{item.resultValue}]
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </React.Fragment>
          ))}
        </tbody>
      </table>

      {showSignatures && (
        <div
          dir="rtl"
          className="flex items-center justify-between pt-8 px-12 text-xs font-bold text-black"
        >
          <span>مسئول العينات</span>
          <span>موظف الاستقبال</span>
        </div>
      )}
    </div>
  );
}

const DEFAULT_LOG_GROUPS = [
  { id: 'CHEMISTRY', label: 'CHEMISTRY' },
  { id: 'HORMONES', label: 'HORMONES' },
  { id: 'HEMATOLOGY', label: 'HEMATOLOGY' },
  { id: 'MICROBIOLOGY', label: 'MICROBIOLOGY' },
  { id: 'IMMUNOLOGY', label: 'IMMUNOLOGY' },
  { id: 'SEROLOGY', label: 'SEROLOGY' },
  { id: 'VIROLOGY', label: 'VIROLOGY' },
  { id: 'BLOOD_BANK', label: 'BLOOD BANK' },
  { id: 'MOLECULAR', label: 'PCR / MOLECULAR' },
  { id: 'SPECIAL', label: 'SPECIAL' },
];

export default function WorklistsClient({
  initialDate,
  initialTab,
  initialLogGroup,
}: {
  initialDate: string;
  initialTab: string;
  initialLogGroup: string;
}) {
  const resolveTab = (t: string): WorklistTab => {
    if (
      t === 'patient-detailed' ||
      t === 'patient-compact' ||
      t === 'by-test' ||
      t === 'department-log' ||
      t === 'test-count'
    ) {
      return t;
    }
    return 'patient-detailed';
  };

  const [activeTab, setActiveTab] = useState<WorklistTab>(() => resolveTab(initialTab));
  const [dateFrom, setDateFrom] = useState(initialDate);
  const [dateTo, setDateTo] = useState(initialDate);
  const [timeFrom, setTimeFrom] = useState('');
  const [timeTo, setTimeTo] = useState('');
  const [seqFrom, setSeqFrom] = useState('');
  const [seqTo, setSeqTo] = useState('');
  const [selectedLogGroups, setSelectedLogGroups] = useState<string[]>(() =>
    initialLogGroup && initialLogGroup.toUpperCase() !== 'ALL'
      ? [initialLogGroup.toUpperCase()]
      : []
  );
  const [selectedTestCodes, setSelectedTestCodes] = useState<string[]>([]);
  const [pendingOnly, setPendingOnly] = useState(false);

  const [testSearchQuery, setTestSearchQuery] = useState('');
  const [testDropdownOpen, setTestDropdownOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<WorklistsResponse | null>(null);

  // Close search dropdown when clicking outside
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setTestDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const fetchWorklists = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        dateFrom,
        dateTo: dateTo || dateFrom,
        pendingOnly: String(pendingOnly),
      });
      if (timeFrom) params.set('timeFrom', timeFrom);
      if (timeTo) params.set('timeTo', timeTo);
      if (seqFrom) params.set('seqFrom', seqFrom);
      if (seqTo) params.set('seqTo', seqTo);
      if (selectedLogGroups.length > 0) {
        params.set('logGroups', selectedLogGroups.join(','));
      }
      if (selectedTestCodes.length > 0) {
        params.set('testCodes', selectedTestCodes.join(','));
      }

      const res = await fetch(`/api/worklists?${params.toString()}`);
      if (res.ok) {
        const json: WorklistsResponse = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error('Failed to fetch worklists:', err);
    } finally {
      setLoading(false);
    }
  }, [
    dateFrom,
    dateTo,
    timeFrom,
    timeTo,
    seqFrom,
    seqTo,
    selectedLogGroups,
    selectedTestCodes,
    pendingOnly,
  ]);

  useEffect(() => {
    void fetchWorklists();
  }, [fetchWorklists]);

  const applyDatePreset = (preset: 'today' | 'yesterday' | 'week' | 'month') => {
    const now = new Date();
    const todayStr = toLocalYyyyMmDd(now);
    if (preset === 'today') {
      setDateFrom(todayStr);
      setDateTo(todayStr);
      return;
    }
    if (preset === 'yesterday') {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      const yStr = toLocalYyyyMmDd(y);
      setDateFrom(yStr);
      setDateTo(yStr);
      return;
    }
    if (preset === 'week') {
      const w = new Date(now);
      w.setDate(w.getDate() - 6);
      setDateFrom(toLocalYyyyMmDd(w));
      setDateTo(todayStr);
      return;
    }
    const mStart = new Date(now.getFullYear(), now.getMonth(), 1);
    setDateFrom(toLocalYyyyMmDd(mStart));
    setDateTo(todayStr);
  };

  const toggleLogGroup = (groupId: string) => {
    const upper = groupId.toUpperCase();
    setSelectedLogGroups((prev) =>
      prev.includes(upper) ? prev.filter((item) => item !== upper) : [...prev, upper]
    );
  };

  const toggleTestCode = (code: string) => {
    const upper = code.toUpperCase();
    setSelectedTestCodes((prev) =>
      prev.includes(upper) ? prev.filter((item) => item !== upper) : [...prev, upper]
    );
  };

  const clearAllScopeFilters = () => {
    setSelectedLogGroups([]);
    setSelectedTestCodes([]);
  };

  const orders = data?.orders || [];
  const testGroups = data?.testGroups || [];
  const testCounts = data?.testCounts || [];
  const meta = data?.meta || {
    printedBy: 'admin',
    printedAtStr: '',
    labNameAr: 'معمل مستشفى العبور للتحاليل الطبية',
    labNameEn: 'El-Obour Hospital Laboratory',
    enablePricing: false,
    logGroups: DEFAULT_LOG_GROUPS,
    testOptions: [],
  };

  const logGroupChoices = meta.logGroups.length > 0 ? meta.logGroups : DEFAULT_LOG_GROUPS;

  const optionByCode = useMemo(() => {
    const map = new Map<string, WorklistTestOption>();
    for (const opt of meta.testOptions) {
      map.set(opt.code.toUpperCase(), opt);
    }
    return map;
  }, [meta.testOptions]);

  const filteredTestSearchResults = useMemo(() => {
    const q = testSearchQuery.trim().toLowerCase();
    const list = meta.testOptions || [];
    if (!q) {
      return list.slice(0, 30);
    }

    const scored: Array<{ opt: WorklistTestOption; score: number }> = [];
    for (const opt of list) {
      const code = opt.code.replace(/^CAT:/i, '').toLowerCase();
      const name = opt.name.toLowerCase();
      const nameAr = (opt.nameAr || '').toLowerCase();
      const catName = opt.categoryName.toLowerCase();
      const lg = opt.logGroup.toLowerCase();

      if (code === q || name === q) {
        scored.push({ opt, score: 0 });
      } else if (code.startsWith(q) || name.startsWith(q) || nameAr.startsWith(q)) {
        scored.push({ opt, score: 1 });
      } else if (
        code.includes(q) ||
        name.includes(q) ||
        nameAr.includes(q) ||
        catName.includes(q) ||
        lg.includes(q)
      ) {
        scored.push({ opt, score: opt.kind === 'group' ? 3 : 2 });
      }
    }

    scored.sort((a, b) => a.score - b.score || a.opt.name.localeCompare(b.opt.name));
    return scored.slice(0, 35).map((s) => s.opt);
  }, [meta.testOptions, testSearchQuery]);

  const departmentLogTitle = useMemo(() => {
    if (selectedLogGroups.length === 1) {
      const label =
        logGroupChoices.find((g) => g.id === selectedLogGroups[0])?.label || selectedLogGroups[0];
      return `${label} Log`;
    }
    if (selectedLogGroups.length > 1) {
      const joined = selectedLogGroups
        .map((id) => logGroupChoices.find((g) => g.id === id)?.label || id)
        .join(' + ');
      return `${joined} Log`;
    }
    if (selectedTestCodes.length > 0) {
      return `CUSTOM SELECTION Log (${selectedTestCodes.length})`;
    }
    return 'ALL DEPARTMENTS Log';
  }, [logGroupChoices, selectedLogGroups, selectedTestCodes]);

  const tabs: Array<{
    id: WorklistTab;
    titleAr: string;
    subtitleAr: string;
    badgeEn: string;
    Icon: typeof ClipboardList;
  }> = [
    {
      id: 'patient-detailed',
      titleAr: 'ورقة عمل بالمرضى (تفصيلي)',
      subtitleAr: 'البيانات كاملة والمبالغ والعينات',
      badgeEn: 'BY PATIENT',
      Icon: ClipboardList,
    },
    {
      id: 'patient-compact',
      titleAr: 'ورقة عمل بالمرضى (مختصر)',
      subtitleAr: 'مضغوطة + مربع OK للمتابعة',
      badgeEn: 'COMPACT',
      Icon: FileSpreadsheet,
    },
    {
      id: 'by-test',
      titleAr: 'ورقة عمل باسم التحليل',
      subtitleAr: 'تجميع المرضى تحت كل تحليل',
      badgeEn: 'BY TEST',
      Icon: FlaskConical,
    },
    {
      id: 'department-log',
      titleAr: 'سجل القسم (Dept Log)',
      subtitleAr: 'سجل قسم محدد أو عدة أقسام',
      badgeEn: 'DEPT LOG',
      Icon: Building2,
    },
    {
      id: 'test-count',
      titleAr: 'إحصاء عدد التحاليل',
      subtitleAr: 'جرد عدد كل تحليل وإجمالي اليوم',
      badgeEn: 'SUMMARY',
      Icon: BarChart3,
    },
  ];

  const todayStr = toLocalYyyyMmDd(new Date());
  const isTodayRange = dateFrom === todayStr && dateTo === todayStr;

  return (
    <div className="max-w-7xl mx-auto space-y-5 sm:space-y-6 pb-24 print:p-0 print:m-0 print:max-w-none print:space-y-0">
      {/* ================================================================= */}
      {/* LABWISE STUDIO CONTROLS (Hidden in Print)                         */}
      {/* ================================================================= */}
      <div dir="rtl" className="no-print space-y-4">
        {/* Vora Hero Header Banner */}
        <div className="bg-white rounded-[20px] p-5 sm:p-6 border border-[#F0F0F0] shadow-vora-card flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="hidden sm:flex w-12 h-12 rounded-[16px] bg-[#EEF2FF] text-[#2953E8] items-center justify-center shrink-0">
              <ClipboardList className="w-6 h-6" strokeWidth={2} />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-extrabold text-[#0F0F0F] tracking-tight font-arabic">
                  أوراق العمل وسجلات الأقسام والإحصاء
                </h1>
                <span className="bg-[#EEF2FF] text-[#2953E8] text-[11px] px-2.5 py-0.5 rounded-full font-bold whitespace-nowrap shrink-0">
                  Worklists Hub
                </span>
              </div>
              <p className="text-xs sm:text-[13px] text-[#858585] font-medium font-arabic">
                طباعة أوراق عمل المرضى اليومية، كشوفات التحاليل المحددة، سجلات الأقسام، وإحصاء العينات
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 w-full md:w-auto">
            <Link
              href="/workstation"
              className="min-h-[40px] px-4 py-2 bg-[#F8F8F8] hover:bg-[#EEF2FF] text-[#404040] hover:text-[#2953E8] border border-[#EAEAEA] hover:border-[#2953E8]/30 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <span>← محطة العمل</span>
            </Link>
            <button
              type="button"
              onClick={() => void fetchWorklists()}
              className="min-h-[40px] px-4 py-2 bg-[#F8F8F8] hover:bg-[#EEF2FF] text-[#404040] hover:text-[#2953E8] border border-[#EAEAEA] hover:border-[#2953E8]/30 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#2953E8] ${loading ? 'animate-spin' : ''}`} />
              <span>تحديث</span>
            </button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.985 }}
              transition={{ duration: 0.14 }}
              onClick={() => window.print()}
              className="brand-blue-pill min-h-[42px] px-5 py-2.5 font-bold text-xs sm:text-[13px] rounded-full inline-flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة الورقة الحالية</span>
            </motion.button>
          </div>
        </div>

        {/* 5 Vora Report Mode Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5 sm:gap-3">
          {tabs.map((t, idx) => {
            const Icon = t.Icon;
            const active = activeTab === t.id;
            const isLastOdd = idx === tabs.length - 1 && tabs.length % 2 === 1;
            return (
              <motion.button
                key={t.id}
                type="button"
                whileTap={{ scale: 0.985 }}
                transition={springSmooth}
                onClick={() => setActiveTab(t.id)}
                className={`text-right p-3 sm:p-4 rounded-[20px] border transition-[background-color,border-color,color,box-shadow,transform] cursor-pointer flex flex-col justify-between gap-2 ${
                  isLastOdd ? 'col-span-2 lg:col-span-1' : ''
                } ${
                  active
                    ? 'brand-blue-pill border-[#2953E8] text-white shadow-brand-blue'
                    : 'bg-white border-[#F0F0F0] hover:border-[#2953E8]/35 shadow-vora-card hover:shadow-minimal-hover text-[#0F0F0F]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span
                    className={`w-8 h-8 sm:w-9 sm:h-9 rounded-[12px] flex items-center justify-center shrink-0 ${
                      active ? 'bg-white/20 text-white' : 'bg-[#EEF2FF] text-[#2953E8]'
                    }`}
                  >
                    <Icon className="w-4 h-4" strokeWidth={2} />
                  </span>
                  <span
                    className={`hidden sm:inline text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                      active
                        ? 'bg-white/15 text-white'
                        : 'bg-[#F4F4F4] text-[#858585]'
                    }`}
                  >
                    {t.badgeEn}
                  </span>
                </div>
                <div className="space-y-0.5">
                  <div className="text-[11.5px] sm:text-[13px] font-bold font-arabic leading-snug">{t.titleAr}</div>
                  <div
                    className={`hidden sm:block text-[11px] leading-snug ${
                      active ? 'text-white/80' : 'text-[#858585]'
                    }`}
                  >
                    {t.subtitleAr}
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Vora Multi-Filter Studio Card */}
        <div className="bg-white !overflow-visible relative z-20 p-4 sm:p-5 rounded-[20px] border border-[#F0F0F0] shadow-vora-card space-y-4">
          {/* Top Bar: Filter Title + Quick Date Presets + Counts + Pending Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F0F0F]">
                <Filter className="w-3.5 h-3.5 text-[#2953E8]" />
                <span>نطاق التاريخ والوقت والتصفية:</span>
              </span>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'today' as const, label: 'اليوم', active: isTodayRange },
                  { id: 'yesterday' as const, label: 'أمس', active: false },
                  { id: 'week' as const, label: 'آخر 7 أيام', active: false },
                  { id: 'month' as const, label: 'هذا الشهر', active: false },
                ].map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyDatePreset(preset.id)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                      preset.active
                        ? 'bg-[#EEF2FF] text-[#2953E8] border border-[#2953E8]/25'
                        : 'bg-[#F8F8F8] hover:bg-[#EEF2FF] text-[#656565] hover:text-[#2953E8] border border-[#EAEAEA]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#EEF2FF]/70 hover:bg-[#EEF2FF] border border-[#2953E8]/20 rounded-full text-xs font-bold text-[#2953E8] cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={pendingOnly}
                  onChange={(e) => setPendingOnly(e.target.checked)}
                  className="accent-[#2953E8]"
                />
                <span>التي لم تنجز بعد فقط</span>
              </label>

              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#F8F8F8] border border-[#EAEAEA] rounded-full text-[11px] font-bold text-[#656565]">
                <span>
                  المرضى: <strong className="font-mono text-[#0F0F0F]">{orders.length}</strong>
                </span>
                <span className="text-[#DADADA]">|</span>
                <span>
                  التحاليل:{' '}
                  <strong className="font-mono text-[#2953E8]">{data?.totalTestCount || 0}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Date, Time, Sequence Filter Inputs */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-[#858585] mb-1">من تاريخ</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8F8F8] border border-[#EAEAEA] rounded-xl font-mono font-semibold text-xs focus:outline-none focus:border-[#2953E8]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#858585] mb-1">إلى تاريخ</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8F8F8] border border-[#EAEAEA] rounded-xl font-mono font-semibold text-xs focus:outline-none focus:border-[#2953E8]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#858585] mb-1">من الساعة</label>
              <input
                type="time"
                value={timeFrom}
                onChange={(e) => setTimeFrom(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8F8F8] border border-[#EAEAEA] rounded-xl font-mono text-xs focus:outline-none focus:border-[#2953E8]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#858585] mb-1">إلى الساعة</label>
              <input
                type="time"
                value={timeTo}
                onChange={(e) => setTimeTo(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8F8F8] border border-[#EAEAEA] rounded-xl font-mono text-xs focus:outline-none focus:border-[#2953E8]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#858585] mb-1">
                من كود يومي #
              </label>
              <input
                type="number"
                min={1}
                placeholder="مثال: 1"
                value={seqFrom}
                onChange={(e) => setSeqFrom(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8F8F8] border border-[#EAEAEA] rounded-xl font-mono text-xs focus:outline-none focus:border-[#2953E8]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#858585] mb-1">
                إلى كود يومي #
              </label>
              <input
                type="number"
                min={1}
                placeholder="مثال: 50"
                value={seqTo}
                onChange={(e) => setSeqTo(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8F8F8] border border-[#EAEAEA] rounded-xl font-mono text-xs focus:outline-none focus:border-[#2953E8]"
              />
            </div>
          </div>

          {/* Multi-Select Departments Pills */}
          <div className="pt-3 border-t border-[#F0F0F0] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F0F0F]">
                <Layers className="w-3.5 h-3.5 text-[#2953E8]" />
                <span>تصفية حسب القسم (يمكنك اختيار قسم واحد أو أكثر — مثل الهرمونات أو الكيمياء):</span>
              </div>
              {selectedLogGroups.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedLogGroups([])}
                  className="text-[11px] font-bold text-[#FF4C41] hover:opacity-80 cursor-pointer"
                >
                  إلغاء تحديد الأقسام ({selectedLogGroups.length})
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedLogGroups([])}
                className={`min-h-[36px] sm:min-h-[32px] px-3.5 py-1.5 rounded-full text-xs font-bold transition-[background-color,border-color,color,box-shadow,transform] cursor-pointer ${
                  selectedLogGroups.length === 0
                    ? 'brand-blue-pill text-white shadow-brand-blue'
                    : 'bg-[#F8F8F8] hover:bg-[#EEF2FF] text-[#656565] hover:text-[#2953E8] border border-[#EAEAEA]'
                }`}
              >
                جميع الأقسام
              </button>
              {logGroupChoices.map((lg) => {
                const active = selectedLogGroups.includes(lg.id.toUpperCase());
                return (
                  <button
                    key={lg.id}
                    type="button"
                    onClick={() => toggleLogGroup(lg.id)}
                    className={`min-h-[36px] sm:min-h-[32px] px-3.5 py-1.5 rounded-full text-xs font-bold transition-[background-color,border-color,color,box-shadow,transform] inline-flex items-center gap-1.5 cursor-pointer ${
                      active
                        ? 'brand-blue-pill text-white shadow-brand-blue'
                        : 'bg-[#F8F8F8] hover:bg-[#EEF2FF] text-[#656565] hover:text-[#2953E8] border border-[#EAEAEA]'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                    <span>{lg.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Searchable Multi-Select Test Picker */}
          <div className="pt-3 border-t border-[#F0F0F0] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F0F0F]">
                <Sparkles className="w-3.5 h-3.5 text-[#2953E8]" />
                <span>بحث وإضافة تحاليل أو مجموعات محددة (يمكنك إضافة أكثر من تحليل للورقة):</span>
              </div>
              {selectedTestCodes.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedTestCodes([])}
                  className="text-[11px] font-bold text-[#FF4C41] hover:opacity-80 cursor-pointer"
                >
                  مسح التحاليل المحددة ({selectedTestCodes.length})
                </button>
              )}
            </div>

            <div ref={searchContainerRef} className="relative">
              <div className="flex items-center gap-2 bg-[#F8F8F8] border border-[#EAEAEA] rounded-2xl px-3.5 py-2 focus-within:bg-white focus-within:border-[#2953E8] focus-within:ring-2 focus-within:ring-[#2953E8]/15 transition-[background-color,border-color,color,box-shadow,transform]">
                <Search className="w-4 h-4 text-[#858585] shrink-0" />
                <input
                  type="text"
                  value={testSearchQuery}
                  onFocus={() => setTestDropdownOpen(true)}
                  onChange={(e) => {
                    setTestSearchQuery(e.target.value);
                    setTestDropdownOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setTestDropdownOpen(false);
                    } else if (e.key === 'Enter' && filteredTestSearchResults.length > 0) {
                      e.preventDefault();
                      toggleTestCode(filteredTestSearchResults[0].code);
                      setTestSearchQuery('');
                    }
                  }}
                  placeholder="ابحث باسم التحليل أو الكود..."
                  className="semantic-field flex-1 min-w-0 bg-transparent !border-none !shadow-none !p-0 text-base sm:text-sm font-medium text-[#0F0F0F] outline-none placeholder:text-[#AAAAAA]"
                />
                {testSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setTestSearchQuery('')}
                    className="w-8 h-8 rounded-full hover:bg-[#EAEAEA] text-[#858585] hover:text-[#0F0F0F] flex items-center justify-center cursor-pointer shrink-0"
                    title="مسح البحث"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setTestDropdownOpen((prev) => !prev)}
                  className="min-h-[36px] sm:min-h-[28px] px-3 py-1.5 rounded-full bg-white hover:bg-[#EEF2FF] text-[#404040] hover:text-[#2953E8] border border-[#EAEAEA] text-[11px] font-bold shrink-0 cursor-pointer whitespace-nowrap"
                >
                  {testDropdownOpen ? 'إغلاق' : 'القائمة'}
                </button>
              </div>

              {/* Search Dropdown */}
              <AnimatePresence>
                {testDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.99 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 left-0 top-full mt-2 glass-popover-solid rounded-2xl border border-slate-200 shadow-2xl z-50 overflow-hidden"
                  >
                    <div className="px-3.5 py-2 bg-slate-50/90 border-b border-slate-200/80 flex items-center justify-between text-[11px] text-slate-500 font-bold">
                      <span>
                        {testSearchQuery.trim()
                          ? `نتائج البحث (${filteredTestSearchResults.length})`
                          : 'ابحث أو اضغط على أي تحليل/مجموعة لإضافتها للورقة'}
                      </span>
                      <span>اضغط على أكثر من تحليل لإضافتهم معاً</span>
                    </div>

                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                      {filteredTestSearchResults.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400 font-bold">
                          لا يوجد تحليل مطابق لـ &ldquo;{testSearchQuery}&rdquo;
                        </div>
                      ) : (
                        filteredTestSearchResults.map((opt) => {
                          const isSelected = selectedTestCodes.includes(opt.code.toUpperCase());
                          return (
                            <button
                              key={`${opt.kind}-${opt.code}`}
                              type="button"
                              onClick={() => toggleTestCode(opt.code)}
                              className={`w-full px-3.5 py-2.5 text-right flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-blue-50/90 hover:bg-blue-100/70'
                                  : 'bg-white hover:bg-slate-50'
                              }`}
                            >
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-bold text-xs text-slate-900">
                                    {opt.name}
                                  </span>
                                  {opt.nameAr && opt.nameAr !== opt.name && (
                                    <span className="text-[11px] font-semibold text-slate-500">
                                      ({opt.nameAr})
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                                  <span className="font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                                    {opt.code.replace(/^CAT:/i, '')}
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-bold">
                                    {opt.logGroup}
                                  </span>
                                  {opt.kind === 'panel' && (
                                    <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">
                                      فحص مجمع
                                    </span>
                                  )}
                                  {opt.kind === 'group' && (
                                    <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 font-bold">
                                      كل تحاليل المجموعة
                                    </span>
                                  )}
                                </div>
                              </div>

                              <span
                                className={`shrink-0 px-2.5 py-1 rounded-pill text-[11px] font-bold inline-flex items-center gap-1 ${
                                  isSelected
                                    ? 'brand-blue-pill text-white'
                                    : 'bg-slate-100 text-slate-700 border border-slate-200'
                                }`}
                              >
                                {isSelected ? (
                                  <>
                                    <Check className="w-3 h-3" />
                                    <span>مضاف</span>
                                  </>
                                ) : (
                                  <>
                                    <Plus className="w-3 h-3" />
                                    <span>إضافة</span>
                                  </>
                                )}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Active Chips Summary Strip */}
            {(selectedLogGroups.length > 0 || selectedTestCodes.length > 0) && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-500">المحدد للطباعة:</span>

                  {selectedLogGroups.map((lg) => (
                    <button
                      key={`chip-lg-${lg}`}
                      type="button"
                      onClick={() => toggleLogGroup(lg)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-pill bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-[11px] font-bold cursor-pointer"
                    >
                      <span>قسم: {lg}</span>
                      <X className="w-3 h-3" />
                    </button>
                  ))}

                  {selectedTestCodes.map((code) => {
                    const opt = optionByCode.get(code.toUpperCase());
                    const label = opt
                      ? opt.kind === 'group'
                        ? `مجموعة: ${opt.categoryName}`
                        : opt.code === 'PT'
                        ? 'PT'
                        : opt.name
                      : code.replace(/^CAT:/i, '');
                    return (
                      <button
                        key={`chip-test-${code}`}
                        type="button"
                        onClick={() => toggleTestCode(code)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-pill bg-slate-100 hover:bg-slate-200/80 text-slate-900 border border-slate-300 text-[11px] font-bold cursor-pointer transition-colors"
                      >
                        <span>{label}</span>
                        <X className="w-3 h-3" />
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={clearAllScopeFilters}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-pill bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  <span>عرض الكل</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* CENTERED PRINTABLE A4 PAPER CANVAS (Clean White A4 Sheet)         */}
      {/* ================================================================= */}
      <div className="max-w-[920px] mx-auto bg-white border border-[#EAEAEA] shadow-vora-card rounded-[24px] p-5 sm:p-8 print:max-w-none print:border-none print:shadow-none print:rounded-none print:p-0 text-black min-h-[520px]">
        {loading ? (
          <div dir="rtl" className="py-24 text-center text-slate-400 font-bold text-sm">
            جاري تجهيز كشوفات العمل...
          </div>
        ) : orders.length === 0 ? (
          <div dir="rtl" className="py-24 text-center text-slate-500 space-y-2">
            <p className="font-bold text-base">لا توجد طلبات مطابقة للفلاتر المحددة</p>
            <p className="text-xs text-slate-400">
              جرّب توسيع نطاق التاريخ أو تعديل الأقسام والتحاليل المختارة
            </p>
          </div>
        ) : (
          <>
            {/* SHEET 1: WORKPAPER BY PATIENT NAME (Detailed) */}
            {activeTab === 'patient-detailed' && (
              <div dir="ltr" className="space-y-4">
                <RealLabSheetHeader
                  leftMetricLabel="No. of Patients"
                  leftMetricValue={`${orders.length}  Patient`}
                  printedBy={meta.printedBy}
                  labNameAr={meta.labNameAr}
                  title="WORKPAPER BY PATIENT NAME"
                  printedAtStr={meta.printedAtStr}
                />

                {orders.map((ord, idx) => (
                  <div
                    key={ord.orderId}
                    className="border-t border-black pt-2 pb-1 space-y-1.5 break-inside-avoid"
                  >
                    <div className="flex flex-col sm:flex-row print:flex-row sm:items-start print:items-start justify-between gap-2.5 sm:gap-3">
                      <div className="flex items-center justify-between sm:block print:block shrink-0">
                        <div className="bg-black text-white font-mono font-black text-xs min-w-6 px-1.5 h-8 flex items-center justify-center shrink-0">
                          {ord.dailySeq > 0 ? ord.dailySeq : idx + 1}
                        </div>
                        <div className="sm:hidden print:hidden w-[125px] flex flex-col items-center">
                          <div
                            className="w-full h-[26px] overflow-hidden"
                            dangerouslySetInnerHTML={{ __html: ord.barcodeSvg }}
                          />
                          <div className="font-mono font-bold text-[9px] leading-none mt-0.5">
                            {ord.scanCode}
                          </div>
                        </div>
                      </div>

                      <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-12 print:grid-cols-12 gap-x-2 gap-y-1.5 sm:gap-y-1 text-[11px]">
                        <div className="sm:col-span-5 print:col-span-5 flex items-center gap-1.5 min-w-0">
                          <span className="font-bold w-14 sm:w-11 print:w-11 shrink-0">Name</span>
                          <div className="flex-1 min-w-0 border border-slate-300 px-2 py-0.5 text-center font-arabic font-bold truncate" dir="rtl">
                            {ord.patientName}
                          </div>
                        </div>
                        <div className="sm:col-span-3 print:col-span-3 flex items-center gap-1.5 min-w-0">
                          <span className="font-bold w-14 sm:w-auto print:w-auto shrink-0">Gender</span>
                          <div className="flex-1 min-w-0 border border-slate-300 px-1.5 py-0.5 text-center font-semibold">
                            {ord.gender}
                          </div>
                        </div>
                        <div className="sm:col-span-4 print:col-span-4 flex items-center gap-1.5 min-w-0">
                          <span className="font-bold w-14 sm:w-auto print:w-auto shrink-0">Age</span>
                          <div className="border border-slate-300 px-2 py-0.5 font-mono font-bold">
                            {ord.ageNumStr}
                          </div>
                          {ord.ageUnitStr && (
                            <div className="border border-slate-300 px-2 py-0.5 font-semibold">
                              {ord.ageUnitStr}
                            </div>
                          )}
                        </div>

                        <div className="sm:col-span-5 print:col-span-5 flex items-center gap-1.5 min-w-0">
                          <span className="font-bold w-14 sm:w-11 print:w-11 shrink-0">Dept.</span>
                          <div className="flex-1 min-w-0 border border-slate-300 px-2 py-0.5 text-center font-arabic font-semibold truncate" dir="rtl">
                            {ord.department || ord.referredBy}
                          </div>
                        </div>

                        {meta.enablePricing ? (
                          <>
                            <div className="sm:col-span-3 print:col-span-3 flex items-center gap-1.5 min-w-0">
                              <span className="font-bold w-14 sm:w-auto print:w-auto shrink-0">Total</span>
                              <div className="flex-1 min-w-0 border border-slate-300 px-1.5 py-0.5 text-center font-mono font-bold">
                                {ord.totalAmount}
                              </div>
                            </div>
                            <div className="sm:col-span-4 print:col-span-4 flex items-center gap-1.5 min-w-0">
                              <span className="font-bold w-14 sm:w-auto print:w-auto shrink-0">Paid</span>
                              <div className="flex-1 min-w-0 border border-slate-300 px-1.5 py-0.5 text-center font-mono font-bold">
                                {ord.paidAmount}
                              </div>
                              <Link
                                href={`/worklists/order/${ord.orderId}`}
                                className="no-print px-2.5 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-300 rounded-pill text-[10px] font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
                                title="طباعة أمر شغل وظرف المريض"
                              >
                                <ExternalLink className="w-2.5 h-2.5" />
                                <span>أمر شغل</span>
                              </Link>
                            </div>
                            {ord.insuranceNumber && (
                              <div className="sm:col-span-12 print:col-span-12 flex items-center gap-1.5 min-w-0">
                                <span className="font-bold shrink-0">Ins. No.</span>
                                <div className="border border-slate-300 px-2.5 py-0.5 font-mono font-bold">
                                  {ord.insuranceNumber}
                                </div>
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="sm:col-span-7 print:col-span-7 flex flex-wrap items-center gap-1.5 min-w-0">
                            <span className="font-bold shrink-0 font-arabic">الرقم التأميني</span>
                            <div className="flex-1 min-w-[60px] border border-slate-300 px-2 py-0.5 text-center font-mono font-bold">
                              {ord.insuranceNumber || '—'}
                            </div>
                            <Link
                              href={`/worklists/order/${ord.orderId}`}
                              className="no-print ds-btn-secondary px-2.5 py-1 rounded-pill text-[10px] font-bold inline-flex items-center gap-1 shrink-0"
                              title="طباعة أمر شغل وظرف المريض"
                            >
                              <ExternalLink className="w-2.5 h-2.5" />
                              <span>أمر شغل</span>
                            </Link>
                          </div>
                        )}
                      </div>

                      <div className="hidden sm:flex print:flex w-[120px] shrink-0 flex-col items-center">
                        <div
                          className="w-full h-[26px] overflow-hidden"
                          dangerouslySetInnerHTML={{ __html: ord.barcodeSvg }}
                        />
                        <div className="font-mono font-bold text-[9px] leading-none mt-0.5">
                          {ord.scanCode}
                        </div>
                      </div>
                    </div>

                    <table className="w-full border-collapse text-[10.5px]">
                      <thead>
                        <tr className="bg-slate-200/90 border-y border-slate-500 font-bold">
                          <th className="py-1 px-2.5 text-left w-[36%] border-r border-dashed border-slate-400">
                            Test Name
                          </th>
                          <th className="py-1 px-2.5 text-center w-[50%] border-r border-dashed border-slate-400">
                            Result
                          </th>
                          <th className="py-1 px-2 text-center w-[14%]">Sig.</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ord.items.map((item) => (
                          <tr key={item.id} className="border-b border-slate-200">
                            <td className="py-1 px-2.5 text-left font-medium border-r border-dashed border-slate-300">
                              {item.testName}
                            </td>
                            <td className="py-1 px-2.5 text-center font-mono font-bold border-r border-dashed border-slate-300">
                              {item.resultValue}
                            </td>
                            <td className="py-1 px-2 text-center" />
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            )}

            {/* SHEET 2: Work paper by patient names (Compact) */}
            {activeTab === 'patient-compact' && (
              <div dir="ltr">
                <RealLabSheetHeader
                  leftMetricLabel="No. of Patients"
                  leftMetricValue={`${orders.length}  Patient`}
                  printedBy={meta.printedBy}
                  labNameAr={meta.labNameAr}
                  title="Work paper by patient names"
                  printedAtStr={meta.printedAtStr}
                />
                <CompactPatientTable orders={orders} />
              </div>
            )}

            {/* SHEET 3: WORKPAPER BY TEST NAME */}
            {activeTab === 'by-test' && (
              <div dir="ltr" className="space-y-4">
                <RealLabSheetHeader
                  leftMetricLabel="No. of type of tests"
                  leftMetricValue={`${testGroups.length}  Test`}
                  printedBy={meta.printedBy}
                  labNameAr={meta.labNameAr}
                  title="WORKPAPER BY TEST NAME"
                  printedAtStr={meta.printedAtStr}
                />

                {testGroups.map((group, idx) => (
                  <div key={group.testCode} className="space-y-1 break-inside-avoid">
                    <div className="flex items-center gap-3 border-t-[1.5px] border-black pt-1.5 text-xs font-bold">
                      <span className="bg-black text-white font-mono px-2 py-0.5 text-[11px]">
                        {idx + 1}
                      </span>
                      <span>Test Code</span>
                      <span className="border border-slate-300 px-3 py-0.5 font-mono">
                        {group.testCode}
                      </span>
                      <span>Test Name</span>
                      <span className="border border-slate-300 px-4 py-0.5 flex-1 max-w-sm text-center font-extrabold">
                        {group.testName}
                      </span>
                    </div>

                    <table className="w-full border-collapse text-[11px]">
                      <thead>
                        <tr className="bg-slate-200/90 border-y border-slate-500 font-bold">
                          <th className="py-1 px-3 text-left w-[36%] border-r border-dashed border-slate-400">
                            Patient Name
                          </th>
                          <th className="py-1 px-3 text-center w-[42%] border-r border-dashed border-slate-400">
                            Result
                          </th>
                          <th className="py-1 px-3 text-center w-[22%]">ID</th>
                        </tr>
                      </thead>
                      <tbody>
                        {group.patients.map((pat) => (
                          <tr
                            key={`${group.testCode}-${pat.orderId}`}
                            className="border-b border-slate-300"
                          >
                            <td className="py-1 px-3 text-center font-arabic font-bold border-r border-dashed border-slate-300">
                              {pat.patientName}
                            </td>
                            <td className="py-1 px-3 text-center font-mono font-bold border-r border-dashed border-slate-300">
                              {pat.resultValue}
                            </td>
                            <td className="py-0.5 px-2 text-center">
                              <div className="w-[110px] mx-auto flex flex-col items-center">
                                <div
                                  className="w-full h-[20px] overflow-hidden"
                                  dangerouslySetInnerHTML={{ __html: pat.barcodeSvg }}
                                />
                                <div className="font-mono font-bold text-[8.5px] leading-none">
                                  {pat.scanCode}
                                </div>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <div className="flex items-center justify-end gap-3 text-[11px] font-bold pt-1">
                      <span>No. of Patient for this test</span>
                      <span className="border border-slate-400 bg-slate-100 px-4 py-0.5 font-mono font-black">
                        {group.patients.length}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* SHEET 4: Department Log */}
            {activeTab === 'department-log' && (
              <div dir="ltr">
                <RealLabSheetHeader
                  leftMetricLabel="No. of Patients"
                  leftMetricValue={`${orders.length}  Patient`}
                  printedBy={meta.printedBy}
                  labNameAr={meta.labNameAr}
                  title={departmentLogTitle}
                  printedAtStr={meta.printedAtStr}
                />
                <CompactPatientTable orders={orders} showSignatures />
              </div>
            )}

            {/* SHEET 5: Test Count Summary */}
            {activeTab === 'test-count' && (
              <div dir="ltr" className="space-y-4">
                <RealLabSheetHeader
                  printedBy={meta.printedBy}
                  labNameAr={meta.labNameAr}
                  printedAtStr={meta.printedAtStr}
                  hideTitleRow
                />

                <div className="max-w-md mx-auto">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-200/90 border border-slate-400 font-bold text-black">
                        <th className="py-1.5 px-3 text-left border-r border-slate-400">
                          Test Name
                        </th>
                        <th className="py-1.5 px-3 text-center w-28">No. of Tests</th>
                      </tr>
                    </thead>
                    <tbody>
                      {testCounts.map((row) => (
                        <tr key={row.testCode} className="border border-slate-300">
                          <td className="py-1 px-3 font-bold text-slate-900 border-r border-slate-300">
                            {row.testName}
                          </td>
                          <td className="py-1 px-3 text-center font-mono font-black text-slate-900">
                            {row.count}
                          </td>
                        </tr>
                      ))}
                      <tr>
                        <td className="py-1.5 px-3 text-right font-bold text-slate-600">
                          Total
                        </td>
                        <td className="py-1.5 px-3 text-center font-mono font-black text-sm bg-slate-200 border border-slate-500">
                          {data?.totalTestCount || 0}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
