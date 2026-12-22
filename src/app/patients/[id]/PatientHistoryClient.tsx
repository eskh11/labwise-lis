'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { LayoutGroup, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Calendar,
  ClipboardList,
  FlaskConical,
  Minus,
  Pencil,
  Printer,
  QrCode,
  Search,
  TrendingUp,
} from 'lucide-react';
import { MotionModal, springSmooth } from '@/components/ui/Motion';
import FollowUpCardModal from '@/components/FollowUpCardModal';
import SmartBackButton from '@/components/SmartBackButton';
import { buildPatientFollowUpBarcode } from '@/lib/barcode128';
import { selectMatchingReferenceRange } from '@/lib/referenceRangeHelper';
import { hasEnteredResultValue } from '@/lib/reportHelpers';
import { getPatientAgeDisplayEn } from '@/lib/ageHelper';

interface ReferenceRange {
  lowValue?: number | null;
  highValue?: number | null;
  gender?: string | null;
  minAgeYears?: number | null;
  maxAgeYears?: number | null;
  displayText: string;
}

interface TestDefinition {
  id: string;
  name: string;
  nameAr?: string | null;
  code: string;
  unit?: string | null;
  sortOrder?: number | null;
  referenceRanges?: ReferenceRange[];
  category?: {
    id: string;
    code: string;
    name: string;
    nameAr: string;
    sortOrder?: number | null;
  };
}

interface TestResult {
  id: string;
  testDefinitionId?: string;
  resultValue: string;
  numericValue?: number | null;
  flag: string;
  comment?: string | null;
  testDefinition: TestDefinition;
  enteredAt: string;
}

interface OrderTestItem {
  id?: string;
  testDefinitionId?: string | null;
  testDefinition?: TestDefinition | null;
  category: {
    id?: string;
    code?: string;
    name: string;
    nameAr: string;
    sortOrder?: number | null;
    tests?: TestDefinition[];
  };
}

interface Order {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: string;
  priority: string;
  totalAmount: number;
  paidAmount: number;
  paymentStatus: string;
  orderTests: OrderTestItem[];
  testResults: TestResult[];
  cultureResults: Array<{
    id: string;
    specimenType: string;
    organism: string;
    colonyCount?: string | null;
    sensitivitiesJson: string;
  }>;
}

interface Patient {
  id: string;
  patientCode: string;
  name: string;
  nameAr?: string | null;
  ageYears?: number | null;
  ageValue?: number | null;
  ageUnit?: string | null;
  gender: string;
  phone?: string | null;
  nationalId?: string | null;
  insuranceNumber?: string | null;
  department?: string | null;
  bloodGroup?: string | null;
  address?: string | null;
  notes?: string | null;
  createdAt: string;
  orders: Order[];
}

const FOLDED_HISTORY_CATEGORIES = new Set([
  'CBC',
  'URINE',
  'STOOL',
  'SEMEN',
  'SEMEN5',
  'ESR',
  'CULTURE',
  'WIDAL',
  'BRUCELLA',
  'CROSS',
  'ABG',
  'HBELECTRO',
  'PROTELECTRO',
  'STONE',
  'CSF',
  'BONEMAR',
  'SUGARCURVE',
  'POSTCOIT',
  'TUBERCULIN',
  'ZN',
]);

const PT_PANEL_CODES = new Set([
  'PT_PATIENT',
  'PT_CONTROL',
  'INR',
  'PT_CONC',
  'PT_RATIO',
]);

interface HistoryTrackItem {
  key: string;
  kind: 'single' | 'panel' | 'culture';
  title: string;
  nameAr?: string | null;
  categoryCode: string;
  categoryName: string;
  unit?: string | null;
  referenceText?: string;
  sortOrder: number;
  testDefinition?: TestDefinition;
  panelTests: TestDefinition[];
  orderIds: Set<string>;
}

function formatArabicVisitDate(isoDate: string) {
  const d = new Date(isoDate);
  const full = d.toLocaleDateString('ar-EG', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const short = d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const time = d.toLocaleTimeString('ar-EG', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return { full, short, time };
}

function summarizePanelResultForOrder(
  item: HistoryTrackItem,
  order: Order
): { text: string; flag: string; hasResult: boolean } {
  if (item.kind === 'culture') {
    if (order.cultureResults && order.cultureResults.length > 0) {
      const txt = order.cultureResults
        .map((c) => `${c.organism || 'Growth'}${c.specimenType ? ` (${c.specimenType})` : ''}`)
        .join(' • ');
      return { text: txt, flag: 'normal', hasResult: true };
    }
    return { text: 'لم تُسجل النتيجة بعد', flag: 'pending', hasResult: false };
  }

  const enteredForPanel = item.panelTests
    .map((pt) => {
      const match = order.testResults.find(
        (r) =>
          (r.testDefinition?.id && r.testDefinition.id === pt.id) ||
          (r.testDefinition?.code &&
            String(r.testDefinition.code).toUpperCase() === String(pt.code).toUpperCase())
      );
      return match && hasEnteredResultValue(match.resultValue) ? { pt, match } : null;
    })
    .filter(Boolean) as Array<{ pt: TestDefinition; match: TestResult }>;

  if (enteredForPanel.length === 0) {
    return { text: 'لم تُسجل النتيجة بعد', flag: 'pending', hasResult: false };
  }

  const worstFlag = enteredForPanel.some((e) => e.match.flag?.includes('critical'))
    ? 'critical'
    : enteredForPanel.some((e) => e.match.flag === 'high')
    ? 'high'
    : enteredForPanel.some((e) => e.match.flag === 'low')
    ? 'low'
    : 'normal';

  const catCode = item.categoryCode.toUpperCase();
  if (catCode === 'CBC') {
    const picked = ['HGB', 'WBC', 'PLT']
      .map((code) => {
        const found = enteredForPanel.find(
          (e) => String(e.pt.code || '').toUpperCase() === code
        );
        if (!found) return null;
        const short = code === 'HGB' ? 'Hb' : code === 'PLT' ? 'Plt' : 'WBC';
        return `${short}: ${found.match.resultValue}`;
      })
      .filter(Boolean);
    return {
      text: picked.length > 0 ? picked.join(' • ') : `${enteredForPanel.length} مؤشرات مسجلة`,
      flag: worstFlag,
      hasResult: true,
    };
  }

  if (catCode === 'PT' || item.key === 'panel:PT') {
    const getCode = (c: string) =>
      enteredForPanel.find((e) => String(e.pt.code || '').toUpperCase() === c)?.match
        .resultValue;
    const pt = getCode('PT_PATIENT');
    const conc = getCode('PT_CONC');
    const inr = getCode('INR');
    const parts = [
      pt ? `PT: ${pt}s` : '',
      conc ? `Conc: ${conc}%` : '',
      inr ? `INR: ${inr}` : '',
    ].filter(Boolean);
    return {
      text: parts.length > 0 ? parts.join(' • ') : `${enteredForPanel.length} قيم مسجلة`,
      flag: worstFlag,
      hasResult: true,
    };
  }

  if (catCode === 'URINE' || catCode === 'STOOL') {
    const abnormal = enteredForPanel
      .filter((e) => e.match.flag && e.match.flag !== 'normal')
      .slice(0, 3)
      .map((e) => `${e.pt.name}: ${e.match.resultValue}`);
    return {
      text:
        abnormal.length > 0
          ? abnormal.join(' • ')
          : `طبيعي (${enteredForPanel.length} بنود)`,
      flag: worstFlag,
      hasResult: true,
    };
  }

  return {
    text: enteredForPanel
      .slice(0, 3)
      .map((e) => `${e.pt.name}: ${e.match.resultValue}`)
      .join(' • '),
    flag: worstFlag,
    hasResult: true,
  };
}

export default function PatientHistoryClient({ patient: initialPatient }: { patient: Patient }) {
  const [patient, setPatient] = useState<Patient>(initialPatient);
  const [activeTab, setActiveTab] = useState<'trends' | 'timeline' | 'cultures'>('trends');
  const [testSearch, setTestSearch] = useState('');
  const [selectedPanelChartCode, setSelectedPanelChartCode] = useState<string>('HGB');

  // Edit Patient State
  const [showEditModal, setShowEditModal] = useState(false);
  const [showFollowUpCardModal, setShowFollowUpCardModal] = useState(false);
  const [editDept, setEditDept] = useState(patient.department || '');
  const [editInsurance, setEditInsurance] = useState(patient.insuranceNumber || '');
  const [editPhone, setEditPhone] = useState(patient.phone || '');
  const [editNotes, setEditNotes] = useState(patient.notes || '');
  const [savingPatient, setSavingPatient] = useState(false);

  const handleSavePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPatient(true);
    try {
      const res = await fetch(`/api/patients/${patient.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          department: editDept.trim() || null,
          insuranceNumber: editInsurance.trim() || null,
          phone: editPhone.trim() || null,
          notes: editNotes.trim() || null,
        }),
      });
      if (res.ok) {
        const updated = await res.json();
        setPatient((prev) => ({ ...prev, ...updated }));
        setShowEditModal(false);
      } else {
        alert('Failed to update patient');
      }
    } catch (e) {
      console.error(e);
      alert('Network error');
    } finally {
      setSavingPatient(false);
    }
  };

  // Build test-by-test ordered history items strictly from what THIS patient ordered/had tested
  const ordersNewestFirst = useMemo(
    () =>
      [...patient.orders].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    [patient.orders]
  );

  const ordersOldestFirst = useMemo(
    () => [...ordersNewestFirst].reverse(),
    [ordersNewestFirst]
  );

  const historyItems = useMemo<HistoryTrackItem[]>(() => {
    const itemMap = new Map<string, HistoryTrackItem>();

    const ensurePanelItem = (
      key: string,
      opts: {
        kind: 'panel' | 'culture';
        title: string;
        nameAr?: string | null;
        categoryCode: string;
        categoryName: string;
        sortOrder: number;
        orderId: string;
        tests?: TestDefinition[];
      }
    ) => {
      if (!itemMap.has(key)) {
        itemMap.set(key, {
          key,
          kind: opts.kind,
          title: opts.title,
          nameAr: opts.nameAr,
          categoryCode: opts.categoryCode,
          categoryName: opts.categoryName,
          sortOrder: opts.sortOrder,
          panelTests: [],
          orderIds: new Set<string>(),
        });
      }
      const entry = itemMap.get(key)!;
      entry.orderIds.add(opts.orderId);
      for (const td of opts.tests || []) {
        if (!entry.panelTests.some((x) => x.id === td.id)) {
          entry.panelTests.push(td);
        }
      }
      entry.panelTests.sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
    };

    const ensureSingleItem = (
      def: TestDefinition,
      catName: string,
      catCode: string,
      catSort: number,
      orderId: string
    ) => {
      const codeUpper = String(def.code || '').toUpperCase();
      const key = `test:${codeUpper}`;
      if (!itemMap.has(key)) {
        const range = selectMatchingReferenceRange(
          def.referenceRanges,
          patient.gender,
          patient.ageYears,
          patient.ageValue,
          patient.ageUnit
        );
        itemMap.set(key, {
          key,
          kind: 'single',
          title: def.name,
          nameAr: def.nameAr,
          categoryCode: catCode,
          categoryName: catName,
          unit: def.unit,
          referenceText: range?.displayText || undefined,
          sortOrder: catSort * 1000 + (def.sortOrder ?? 500),
          testDefinition: def,
          panelTests: [def],
          orderIds: new Set<string>(),
        });
      }
      const entry = itemMap.get(key)!;
      entry.orderIds.add(orderId);
      if (!entry.referenceText && def.referenceRanges?.length) {
        const range = selectMatchingReferenceRange(
          def.referenceRanges,
          patient.gender,
          patient.ageYears,
          patient.ageValue,
          patient.ageUnit
        );
        if (range?.displayText) entry.referenceText = range.displayText;
      }
    };

    for (const order of ordersNewestFirst) {
      for (const ot of order.orderTests || []) {
        const cat = ot.category;
        if (!cat) continue;
        const catCodeUpper = String(cat.code || '').toUpperCase();
        const catSort = cat.sortOrder ?? 99;

        if (catCodeUpper === 'CULTURE') {
          ensurePanelItem('panel:CULTURE', {
            kind: 'culture',
            title: cat.name || 'Microbiology & Culture',
            nameAr: cat.nameAr || 'المزارع والحساسية',
            categoryCode: 'CULTURE',
            categoryName: cat.name,
            sortOrder: catSort * 1000,
            orderId: order.id,
            tests: cat.tests || [],
          });
          continue;
        }

        if (FOLDED_HISTORY_CATEGORIES.has(catCodeUpper)) {
          ensurePanelItem(`panel:${catCodeUpper}`, {
            kind: 'panel',
            title: cat.name,
            nameAr: cat.nameAr,
            categoryCode: catCodeUpper,
            categoryName: cat.name,
            sortOrder: catSort * 1000,
            orderId: order.id,
            tests: ot.testDefinition ? [ot.testDefinition] : cat.tests || [],
          });
          continue;
        }

        if (catCodeUpper === 'COAG') {
          if (ot.testDefinition) {
            const defCode = String(ot.testDefinition.code || '').toUpperCase();
            if (PT_PANEL_CODES.has(defCode)) {
              const allPtFromCat = (cat.tests || []).filter((t) =>
                PT_PANEL_CODES.has(String(t.code || '').toUpperCase())
              );
              ensurePanelItem('panel:PT', {
                kind: 'panel',
                title: 'PT (Prothrombin Time)',
                nameAr: 'زمن البروثرومبين والسيولة',
                categoryCode: 'PT',
                categoryName: cat.name,
                sortOrder: catSort * 1000,
                orderId: order.id,
                tests: allPtFromCat.length > 0 ? allPtFromCat : [ot.testDefinition],
              });
            } else {
              ensureSingleItem(ot.testDefinition, cat.name, catCodeUpper, catSort, order.id);
            }
          } else {
            const catTests = cat.tests || [];
            const ptTests = catTests.filter((t) =>
              PT_PANEL_CODES.has(String(t.code || '').toUpperCase())
            );
            if (ptTests.length > 0) {
              ensurePanelItem('panel:PT', {
                kind: 'panel',
                title: 'PT (Prothrombin Time)',
                nameAr: 'زمن البروثرومبين والسيولة',
                categoryCode: 'PT',
                categoryName: cat.name,
                sortOrder: catSort * 1000,
                orderId: order.id,
                tests: ptTests,
              });
            }
            for (const ct of catTests) {
              if (!PT_PANEL_CODES.has(String(ct.code || '').toUpperCase())) {
                ensureSingleItem(ct, cat.name, catCodeUpper, catSort, order.id);
              }
            }
          }
          continue;
        }

        // Standard discrete tests (Liver, Kidney, Glucose, Hormones, Lipids, Serology, etc.)
        if (ot.testDefinition) {
          ensureSingleItem(ot.testDefinition, cat.name, catCodeUpper, catSort, order.id);
        } else {
          // Legacy order without specific testDefinitionId: keep tests with entered results on this order, else category tests
          const enteredInCat = (order.testResults || [])
            .filter(
              (r) =>
                r.testDefinition?.category?.code?.toUpperCase() === catCodeUpper &&
                hasEnteredResultValue(r.resultValue)
            )
            .map((r) => r.testDefinition);
          const fallbackTests = enteredInCat.length > 0 ? enteredInCat : cat.tests || [];
          for (const ct of fallbackTests) {
            ensureSingleItem(ct, cat.name, catCodeUpper, catSort, order.id);
          }
        }
      }

      // Ensure any recorded TestResult not already linked via OrderTest still appears properly grouped
      for (const res of order.testResults || []) {
        const def = res.testDefinition;
        if (!def || !hasEnteredResultValue(res.resultValue)) continue;
        const catCodeUpper = String(def.category?.code || '').toUpperCase();
        const catName = def.category?.name || catCodeUpper || 'Laboratory';
        const catSort = def.category?.sortOrder ?? 99;
        if (FOLDED_HISTORY_CATEGORIES.has(catCodeUpper)) {
          ensurePanelItem(`panel:${catCodeUpper}`, {
            kind: catCodeUpper === 'CULTURE' ? 'culture' : 'panel',
            title: catName,
            nameAr: def.category?.nameAr,
            categoryCode: catCodeUpper,
            categoryName: catName,
            sortOrder: catSort * 1000,
            orderId: order.id,
            tests: [def],
          });
        } else if (PT_PANEL_CODES.has(String(def.code || '').toUpperCase())) {
          ensurePanelItem('panel:PT', {
            kind: 'panel',
            title: 'PT (Prothrombin Time)',
            nameAr: 'زمن البروثرومبين والسيولة',
            categoryCode: 'PT',
            categoryName: catName,
            sortOrder: catSort * 1000,
            orderId: order.id,
            tests: [def],
          });
        } else {
          ensureSingleItem(def, catName, catCodeUpper, catSort, order.id);
        }
      }

      if (order.cultureResults && order.cultureResults.length > 0) {
        ensurePanelItem('panel:CULTURE', {
          kind: 'culture',
          title: 'Microbiology & Culture',
          nameAr: 'المزارع والحساسية',
          categoryCode: 'CULTURE',
          categoryName: 'Microbiology',
          sortOrder: 90000,
          orderId: order.id,
          tests: [],
        });
      }
    }

    return Array.from(itemMap.values()).sort((a, b) => a.sortOrder - b.sortOrder);
  }, [ordersNewestFirst, patient.gender, patient.ageYears]);

  const [selectedItemKey, setSelectedItemKey] = useState<string>(
    historyItems[0]?.key || ''
  );

  const activeItem =
    historyItems.find((i) => i.key === selectedItemKey) || historyItems[0] || null;

  const filteredSidebarItems = useMemo(() => {
    const q = testSearch.trim().toLowerCase();
    if (!q) return historyItems;
    return historyItems.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        (i.nameAr && i.nameAr.includes(testSearch.trim())) ||
        i.categoryName.toLowerCase().includes(q)
    );
  }, [historyItems, testSearch]);

  // Financial calculations
  const totalOrders = patient.orders.length;
  const totalSpent = patient.orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  const totalPaid = patient.orders.reduce((sum, o) => sum + (o.paidAmount || 0), 0);
  const balance = Math.max(0, totalSpent - totalPaid);

  // Visits strictly relevant to the active test/panel, sorted NEWEST -> OLDEST
  const activeItemVisitsNewestFirst = useMemo(() => {
    if (!activeItem) return [];
    return ordersNewestFirst.filter((ord) => activeItem.orderIds.has(ord.id));
  }, [activeItem, ordersNewestFirst]);

  // Sub-tests visible inside an active panel (CBC shows entered parameters or core 8; others show entered or all)
  const activePanelVisibleTests = useMemo(() => {
    if (!activeItem || activeItem.kind !== 'panel') return [];
    const enteredIds = new Set<string>();
    for (const ord of activeItemVisitsNewestFirst) {
      for (const r of ord.testResults) {
        if (hasEnteredResultValue(r.resultValue) && r.testDefinition?.id) {
          enteredIds.add(r.testDefinition.id);
        }
      }
    }
    const matchingTests = activeItem.panelTests.filter(
      (t) =>
        enteredIds.has(t.id) ||
        (enteredIds.size === 0 &&
          (activeItem.categoryCode !== 'CBC' ||
            ['HGB', 'RBC', 'WBC', 'PLT', 'HCT', 'MCV', 'MCH', 'MCHC'].includes(
              String(t.code).toUpperCase()
            )))
    );
    return matchingTests.length > 0 ? matchingTests : activeItem.panelTests;
  }, [activeItem, activeItemVisitsNewestFirst]);

  // Numeric analyte code used for Progression Chart (for single test OR chosen index inside CBC/PT/ESR panel)
  const chartTargetTestCode = useMemo(() => {
    if (!activeItem) return '';
    if (activeItem.kind === 'single') {
      return activeItem.testDefinition?.code || '';
    }
    if (activeItem.kind === 'panel') {
      const numericOpts = activePanelVisibleTests.filter((pt) =>
        activeItemVisitsNewestFirst.some((ord) => {
          const r = ord.testResults.find(
            (x) =>
              x.testDefinition?.code &&
              String(x.testDefinition.code).toUpperCase() === String(pt.code).toUpperCase()
          );
          return r && !Number.isNaN(parseFloat(r.resultValue));
        })
      );
      if (numericOpts.length === 0) return '';
      const stillValid = numericOpts.find(
        (t) => String(t.code).toUpperCase() === String(selectedPanelChartCode).toUpperCase()
      );
      return stillValid ? stillValid.code : numericOpts[0].code;
    }
    return '';
  }, [activeItem, activePanelVisibleTests, activeItemVisitsNewestFirst, selectedPanelChartCode]);

  const panelChartCandidates = useMemo(() => {
    if (!activeItem || activeItem.kind !== 'panel') return [];
    return activePanelVisibleTests.filter((pt) =>
      activeItemVisitsNewestFirst.some((ord) => {
        const r = ord.testResults.find(
          (x) =>
            x.testDefinition?.code &&
            String(x.testDefinition.code).toUpperCase() === String(pt.code).toUpperCase()
        );
        return r && !Number.isNaN(parseFloat(r.resultValue));
      })
    );
  }, [activeItem, activePanelVisibleTests, activeItemVisitsNewestFirst]);

  // Build chronological points (left-to-right on SVG curve) for chartTargetTestCode
  const trendPoints: Array<{
    date: string;
    displayDate: string;
    orderNumber: string;
    value: number;
    rawText: string;
    flag: string;
    low?: number;
    high?: number;
    unit?: string | null;
  }> = [];

  if (chartTargetTestCode) {
    ordersOldestFirst.forEach((order) => {
      if (activeItem && !activeItem.orderIds.has(order.id)) return;
      const match = order.testResults.find(
        (r) =>
          r.testDefinition?.code &&
          String(r.testDefinition.code).toUpperCase() ===
            String(chartTargetTestCode).toUpperCase()
      );
      if (match) {
        const num = parseFloat(match.resultValue);
        if (!isNaN(num)) {
          const range = selectMatchingReferenceRange(
            match.testDefinition?.referenceRanges,
            patient.gender,
            patient.ageYears,
            patient.ageValue,
            patient.ageUnit
          );
          trendPoints.push({
            date: order.createdAt,
            displayDate: new Date(order.createdAt).toLocaleDateString('en-GB', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            }),
            orderNumber: order.orderNumber,
            value: num,
            rawText: match.resultValue,
            flag: match.flag || 'normal',
            low: range?.lowValue ?? undefined,
            high: range?.highValue ?? undefined,
            unit: match.testDefinition?.unit,
          });
        }
      }
    });
  }

  // Calculate SVG dimensions for trend chart
  const chartWidth = 650;
  const chartHeight = 220;
  const pad = 40;

  const minVal = trendPoints.length > 0 ? Math.min(...trendPoints.map((p) => p.value), trendPoints[0].low ?? 0) * 0.85 : 0;
  const maxVal = trendPoints.length > 0 ? Math.max(...trendPoints.map((p) => p.value), trendPoints[0].high ?? 100) * 1.15 : 100;
  const valRange = maxVal - minVal || 1;

  const getX = (idx: number) => {
    if (trendPoints.length === 1) return chartWidth / 2;
    return pad + (idx / (trendPoints.length - 1)) * (chartWidth - 2 * pad);
  };

  const getY = (val: number) => {
    return chartHeight - pad - ((val - minVal) / valRange) * (chartHeight - 2 * pad);
  };

  const chartSelectedMeta =
    activeItem?.kind === 'single'
      ? activeItem.testDefinition
      : activePanelVisibleTests.find(
          (t) => String(t.code).toUpperCase() === String(chartTargetTestCode).toUpperCase()
        );

  return (
    <div className="max-w-7xl mx-auto space-y-5 sm:space-y-6 pb-16">
      {/* Top Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-3">
          <SmartBackButton
            fallbackHref="/workstation"
            className="min-h-[38px] text-xs font-bold text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3 py-1.5 rounded-pill inline-flex items-center gap-1.5 transition"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>العودة لورك ستيشن النتائج</span>
          </SmartBackButton>
          <Link
            href="/patients"
            className="min-h-[38px] text-xs font-semibold text-slate-500 hover:text-slate-800 inline-flex items-center gap-1 transition"
          >
            ← سجل المرضى <bdi dir="ltr">(Patients)</bdi>
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.14 }}
            onClick={() => setShowEditModal(true)}
            className="ds-btn-secondary min-h-[42px] sm:min-h-[36px] px-3 sm:px-3.5 py-2 sm:py-1.5 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span>تعديل المريض</span>
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.14 }}
            onClick={() => setShowFollowUpCardModal(true)}
            className="ds-btn-blue-soft min-h-[42px] sm:min-h-[36px] px-3 sm:px-3.5 py-2 sm:py-1.5 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <QrCode className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span>كارت المتابعة</span>
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.14 }}
            onClick={() => window.print()}
            className="min-h-[42px] sm:min-h-[36px] px-3 sm:px-3.5 py-2 sm:py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap inline-flex items-center justify-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span>طباعة السجل</span>
          </motion.button>
          <motion.div
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="w-full sm:w-auto"
          >
            <Link
              href={`/orders/new?patientId=${patient.id}`}
              className="ds-btn-primary w-full sm:w-auto min-h-[42px] sm:min-h-[36px] inline-flex items-center justify-center px-3.5 sm:px-4 py-2 sm:py-1.5 text-xs font-bold rounded-lg whitespace-nowrap"
            >
              + New Order
            </Link>
          </motion.div>
        </div>
      </div>

      {/* Patient Demographic Card */}
      <div className="bg-white rounded-[20px] border border-[#F0F0F0] shadow-vora-card p-5 sm:p-7 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#F0F0F0] pb-4">
          <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 rounded-2xl bg-[#2953E8] text-white flex items-center justify-center font-bold text-xl sm:text-2xl shadow-brand-blue">
              {patient.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 break-words">{patient.name}</h1>
                {patient.bloodGroup && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-red-100 text-red-700 border border-red-200 whitespace-nowrap shrink-0">
                    {patient.bloodGroup}
                  </span>
                )}
              </div>
              {patient.nameAr && (
                <div className="text-sm font-semibold text-slate-500 font-arabic mt-0.5 break-words">
                  {patient.nameAr}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs text-slate-600">
            <div>
              <span className="text-slate-400 block uppercase text-[10px] font-semibold">Patient Code / Lab ID</span>
              <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                <strong className="font-mono text-sm text-blue-700">{patient.patientCode}</strong>
                <button
                  type="button"
                  onClick={() => setShowFollowUpCardModal(true)}
                  className="px-2 py-0.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-md font-mono text-[11px] font-bold transition cursor-pointer no-print"
                  title="طباعة باركود كارت المتابعة للمريض"
                >
                  ID: {buildPatientFollowUpBarcode(patient.patientCode)}
                </button>
              </div>
            </div>
            <div>
              <span className="text-slate-400 block uppercase text-[10px] font-semibold">Age / Gender</span>
              <strong className="text-slate-800 text-sm">
                {getPatientAgeDisplayEn(patient, true)} •{' '}
                <span className="capitalize">{patient.gender}</span>
              </strong>
            </div>
            <div>
              <span className="text-slate-400 block uppercase text-[10px] font-semibold">Phone</span>
              <strong className="text-slate-800 text-sm">{patient.phone || '—'}</strong>
            </div>
          </div>
        </div>

        {/* Additional Details & Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 text-xs text-slate-600 pt-1">
          <div>
            <span className="text-slate-400 block">Department <bdi dir="rtl" className="font-arabic">/ القسم</bdi></span>
            <span className="font-semibold text-blue-700 font-arabic"><bdi dir="rtl">{patient.department || '—'}</bdi></span>
          </div>
          <div>
            <span className="text-slate-400 block">Insurance No <bdi dir="rtl" className="font-arabic">/ التأمين</bdi></span>
            <span className="font-mono text-blue-700 font-semibold">{patient.insuranceNumber || '—'}</span>
          </div>
          <div>
            <span className="text-slate-400 block">National ID <bdi dir="rtl" className="font-arabic">/ الرقم القومي</bdi></span>
            <span className="font-mono">{patient.nationalId || '—'}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Clinical Notes</span>
            <span className="italic text-slate-700">{patient.notes || 'No general allergies or chronic conditions noted.'}</span>
          </div>
        </div>
      </div>

      {/* Patient Stats KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-[20px] border border-[#F0F0F0] shadow-vora-card">
          <div className="text-xs font-medium text-[#858585]">Total Visits <bdi dir="rtl" className="font-arabic text-[#9B9B9B]">(الزيارات)</bdi></div>
          <div className="mt-1.5 text-2xl sm:text-3xl font-semibold text-[#0F0F0F]">{totalOrders}</div>
          <div className="text-xs text-[#9B9B9B] mt-1">Orders Processed</div>
        </div>
        <div className="bg-white p-4 sm:p-5 rounded-[20px] border border-[#F0F0F0] shadow-vora-card">
          <div className="text-xs font-medium text-[#2953E8]">Total Invoiced <bdi dir="rtl" className="font-arabic opacity-80">(المطلوب)</bdi></div>
          <div className="mt-1.5 text-xl sm:text-3xl font-semibold text-[#0F0F0F]">{totalSpent} EGP</div>
          <div className="text-xs text-[#9B9B9B] mt-1">Total lab revenue</div>
        </div>
        <div className="bg-white p-4 sm:p-5 rounded-[20px] border border-[#F0F0F0] shadow-vora-card">
          <div className="text-xs font-medium text-[#379941]">Paid <bdi dir="rtl" className="font-arabic opacity-80">(المسدد)</bdi></div>
          <div className="mt-1.5 text-xl sm:text-3xl font-semibold text-[#379941]">{totalPaid} EGP</div>
          <div className="text-xs text-[#379941] mt-1">Cashier settled</div>
        </div>
        <div className="bg-white p-4 sm:p-5 rounded-[20px] border border-[#F0F0F0] shadow-vora-card">
          <div className="text-xs font-medium text-[#858585]">Pending <bdi dir="rtl" className="font-arabic text-[#9B9B9B]">(المتبقي)</bdi></div>
          <div className="mt-1.5 text-xl sm:text-3xl font-semibold text-[#0F0F0F]">{balance} EGP</div>
          <div className="text-xs text-[#9B9B9B] mt-1">{balance === 0 ? 'Fully settled' : 'Unpaid balance'}</div>
        </div>
      </div>

      {/* Interactive Tabs */}
      <LayoutGroup id="patient-history-tabs">
        <div className="flex overflow-x-auto no-scrollbar border-b border-slate-200 gap-5 sm:gap-6 no-print">
          {[
            { id: 'trends' as const, Icon: TrendingUp, label: 'Cumulative Trends & Progression (تتبع تطور التحاليل)' },
            { id: 'timeline' as const, Icon: ClipboardList, label: 'Order Timeline & Reports (سجل الطلبات والتقارير)' },
            { id: 'cultures' as const, Icon: FlaskConical, label: 'Microbiology & Cultures (المزارع المعزولة)' },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            const TabIcon = tab.Icon;
            return (
              <motion.button
                key={tab.id}
                type="button"
                whileTap={{ scale: 0.985 }}
                transition={{ duration: 0.14 }}
                onClick={() => setActiveTab(tab.id)}
                className={`relative min-h-[44px] pb-3 font-semibold text-xs sm:text-sm transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
                  isActive ? 'text-blue-700' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <TabIcon className="w-4 h-4 shrink-0" strokeWidth={2} />
                <span>{tab.label}</span>
                {isActive && (
                  <motion.span
                    layoutId="patient-history-tab-indicator"
                    transition={springSmooth}
                    className="absolute bottom-0 inset-x-0 h-0.5 bg-blue-600 rounded-full"
                  />
                )}
              </motion.button>
            );
          })}
        </div>
      </LayoutGroup>

      {/* TAB 1: TEST-BY-TEST HISTORY (Ordered Tests Only, Newest to Oldest) */}
      {activeTab === 'trends' && (
        <div className="space-y-6">
          {historyItems.length === 0 ? (
            <div className="bg-white p-12 text-center text-slate-400 rounded-2xl border border-slate-200">
              لا توجد تحاليل مسجلة لهذا المريض بعد.
            </div>
          ) : (
            <>
              {/* Master-Detail: Ordered Tests Sidebar (Right in RTL) + Date-by-Date Results (Left) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start" dir="rtl">
                {/* Ordered Tests List (تحليل تحليل - المطلوب للمريض فقط) */}
                <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between gap-2">
                    <span className="font-extrabold text-xs sm:text-sm">
                      تحاليل المريض المطلوبة (تحليل تحليل)
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-blue-600 text-white font-mono text-xs font-bold">
                      {historyItems.length}
                    </span>
                  </div>

                  {historyItems.length > 6 && (
                    <div className="p-2.5 bg-slate-50 border-b border-slate-200">
                      <div className="relative">
                        <input
                          type="text"
                          value={testSearch}
                          onChange={(e) => setTestSearch(e.target.value)}
                          placeholder="ابحث في تحاليل المريض..."
                          className="w-full pr-8 pl-3 py-1.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500"
                        />
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                  )}

                  <div className="divide-y divide-slate-200 max-h-[540px] overflow-y-auto">
                    {filteredSidebarItems.map((item) => {
                      const isActive = activeItem?.key === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => setSelectedItemKey(item.key)}
                          className={`w-full text-right px-3.5 py-2.5 transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                            isActive
                              ? 'bg-slate-900 text-white border-r-4 border-r-blue-500'
                              : 'bg-white hover:bg-blue-50/70 text-slate-900'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-xs sm:text-sm truncate" dir="ltr">
                              {item.title}
                            </div>
                            {item.nameAr && (
                              <div
                                className={`text-[11px] font-arabic truncate ${
                                  isActive ? 'text-slate-300' : 'text-slate-500'
                                }`}
                              >
                                {item.nameAr}
                              </div>
                            )}
                          </div>
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-pill shrink-0 ${
                              isActive
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                          >
                            {item.orderIds.size} {item.orderIds.size === 1 ? 'مرة' : 'مرات'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Selected Test / Panel Chronological Details (من الأجدد للأقدم) */}
                <div className="lg:col-span-8 space-y-4 min-w-0">
                  {activeItem && (
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                      {/* Header */}
                      <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-black text-base text-slate-950" dir="ltr">
                            {activeItem.title}
                          </h3>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5">
                            <span>{activeItem.categoryName}</span>
                            {activeItem.unit && (
                              <span className="font-mono bg-white px-2 py-0.5 rounded border border-slate-200">
                                Unit: {activeItem.unit}
                              </span>
                            )}
                            {activeItem.referenceText && (
                              <span className="font-mono bg-white px-2 py-0.5 rounded border border-slate-200">
                                Ref: {activeItem.referenceText}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-pill bg-blue-50 text-blue-700 border border-blue-200">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>مرتبة من الأجدد للأقدم ({activeItemVisitsNewestFirst.length})</span>
                        </span>
                      </div>

                      {/* Case A: Standalone Test -> Clear Date-by-Date Reading Cards (يوم كذا كان كذا) */}
                      {activeItem.kind === 'single' && (
                        <div className="divide-y divide-slate-200">
                          {activeItemVisitsNewestFirst.map((ord, idx) => {
                            const targetCode = String(activeItem.testDefinition?.code || '').toUpperCase();
                            const res = ord.testResults.find(
                              (r) => String(r.testDefinition?.code || '').toUpperCase() === targetCode
                            );
                            const prevOlderOrd = activeItemVisitsNewestFirst[idx + 1];
                            const prevOlderRes = prevOlderOrd?.testResults.find(
                              (r) => String(r.testDefinition?.code || '').toUpperCase() === targetCode
                            );
                            const curNum = res ? parseFloat(res.resultValue) : NaN;
                            const prevNum = prevOlderRes ? parseFloat(prevOlderRes.resultValue) : NaN;
                            const delta =
                              !Number.isNaN(curNum) && !Number.isNaN(prevNum)
                                ? Number((curNum - prevNum).toFixed(2))
                                : null;

                            const dFmt = formatArabicVisitDate(ord.createdAt);
                            const hasVal = Boolean(res && hasEnteredResultValue(res.resultValue));
                            const isHigh = res?.flag === 'high' || res?.flag === 'critical_high';
                            const isLow = res?.flag === 'low' || res?.flag === 'critical_low';
                            const isCritical = res?.flag?.includes('critical');

                            return (
                              <div
                                key={ord.id}
                                className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors"
                              >
                                <div className="space-y-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-extrabold text-sm text-slate-900">
                                      {dFmt.full}
                                    </span>
                                    <span className="text-[11px] text-slate-500 font-mono">
                                      ({dFmt.short} • {dFmt.time})
                                    </span>
                                    {idx === 0 && (
                                      <span className="text-[10px] font-black px-2 py-0.5 rounded-pill bg-blue-600 text-white">
                                        الأحدث
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                    <span>طلب رقم:</span>
                                    <Link
                                      href={`/workstation/${ord.id}`}
                                      className="font-mono font-bold text-blue-700 hover:underline"
                                    >
                                      {ord.orderNumber}
                                    </Link>
                                    <span>•</span>
                                    <Link
                                      href={`/reports/${ord.id}`}
                                      className="text-slate-700 font-semibold hover:text-blue-700 hover:underline"
                                    >
                                      فتح التقرير
                                    </Link>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                                  {delta !== null && (
                                    <span
                                      dir="ltr"
                                      className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-pill text-[11px] font-mono font-bold border ${
                                        delta > 0
                                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                                          : delta < 0
                                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                          : 'bg-slate-100 text-slate-600 border-slate-200'
                                      }`}
                                      title="التغير مقارنة بالزيارة السابقة الأقدم"
                                    >
                                      {delta > 0 ? (
                                        <ArrowUp className="w-3 h-3" />
                                      ) : delta < 0 ? (
                                        <ArrowDown className="w-3 h-3" />
                                      ) : (
                                        <Minus className="w-3 h-3" />
                                      )}
                                      <span>{delta > 0 ? `+${delta}` : delta}</span>
                                    </span>
                                  )}

                                  {hasVal ? (
                                    <div className="flex items-center gap-2">
                                      <span
                                        dir="ltr"
                                        className={`px-3 py-1 rounded-xl font-mono font-black text-base border ${
                                          isCritical
                                            ? 'bg-red-600 text-white border-red-700'
                                            : isHigh
                                            ? 'bg-rose-50 text-rose-800 border-rose-300'
                                            : isLow
                                            ? 'bg-blue-50 text-blue-800 border-blue-300'
                                            : 'bg-slate-100 text-slate-950 border-slate-300'
                                        }`}
                                      >
                                        {res!.resultValue}
                                        {activeItem.unit ? ` ${activeItem.unit}` : ''}
                                      </span>
                                      {isCritical ? (
                                        <span className="text-[11px] font-black text-red-700">CRITICAL</span>
                                      ) : isHigh ? (
                                        <span className="text-[11px] font-black text-rose-700">High ↑</span>
                                      ) : isLow ? (
                                        <span className="text-[11px] font-black text-blue-700">Low ↓</span>
                                      ) : (
                                        <span className="text-[11px] font-bold text-emerald-700">Normal</span>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-xs font-semibold px-3 py-1 rounded-xl bg-slate-100 text-slate-500 border border-slate-200">
                                      لم تُسجل النتيجة بعد
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Case B: Panel (CBC / Urine / Stool / PT / ESR / etc.) -> Date-by-Date Table (الأجدد أولاً) */}
                      {activeItem.kind === 'panel' && (
                        <div className="overflow-x-auto" dir="ltr">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead className="bg-slate-100 text-slate-800 font-extrabold border-b border-slate-200">
                              <tr className="divide-x divide-slate-200">
                                <th className="py-2.5 px-4 min-w-[170px]">Parameter / المؤشر</th>
                                <th className="py-2.5 px-3 whitespace-nowrap">Reference</th>
                                {activeItemVisitsNewestFirst.map((ord, idx) => (
                                  <th key={ord.id} className="py-2.5 px-3 text-center whitespace-nowrap">
                                    <div className="flex items-center justify-center gap-1">
                                      <span>
                                        {new Date(ord.createdAt).toLocaleDateString('en-GB', {
                                          day: '2-digit',
                                          month: 'short',
                                          year: 'numeric',
                                        })}
                                      </span>
                                      {idx === 0 && (
                                        <span className="px-1.5 py-0.2 rounded bg-blue-600 text-white text-[9px]">
                                          Newest
                                        </span>
                                      )}
                                    </div>
                                    <Link
                                      href={`/reports/${ord.id}`}
                                      className="text-[10px] font-mono text-blue-700 font-bold hover:underline"
                                    >
                                      {ord.orderNumber}
                                    </Link>
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                              {activePanelVisibleTests.map((pt) => {
                                const range = selectMatchingReferenceRange(
                                  pt.referenceRanges,
                                  patient.gender,
                                  patient.ageYears,
                                  patient.ageValue,
                                  patient.ageUnit
                                );
                                return (
                                  <tr key={pt.id} className="divide-x divide-slate-100 hover:bg-slate-50/70">
                                    <td className="py-2 px-4 font-bold text-slate-900">
                                      <span>{pt.name}</span>
                                      {pt.unit && (
                                        <span className="text-[10px] text-slate-400 font-mono ml-1.5">
                                          ({pt.unit})
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-2 px-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                                      {range?.displayText || '—'}
                                    </td>
                                    {activeItemVisitsNewestFirst.map((ord) => {
                                      const res = ord.testResults.find(
                                        (r) =>
                                          (r.testDefinition?.id && r.testDefinition.id === pt.id) ||
                                          String(r.testDefinition?.code || '').toUpperCase() ===
                                            String(pt.code).toUpperCase()
                                      );
                                      if (!res || !hasEnteredResultValue(res.resultValue)) {
                                        return (
                                          <td key={ord.id} className="py-2 px-3 text-center text-slate-300">
                                            —
                                          </td>
                                        );
                                      }
                                      return (
                                        <td key={ord.id} className="py-2 px-3 text-center font-mono font-bold whitespace-nowrap">
                                          <span
                                            className={`inline-block px-2 py-0.5 rounded text-xs ${
                                              res.flag?.includes('critical')
                                                ? 'bg-red-600 text-white font-black'
                                                : res.flag === 'high'
                                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                                : res.flag === 'low'
                                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                                : 'text-slate-900'
                                            }`}
                                          >
                                            {res.resultValue}{' '}
                                            {res.flag === 'high' ? '↑' : res.flag === 'low' ? '↓' : ''}
                                          </span>
                                        </td>
                                      );
                                    })}
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {/* Case C: Culture Visits (الأجدد للأقدم) */}
                      {activeItem.kind === 'culture' && (
                        <div className="divide-y divide-slate-200">
                          {activeItemVisitsNewestFirst.map((ord, idx) => {
                            const dFmt = formatArabicVisitDate(ord.createdAt);
                            return (
                              <div key={ord.id} className="px-4 sm:px-5 py-3.5 space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    <span className="font-extrabold text-sm text-slate-900">
                                      {dFmt.full}
                                    </span>
                                    {idx === 0 && (
                                      <span className="text-[10px] font-black px-2 py-0.5 rounded-pill bg-blue-600 text-white">
                                        الأحدث
                                      </span>
                                    )}
                                  </div>
                                  <Link
                                    href={`/reports/${ord.id}`}
                                    className="text-xs font-mono font-bold text-blue-700 hover:underline"
                                  >
                                    {ord.orderNumber} • عرض المضادات والتقرير
                                  </Link>
                                </div>
                                {ord.cultureResults.length === 0 ? (
                                  <div className="text-xs text-slate-500">لم تُسجل نتيجة المزرعة بعد</div>
                                ) : (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                    {ord.cultureResults.map((c) => (
                                      <div
                                        key={c.id}
                                        className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-0.5"
                                        dir="ltr"
                                      >
                                        <div className="font-bold text-slate-900">{c.specimenType}</div>
                                        <div className="font-extrabold text-blue-700">{c.organism}</div>
                                        {c.colonyCount && (
                                          <div className="text-slate-600">{c.colonyCount}</div>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Progression Curve Card (when selected item / CBC indicator has numeric data) */}
                  {(trendPoints.length > 0 || panelChartCandidates.length > 0) && (
                    <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 border-b border-slate-100 pb-3 min-w-0">
                        <div className="min-w-0">
                          <h3 className="font-bold text-sm sm:text-base text-slate-900 leading-snug">
                            منحنى تطور النتيجة: <bdi dir="ltr">{chartSelectedMeta?.name || activeItem?.title}</bdi>
                          </h3>
                          <p className="text-xs text-slate-400">
                            الرسم الزمني من اليسار (الأقدم) إلى اليمين (الأحدث)
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
                          {activeItem?.kind === 'panel' && panelChartCandidates.length > 0 && (
                            <select
                              value={chartTargetTestCode}
                              onChange={(e) => setSelectedPanelChartCode(e.target.value)}
                              className="max-w-full min-w-0 min-h-[38px] sm:min-h-[32px] px-2.5 py-1 text-base sm:text-xs font-bold border border-slate-300 rounded-lg bg-white text-slate-900"
                            >
                              {panelChartCandidates.map((pt) => (
                                <option key={pt.id} value={pt.code}>
                                  {pt.name}
                                </option>
                              ))}
                            </select>
                          )}
                          <span className="text-xs font-mono text-slate-500 whitespace-nowrap">
                            Unit: {chartSelectedMeta?.unit || activeItem?.unit || '—'}
                          </span>
                        </div>
                      </div>

                      {trendPoints.length === 0 ? (
                        <div className="text-center py-8 text-slate-400 text-xs">
                          لا توجد قراءات رقمية لعرضها في المنحنى.
                        </div>
                      ) : (
                        <div className="overflow-x-auto pb-1" dir="ltr">
                          <svg
                            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                            className="w-full min-w-[500px] aspect-[650/220] h-auto select-none"
                          >
                            <line x1={pad} y1={pad} x2={chartWidth - pad} y2={pad} stroke="#f1f5f9" strokeWidth="1" />
                            <line x1={pad} y1={chartHeight / 2} x2={chartWidth - pad} y2={chartHeight / 2} stroke="#f1f5f9" strokeWidth="1" />
                            <line x1={pad} y1={chartHeight - pad} x2={chartWidth - pad} y2={chartHeight - pad} stroke="#f1f5f9" strokeWidth="1" />

                            {trendPoints[0]?.low !== undefined && trendPoints[0]?.high !== undefined && (
                              <rect
                                x={pad}
                                y={getY(trendPoints[0].high)}
                                width={chartWidth - 2 * pad}
                                height={Math.max(2, getY(trendPoints[0].low) - getY(trendPoints[0].high))}
                                fill="#eff6ff"
                                opacity="0.85"
                              />
                            )}

                            {trendPoints.length > 1 && (
                              <polyline
                                fill="none"
                                stroke="#2563eb"
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                points={trendPoints
                                  .map((p, idx) => `${getX(idx)},${getY(p.value)}`)
                                  .join(' ')}
                              />
                            )}

                            {trendPoints.map((p, idx) => {
                              const cx = getX(idx);
                              const cy = getY(p.value);
                              const isHigh = p.flag === 'high' || p.flag === 'critical_high';
                              const isLow = p.flag === 'low' || p.flag === 'critical_low';

                              return (
                                <g key={idx}>
                                  <circle
                                    cx={cx}
                                    cy={cy}
                                    r="6"
                                    fill={isHigh ? '#dc2626' : isLow ? '#2563eb' : '#0f172a'}
                                    stroke="#ffffff"
                                    strokeWidth="2"
                                  />
                                  <text
                                    x={cx}
                                    y={cy - 12}
                                    textAnchor="middle"
                                    className="text-[11px] font-bold fill-slate-900 font-mono"
                                  >
                                    {p.value} {isHigh ? '↑' : isLow ? '↓' : ''}
                                  </text>
                                  <text
                                    x={cx}
                                    y={chartHeight - 12}
                                    textAnchor="middle"
                                    className="text-[10px] fill-slate-500 font-medium"
                                  >
                                    {p.displayDate}
                                  </text>
                                </g>
                              );
                            })}
                          </svg>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Compact Cumulative Flow Sheet (Ordered Tests Only — Folded Panels, Newest to Oldest Columns) */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">
                      ملخص المقارنة لجميع زيارات المريض (مرتب من الأجدد للأقدم)
                    </h3>
                    <p className="text-xs text-slate-500">
                      يظهر فقط التحاليل المطلوبة للمريض — البروفايلات مثل CBC مجمّعة في صف واحد (اضغط للتفاصيل)
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-900 text-white uppercase font-semibold border-b border-slate-800">
                      <tr className="divide-x divide-slate-700">
                        <th className="py-2.5 px-4 min-w-[200px]">Test / التحليل</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Reference Range</th>
                        {ordersNewestFirst.map((ord, idx) => (
                          <th key={ord.id} className="py-2.5 px-3 text-center whitespace-nowrap">
                            <div>
                              {new Date(ord.createdAt).toLocaleDateString('en-GB', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })}
                              {idx === 0 && (
                                <span className="ml-1 px-1.5 py-0.2 rounded bg-blue-600 text-[9px]">
                                  Latest
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] font-mono text-blue-300 font-bold lowercase">
                              {ord.orderNumber}
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-slate-700">
                      {historyItems.map((item) => (
                        <tr
                          key={item.key}
                          onClick={() => setSelectedItemKey(item.key)}
                          className={`transition cursor-pointer divide-x divide-slate-100 ${
                            activeItem?.key === item.key
                              ? 'bg-blue-50/70'
                              : 'hover:bg-slate-50/90'
                          }`}
                        >
                          <td className="py-2.5 px-4 font-semibold text-slate-900">
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <div className="font-bold">{item.title}</div>
                                {item.nameAr && (
                                  <div className="text-[11px] text-slate-500 font-arabic">
                                    {item.nameAr}
                                  </div>
                                )}
                              </div>
                              {item.kind !== 'single' && (
                                <span className="px-2 py-0.5 rounded-pill bg-slate-100 text-slate-700 border border-slate-300 text-[10px] font-bold shrink-0">
                                  Panel ({item.panelTests.length})
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-slate-500 font-mono whitespace-nowrap">
                            {item.kind === 'single' ? item.referenceText || '—' : 'Profile / Panel'}
                          </td>
                          {ordersNewestFirst.map((ord) => {
                            if (!item.orderIds.has(ord.id)) {
                              return (
                                <td key={ord.id} className="py-2.5 px-3 text-center text-slate-300">
                                  —
                                </td>
                              );
                            }

                            if (item.kind === 'single') {
                              const codeUpper = String(item.testDefinition?.code || '').toUpperCase();
                              const res = ord.testResults.find(
                                (r) => String(r.testDefinition?.code || '').toUpperCase() === codeUpper
                              );
                              if (!res || !hasEnteredResultValue(res.resultValue)) {
                                return (
                                  <td key={ord.id} className="py-2.5 px-3 text-center text-[11px] text-slate-400">
                                    Pending
                                  </td>
                                );
                              }
                              return (
                                <td key={ord.id} className="py-2.5 px-3 text-center font-bold font-mono whitespace-nowrap">
                                  <span
                                    className={`inline-block px-1.5 py-0.5 rounded text-xs ${
                                      res.flag?.includes('critical')
                                        ? 'bg-red-600 text-white'
                                        : res.flag === 'high'
                                        ? 'bg-rose-50 text-rose-700'
                                        : res.flag === 'low'
                                        ? 'bg-blue-50 text-blue-700'
                                        : 'text-slate-900'
                                    }`}
                                  >
                                    {res.resultValue}{' '}
                                    {res.flag === 'high' ? '↑' : res.flag === 'low' ? '↓' : ''}
                                  </span>
                                </td>
                              );
                            }

                            const summary = summarizePanelResultForOrder(item, ord);
                            return (
                              <td key={ord.id} className="py-2.5 px-3 text-center max-w-[220px]">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded text-[11px] font-mono font-semibold truncate max-w-full ${
                                    !summary.hasResult
                                      ? 'text-slate-400'
                                      : summary.flag === 'critical'
                                      ? 'bg-red-600 text-white'
                                      : summary.flag === 'high'
                                      ? 'bg-rose-50 text-rose-700'
                                      : summary.flag === 'low'
                                      ? 'bg-blue-50 text-blue-700'
                                      : 'bg-slate-100 text-slate-800'
                                  }`}
                                  title={summary.text}
                                >
                                  {summary.text}
                                </span>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: ORDERS TIMELINE */}
      {activeTab === 'timeline' && (
        <div className="space-y-4">
          {ordersNewestFirst.map((ord) => {
            const badgeLabels: string[] = [];
            const seenBadges = new Set<string>();
            for (const ot of ord.orderTests || []) {
              const label = ot.testDefinition?.name || ot.category.name;
              if (!seenBadges.has(label)) {
                seenBadges.add(label);
                badgeLabels.push(label);
              }
            }
            return (
            <div
              key={ord.id}
              className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <span className="font-mono font-bold text-blue-700 text-base">{ord.orderNumber}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize whitespace-nowrap shrink-0 ${
                      ord.status === 'verified'
                        ? 'bg-blue-600 text-white'
                        : ord.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : ord.status === 'in_progress'
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {ord.status}
                  </span>
                  <span className="text-xs text-slate-400">
                    {new Date(ord.createdAt).toLocaleDateString('en-GB', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 text-xs text-slate-600 pt-1">
                  {badgeLabels.map((lbl, idx) => (
                    <span
                      key={idx}
                      className="bg-slate-50 border border-slate-200 px-2 py-0.5 rounded text-slate-700 font-medium whitespace-nowrap max-w-[230px] truncate"
                      title={lbl}
                    >
                      {lbl}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 sm:gap-4 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                <div className="md:text-right">
                  <div className="font-bold text-slate-900 text-sm whitespace-nowrap">{ord.totalAmount} EGP</div>
                  <div className="text-[11px] text-slate-400 capitalize">{ord.paymentStatus}</div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <motion.div whileTap={{ scale: 0.98 }} transition={{ duration: 0.14 }}>
                    <Link
                      href={`/workstation/${ord.id}`}
                      className="min-h-[40px] sm:min-h-[34px] inline-flex items-center px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      Workstation
                    </Link>
                  </motion.div>
                  <motion.div whileTap={{ scale: 0.98 }} transition={{ duration: 0.14 }}>
                    <Link
                      href={`/reports/${ord.id}`}
                      className="min-h-[40px] sm:min-h-[34px] inline-flex items-center px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      Medical Report
                    </Link>
                  </motion.div>
                  <motion.div whileTap={{ scale: 0.98 }} transition={{ duration: 0.14 }}>
                    <Link
                      href={`/barcode/${ord.id}`}
                      className="min-h-[40px] sm:min-h-[34px] inline-flex items-center px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      Barcodes
                    </Link>
                  </motion.div>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: MICROBIOLOGY & CULTURES */}
      {activeTab === 'cultures' && (
        <div className="space-y-4">
          {ordersNewestFirst.filter((o) => o.cultureResults && o.cultureResults.length > 0).length === 0 ? (
            <div className="bg-white p-8 sm:p-12 text-center text-slate-400 rounded-xl border border-slate-200">
              No culture or antibiogram records found for this patient.
            </div>
          ) : (
            ordersNewestFirst.map((ord) =>
              ord.cultureResults.map((c) => (
                <div key={c.id} className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                  <div className="flex flex-wrap justify-between items-center gap-2 border-b pb-2">
                    <span className="font-mono font-bold text-blue-700">{ord.orderNumber}</span>
                    <span className="text-xs text-slate-500">
                      {new Date(ord.createdAt).toLocaleDateString('en-GB')}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 block">Specimen:</span>
                      <strong className="text-slate-800">{c.specimenType}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Isolated Organism:</span>
                      <strong className="text-blue-700 text-sm">{c.organism}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Colony Count:</span>
                      <strong>{c.colonyCount || 'Not specified'}</strong>
                    </div>
                  </div>
                  <div className="pt-2 text-right">
                    <Link
                      href={`/reports/${ord.id}`}
                      className="inline-flex items-center min-h-[36px] text-xs font-bold text-blue-600 hover:underline"
                    >
                      View Full Antibiogram in Report →
                    </Link>
                  </div>
                </div>
              ))
            )
          )}
        </div>
      )}
      {/* Edit Patient Modal */}
      <MotionModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        className="glass-popover-solid rounded-2xl max-w-lg w-full p-4 sm:p-6 shadow-2xl border border-slate-200 space-y-4 no-print"
      >
            <div className="flex justify-between items-center gap-3 border-b pb-3">
              <div className="min-w-0">
                <h3 className="font-bold text-base sm:text-lg text-slate-800">تعديل بيانات المريض / نقل لقسم آخر</h3>
                <p className="text-xs text-slate-500 truncate">{patient.nameAr || patient.name} ({patient.patientCode})</p>
              </div>
              <motion.button
                type="button"
                aria-label="Close"
                whileTap={{ scale: 0.95 }}
                transition={{ duration: 0.14 }}
                onClick={() => setShowEditModal(false)}
                className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 text-2xl font-bold leading-none transition-colors"
              >
                ×
              </motion.button>
            </div>

            <form onSubmit={handleSavePatient} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  القسم الطبي المحول منه (Department)
                </label>
                <input
                  type="text"
                  placeholder="مثال: العناية المركزة / الطوارئ / الباطنة"
                  value={editDept}
                  onChange={(e) => setEditDept(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  الرقم التأميني (Insurance Number)
                </label>
                <input
                  type="text"
                  placeholder="INS-..."
                  value={editInsurance}
                  onChange={(e) => setEditInsurance(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  رقم الهاتف / الموبايل
                </label>
                <input
                  type="text"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ملاحظات سريرية أو تشخيص
                </label>
                <input
                  type="text"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-3 border-t">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  onClick={() => setShowEditModal(false)}
                  className="min-h-[44px] sm:min-h-[38px] px-4 py-2 border rounded-lg text-xs text-slate-600 hover:bg-slate-50 font-medium transition-colors"
                >
                  إلغاء
                </motion.button>
                <motion.button
                  type="submit"
                  disabled={savingPatient}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  className="ds-btn-primary min-h-[44px] sm:min-h-[38px] px-5 py-2 rounded-lg text-xs font-bold cursor-pointer"
                >
                  {savingPatient ? 'جاري الحفظ...' : 'حفظ التعديلات'}
                </motion.button>
              </div>
            </form>
      </MotionModal>

      {/* Lab ID Follow-Up Barcode Card Modal */}
      <FollowUpCardModal
        patient={showFollowUpCardModal ? patient : null}
        onClose={() => setShowFollowUpCardModal(false)}
      />
    </div>
  );
}
