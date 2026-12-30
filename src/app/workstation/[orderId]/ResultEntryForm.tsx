'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardList,
  Cloud,
  Eye,
  FileSpreadsheet,
  History,
  Microscope,
  Pencil,
  Printer,
  Save,
  Siren,
  Tag,
  UserCog,
  X,
  XCircle,
} from 'lucide-react';
import { springSmooth } from '@/components/ui/Motion';
import { handleForceArabicKeyDown, mapEnKeysToAr } from '@/lib/keyboardLayout';
import RealLabUrineForm from './components/RealLabUrineForm';
import RealLabStoolForm from './components/RealLabStoolForm';
import RealLabCbcForm from './components/RealLabCbcForm';
import AddOrderTestsModal from '@/components/AddOrderTestsModal';
import ReferenceRangeModal from '@/components/ReferenceRangeModal';
import CombinedReportModal, { type CombinedReportCategoryGroup } from '@/components/CombinedReportModal';
import WheelSelect from '@/components/ui/WheelSelect';
import QualitativeComboInput, {
  COMBO_ELIGIBLE_CATEGORIES,
} from '@/components/QualitativeComboInput';
import { computeAutoCalculations } from '@/lib/autoCalculations';
import {
  evaluateResultFlag,
  selectMatchingReferenceRange,
} from '@/lib/referenceRangeHelper';
import {
  hasEnteredResultValue,
  isResultPrinted,
  summarizeOrderPrintState,
} from '@/lib/reportHelpers';
import {
  parseOrderReportConfig,
  type OrderReportConfig,
} from '@/lib/reportAppearance';
import {
  getPatientAgeDisplayEn,
  getPatientAgeInputParts,
} from '@/lib/ageHelper';

interface SavedResultPrintMeta {
  resultValue: string;
  printedAt: string | null;
  printedValue: string | null;
}

function buildSavedMetaMap(testResults: any[]): Record<string, SavedResultPrintMeta> {
  const map: Record<string, SavedResultPrintMeta> = {};
  for (const r of testResults || []) {
    if (!r?.testDefinitionId) continue;
    map[r.testDefinitionId] = {
      resultValue: r.resultValue ?? '',
      printedAt: r.printedAt
        ? typeof r.printedAt === 'string'
          ? r.printedAt
          : r.printedAt.toISOString()
        : null,
      printedValue: r.printedValue ?? null,
    };
  }
  return map;
}

const FOLDED_OVERVIEW_CATEGORIES = new Set([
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

interface OverviewRow {
  key: string;
  categoryId: string;
  categoryCode: string;
  primaryTestId?: string;
  label: string;
  subLabel?: string | null;
  resultText: string;
  statusFlag: 'critical' | 'high' | 'low' | 'normal' | '';
  isFinished: boolean;
  isVerified: boolean;
  isPrintedInDb: boolean;
  testIds: string[];
  enteredTestIds: string[];
  isCulture?: boolean;
  cultureCode?: string;
}

export default function ResultEntryForm({
  order: initialOrder,
  embedded = false,
  fillHeight = false,
  defaultViewMode = 'summary',
  onSavedCallback,
}: {
  order: any;
  embedded?: boolean;
  fillHeight?: boolean;
  defaultViewMode?: 'summary' | 'expanded';
  onSavedCallback?: (savedOrderId?: string) => void;
}) {
  const router = useRouter();
  const [order, setOrder] = useState<any>(initialOrder);
  const [selectedOverviewKey, setSelectedOverviewKey] = useState<string | null>(null);

  // Language settings: Show Arabic vs Pure English
  const [showArabicNames, setShowArabicNames] = useState(true);
  const [ptControlDefault, setPtControlDefault] = useState<number>(13);
  const [ptIsiDefault, setPtIsiDefault] = useState<number>(1.0);
  const [calcNotes, setCalcNotes] = useState<Record<string, string>>({});
  const [viewMode, setViewMode] = useState<'summary' | 'expanded'>(defaultViewMode);
  const [focusedCategoryId, setFocusedCategoryId] = useState<string | null>(null);
  const [focusedTestId, setFocusedTestId] = useState<string | null>(null);
  const [profileShowAll, setProfileShowAll] = useState<boolean>(false);
  const [enabledExtraTestIds, setEnabledExtraTestIds] = useState<Set<string>>(() => new Set());
  const [verifiedTestIds, setVerifiedTestIds] = useState<Set<string>>(
    () =>
      new Set(
        (initialOrder.testResults || [])
          .filter((r: any) => Boolean(r?.verifiedAt) && r?.testDefinitionId)
          .map((r: any) => String(r.testDefinitionId))
      )
  );
  const [printSelectedIds, setPrintSelectedIds] = useState<Set<string>>(() => {
    const s = new Set<string>();
    (initialOrder.orderTests || []).forEach((ot: any) => {
      if (ot.testDefinitionId) s.add(String(ot.testDefinitionId));
      else (ot.category?.tests || []).forEach((t: any) => s.add(String(t.id)));
    });
    return s;
  });
  const [savingOrderAction, setSavingOrderAction] = useState(false);
  const [showPatientModal, setShowPatientModal] = useState(false);
  const initialAgeParts = getPatientAgeInputParts(initialOrder.patient);
  const [patientDraft, setPatientDraft] = useState({
    name: initialOrder.patient?.name || '',
    nameAr: initialOrder.patient?.nameAr || '',
    department: initialOrder.patient?.department || '',
    gender: initialOrder.patient?.gender || 'male',
    ageValue: initialAgeParts.ageValueStr,
    ageUnit: initialAgeParts.ageUnit,
    phone: initialOrder.patient?.phone || '',
    insuranceNumber: initialOrder.patient?.insuranceNumber || '',
  });
  const [savingPatient, setSavingPatient] = useState(false);
  const [cbcViewMode, setCbcViewMode] = useState<'reallab' | 'table'>('reallab');
  const [reportConfig, setReportConfig] = useState<OrderReportConfig>(() =>
    parseOrderReportConfig(initialOrder.reportConfigJson)
  );
  const [verifiedCulture, setVerifiedCulture] = useState<boolean>(() =>
    Boolean(parseOrderReportConfig(initialOrder.reportConfigJson).cultureVerified)
  );
  const [showCombinedModal, setShowCombinedModal] = useState(false);
  const [submittingCombined, setSubmittingCombined] = useState(false);
  const [culturePrintSelected, setCulturePrintSelected] = useState<boolean>(true);

  // Build initial values map from existing saved results or RealLab defaults
  const buildInitialMap = (ord: any, ctrlDef: number) => {
    const map: Record<string, { value: string; flag: string; comment: string }> = {};
    (ord.orderTests || []).forEach((ot: any) => {
      const cat = ot.category;
      if (!cat) return;
      const testsToAdd = ot.testDefinitionId
        ? (cat.tests || []).filter((t: any) => t.id === ot.testDefinitionId)
        : cat.tests || [];

      const catHasSavedResults = testsToAdd.some((t: any) =>
        (ord.testResults || []).some(
          (r: any) => r.testDefinitionId === t.id && hasEnteredResultValue(r.resultValue)
        )
      );
      const isUrineAutoInit = cat.code === 'URINE' && !catHasSavedResults;

      testsToAdd.forEach((t: any) => {
        const existing = (ord.testResults || []).find(
          (r: any) => r.testDefinitionId === t.id
        );
        let autoDef = isUrineAutoInit && t.defaultValues ? t.defaultValues : '';
        if (!existing && String(t.code).toUpperCase() === 'PT_CONTROL') {
          autoDef = String(t.defaultValues || ctrlDef || 13);
        }
        map[t.id] = {
          value: existing ? existing.resultValue : autoDef,
          flag: existing ? existing.flag : 'normal',
          comment: existing ? existing.comment || '' : '',
        };
      });
    });
    (ord.testResults || []).forEach((r: any) => {
      if (r.testDefinitionId && !map[r.testDefinitionId]) {
        map[r.testDefinitionId] = {
          value: r.resultValue || '',
          flag: r.flag || 'normal',
          comment: r.comment || '',
        };
      }
    });
    return map;
  };

  // Group order tests by category so only requested tests are presented
  const categoryMap = new Map<string, { category: any; tests: any[] }>();

  (order.orderTests || []).forEach((ot: any) => {
    const cat = ot.category;
    if (!cat) return;
    if (!categoryMap.has(cat.id)) {
      categoryMap.set(cat.id, { category: cat, tests: [] });
    }
    const entry = categoryMap.get(cat.id)!;
    const testsToAdd = ot.testDefinitionId
      ? (cat.tests || []).filter((t: any) => t.id === ot.testDefinitionId)
      : cat.tests || [];

    testsToAdd.forEach((t: any) => {
      if (!entry.tests.some((et) => et.id === t.id)) {
        entry.tests.push(t);
      }
    });
  });

  const [results, setResultsState] = useState<
    Record<string, { value: string; flag: string; comment: string }>
  >(() => buildInitialMap(initialOrder, 13));
  const resultsRef = useRef<Record<string, { value: string; flag: string; comment: string }>>(results);
  const setResults: React.Dispatch<
    React.SetStateAction<Record<string, { value: string; flag: string; comment: string }>>
  > = (updater) => {
    const next = typeof updater === 'function' ? updater(resultsRef.current) : updater;
    resultsRef.current = next;
    setResultsState(next);
  };
  const prevOrderIdRef = useRef<string>(initialOrder.id);
  const [urineViewMode, setUrineViewMode] = useState<'reallab' | 'table'>('reallab');
  const [stoolViewMode, setStoolViewMode] = useState<'reallab' | 'table'>('reallab');
  const [savedResultsMeta, setSavedResultsMeta] = useState<
    Record<string, SavedResultPrintMeta>
  >(() => buildSavedMetaMap(initialOrder.testResults));
  const [printState, setPrintState] = useState(() => summarizeOrderPrintState(initialOrder));
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const isDifferentOrder = prevOrderIdRef.current !== initialOrder.id;
    prevOrderIdRef.current = initialOrder.id;
    setOrder(initialOrder);
    setSavedResultsMeta(buildSavedMetaMap(initialOrder.testResults));
    setPrintState(summarizeOrderPrintState(initialOrder));
    setReportConfig(parseOrderReportConfig(initialOrder.reportConfigJson));
    setVerifiedTestIds(
      new Set(
        (initialOrder.testResults || [])
          .filter((r: any) => Boolean(r?.verifiedAt) && r?.testDefinitionId)
          .map((r: any) => String(r.testDefinitionId))
      )
    );
    const nextPrint = new Set<string>();
    (initialOrder.orderTests || []).forEach((ot: any) => {
      if (ot.testDefinitionId) nextPrint.add(String(ot.testDefinitionId));
      else (ot.category?.tests || []).forEach((t: any) => nextPrint.add(String(t.id)));
    });
    setPrintSelectedIds(nextPrint);
    const refreshedAgeParts = getPatientAgeInputParts(initialOrder.patient);
    setPatientDraft({
      name: initialOrder.patient?.name || '',
      nameAr: initialOrder.patient?.nameAr || '',
      department: initialOrder.patient?.department || '',
      gender: initialOrder.patient?.gender || 'male',
      ageValue: refreshedAgeParts.ageValueStr,
      ageUnit: refreshedAgeParts.ageUnit,
      phone: initialOrder.patient?.phone || '',
      insuranceNumber: initialOrder.patient?.insuranceNumber || '',
    });
    if (isDifferentOrder) {
      setFocusedCategoryId(null);
      setFocusedTestId(null);
      setEnabledExtraTestIds(new Set());
      setResults(buildInitialMap(initialOrder, ptControlDefault));
    } else {
      // Same order updated after save/modify: preserve unsaved in-progress entries while seeding any newly saved/added tests
      setResults((prev) => {
        const fresh = buildInitialMap(initialOrder, ptControlDefault);
        const merged = { ...fresh };
        for (const [id, entry] of Object.entries(prev)) {
          if (hasEnteredResultValue(entry?.value)) {
            merged[id] = entry;
          }
        }
        return merged;
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialOrder]);

  useEffect(() => {
    setViewMode(defaultViewMode);
  }, [defaultViewMode]);

  // Modify tests modal state (Add / Delete)
  const [showModifyModal, setShowModifyModal] = useState(false);
  // In-place Reference Range editor modal (double-click any normal range)
  const [editingRefTest, setEditingRefTest] = useState<any | null>(null);

  // Load lab settings (Arabic vs English, Workstation default entry view, PT Control & ISI defaults)
  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await fetch('/api/settings');
        const settings = await res.json();
        if (Array.isArray(settings)) {
          const sMap: Record<string, string> = {};
          settings.forEach((s: any) => (sMap[s.key] = s.value));
          setShowArabicNames(sMap['show_arabic_test_names'] !== 'false');
          setProfileShowAll(sMap['workstation_profile_scope'] === 'full');
          if (sMap['workstation_entry_view'] === 'expanded' || sMap['workstation_entry_view'] === 'summary') {
            setViewMode(sMap['workstation_entry_view']);
          }

          const ctrl = parseFloat(sMap['pt_control_default'] || '13');
          if (Number.isFinite(ctrl) && ctrl > 0) {
            setPtControlDefault(ctrl);
            // If PT_CONTROL has no saved DB value yet and still equals fallback/empty, apply configured default
            setResults((prev) => {
              const allOrderTests = Array.from(categoryMap.values()).flatMap((g) => g.tests);
              const ptCtrlTest = allOrderTests.find(
                (t: any) => String(t.code).toUpperCase() === 'PT_CONTROL'
              );
              if (!ptCtrlTest) return prev;
              const saved = (order.testResults || []).find(
                (r: any) => r.testDefinitionId === ptCtrlTest.id
              );
              if (!saved && (!prev[ptCtrlTest.id]?.value || prev[ptCtrlTest.id]?.value === '13')) {
                return {
                  ...prev,
                  [ptCtrlTest.id]: {
                    value: String(ctrl),
                    flag: 'normal',
                    comment: prev[ptCtrlTest.id]?.comment || '',
                  },
                };
              }
              return prev;
            });
          }
          const isi = parseFloat(sMap['pt_isi_default'] || '1.0');
          if (Number.isFinite(isi) && isi > 0) {
            setPtIsiDefault(isi);
          }
        }
      } catch (e) {
        console.error('Failed to load settings:', e);
      }
    }
    loadSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const exitFocusedProfile = () => {
    setFocusedCategoryId(null);
    setFocusedTestId(null);
  };

  // Capture-phase Escape handler so ResultEntryForm consumes Escape before GlobalShortcuts can navigate away
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingRefTest) {
          e.preventDefault();
          e.stopPropagation();
          setEditingRefTest(null);
          return;
        }
        if (showModifyModal || showPatientModal || showCombinedModal) {
          e.preventDefault();
          e.stopPropagation();
          setShowModifyModal(false);
          setShowPatientModal(false);
          setShowCombinedModal(false);
          return;
        }
        if (focusedCategoryId) {
          e.preventDefault();
          e.stopPropagation();
          exitFocusedProfile();
        }
      }
    };
    window.addEventListener('keydown', handleGlobalKey, { capture: true });
    return () => window.removeEventListener('keydown', handleGlobalKey, { capture: true });
  }, [editingRefTest, showModifyModal, showPatientModal, showCombinedModal, focusedCategoryId]);

  // Jump to next active visible result input on Enter key; on last active field inside Profile Drill-Down, auto-save & return to same patient's Overview
  const handleKeyDownEnter = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const currentEl = e.currentTarget as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
      const currentInactiveContainer = currentEl.closest('[data-entry-active="0"]');
      const allFields = Array.from(
        document.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
          '.result-entry-input'
        )
      ).filter((el) => {
        if (el.disabled || el.offsetParent === null) return false;
        // Skip unchecked sibling rows in a profile unless the user is currently typing inside one
        if (!currentInactiveContainer && el.closest('[data-entry-active="0"]')) {
          return false;
        }
        return true;
      });
      const currentIndex = allFields.indexOf(currentEl);
      if (currentIndex >= 0 && currentIndex < allFields.length - 1) {
        allFields[currentIndex + 1].focus();
        if ('select' in allFields[currentIndex + 1]) {
          (allFields[currentIndex + 1] as HTMLInputElement).select?.();
        }
      } else if (focusedCategoryId && (currentIndex === allFields.length - 1 || currentIndex === -1)) {
        void handleSave(true);
      }
    }
  };

  const openModifyModal = () => {
    setShowModifyModal(true);
  };

  const handleOrderTestsUpdated = (updatedOrder: any) => {
    setOrder(updatedOrder);
    // Merge newly added tests into current results without wiping unsaved edits
    setResults((prev) => {
      const defaultsForUpdated = buildInitialMap(updatedOrder, ptControlDefault);
      const merged: Record<string, { value: string; flag: string; comment: string }> = {
        ...defaultsForUpdated,
      };
      for (const [id, val] of Object.entries(prev)) {
        if (merged[id] !== undefined) {
          merged[id] = val;
        }
      }
      return merged;
    });
    onSavedCallback?.(order.id);
    if (!embedded) {
      router.refresh();
    }
  };

  // Evaluate normal/high/low/critical flag based on age + gender reference range
  const calculateFlag = (test: any, valStr: string) =>
    evaluateResultFlag(
      test,
      valStr,
      order.patient.gender,
      order.patient.ageYears,
      order.patient.ageValue,
      order.patient.ageUnit
    );

  const handleValueChange = (test: any, val: string, overrideIsi?: number) => {
    const mapTests = Array.from(categoryMap.values()).flatMap((g) => g.tests);
    const fullFocusedTests =
      focusedCategoryId
        ? Array.from(categoryMap.values()).find((g) => g.category.id === focusedCategoryId)?.category?.tests || []
        : [];
    const allAvailableMap = new Map<string, any>();
    for (const t of [...mapTests, ...fullFocusedTests]) {
      if (t?.id) allAvailableMap.set(t.id, t);
    }
    const allOrderTests = Array.from(allAvailableMap.values());
    const testByCode = new Map<string, any>();
    for (const t of allOrderTests) {
      testByCode.set(String(t.code).toUpperCase(), t);
    }

    setResults((prev) => {
      const next = {
        ...prev,
        [test.id]: {
          ...prev[test.id],
          value: val,
          flag: calculateFlag(test, val),
        },
      };

      const valuesByCode: Record<string, string> = {};
      const availableCodes = new Set<string>();
      for (const t of allOrderTests) {
        const c = String(t.code).toUpperCase();
        availableCodes.add(c);
        valuesByCode[c] = next[t.id]?.value ?? '';
      }

      const { updates, notes } = computeAutoCalculations(
        test.code,
        valuesByCode,
        availableCodes,
        {
          patientGender: order.patient.gender,
          patientAgeYears: order.patient.ageYears,
          ptControlDefault,
          ptIsiDefault: overrideIsi ?? ptIsiDefault,
        }
      );

      for (const [targetCode, computedVal] of Object.entries(updates)) {
        const targetTest = testByCode.get(targetCode);
        if (targetTest) {
          next[targetTest.id] = {
            ...next[targetTest.id],
            value: computedVal,
            flag: calculateFlag(targetTest, computedVal),
            comment: next[targetTest.id]?.comment || '',
          };
        }
      }

      if (Object.keys(notes).length > 0) {
        setCalcNotes((prevNotes) => ({ ...prevNotes, ...notes }));
      } else {
        setCalcNotes((prevNotes) => {
          if (Object.keys(prevNotes).length === 0) return prevNotes;
          const copy = { ...prevNotes };
          if (test.code.toUpperCase() === 'TRIG') delete copy.LDL;
          if (test.code.toUpperCase() === 'CREAT') delete copy.EGFR;
          return copy;
        });
      }

      return next;
    });
  };

  // Quick pre-fill all tests in a category with default normal values
  const handlePreFillCategory = (category: any) => {
    const updated = { ...results };
    category.tests.forEach((t: any) => {
      if (t.defaultValues !== null && t.defaultValues !== undefined && t.defaultValues !== '') {
        updated[t.id] = { value: t.defaultValues, flag: 'normal', comment: updated[t.id]?.comment || '' };
      } else if (t.resultType === 'select' && t.selectOptions) {
        try {
          const opts = JSON.parse(t.selectOptions);
          if (Array.isArray(opts) && opts[0]) {
            updated[t.id] = { value: opts[0], flag: 'normal', comment: updated[t.id]?.comment || '' };
          }
        } catch {}
      } else if (t.resultType === 'numeric') {
        const range = selectMatchingReferenceRange(
          t.referenceRanges,
          order.patient.gender,
          order.patient.ageYears,
          order.patient.ageValue,
          order.patient.ageUnit
        );
        if (range && range.lowValue !== null && range.lowValue !== undefined && range.highValue !== null && range.highValue !== undefined) {
          const mid = ((range.lowValue + range.highValue) / 2).toFixed(1);
          updated[t.id] = { value: String(mid), flag: 'normal', comment: updated[t.id]?.comment || '' };
        }
      }
    });
    setResults(updated);
  };

  const hasDirtyResults = () => {
    const currentResults = resultsRef.current || results;
    return Object.entries(currentResults).some(([id, data]) => {
      const cur = String(data?.value ?? '').trim();
      const prev = savedResultsMeta[id];
      if (!cur) return Boolean(prev && String(prev.resultValue || '').trim() !== '');
      return !prev || String(prev.resultValue ?? '').trim() !== cur;
    });
  };

  const persistCurrentResultsToApi = async () => {
    const currentResults = resultsRef.current || results;
    const payload = Object.entries(currentResults).map(([testDefinitionId, data]) => {
      const strVal = String(data.value ?? '').trim();
      let parsedNumeric: number | null = null;
      if (/^-?\d+(\.\d+)?$/.test(strVal)) {
        parsedNumeric = parseFloat(strVal);
      } else {
        const comboNumMatch = strVal.match(/\((\d+(?:\.\d+)?)\)$/);
        if (comboNumMatch) {
          parsedNumeric = parseFloat(comboNumMatch[1]);
        }
      }
      return {
        testDefinitionId,
        resultValue: data.value,
        numericValue: parsedNumeric,
        flag: data.flag,
        comment: data.comment,
      };
    });

    const res = await fetch('/api/results', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: order.id,
        results: payload,
      }),
    });

    if (reportConfig.pairedGlucoseUrine) {
      await fetch(`/api/reports/${encodeURIComponent(order.id)}/config`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reportConfig),
      }).catch(() => {});
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error || 'تعذر حفظ النتائج');
    }

    const resData = await res.json().catch(() => ({}));
    if (resData?.printSummary) {
      setOrder((prev: any) => ({
        ...prev,
        testResults: resData.printSummary.testResults || prev.testResults,
      }));
      setSavedResultsMeta(buildSavedMetaMap(resData.printSummary.testResults || []));
      setPrintState({
        isPrinted: Boolean(resData.printSummary.isPrinted),
        reportPrintedAt: resData.printSummary.reportPrintedAt,
        reportPrintCount: resData.printSummary.reportPrintCount ?? 0,
        totalEnteredCount: resData.printSummary.totalEnteredCount ?? 0,
        printedResultsCount: resData.printSummary.printedResultsCount ?? 0,
        unprintedCount: resData.printSummary.unprintedCount ?? 0,
        hasNewUnprintedResults: Boolean(resData.printSummary.hasNewUnprintedResults),
      });
    }
    return resData;
  };

  // Save all results to backend
  const handleSave = async (returnToOverview = false) => {
    setSaving(true);
    setSaveMessage(null);
    try {
      const resData = await persistCurrentResultsToApi();
      if (resData?.driveAutoSync === 'queued') {
        setSaveMessage({
          type: 'success',
          text: 'تم حفظ النتائج بنجاح — جاري رفع التقرير PDF تلقائياً على Google Drive...',
        });
        // Poll briefly in background so the technician sees instant confirmation once Drive link is ready
        void (async () => {
          for (let attempt = 0; attempt < 8; attempt++) {
            await new Promise((r) => setTimeout(r, 2000));
            try {
              const stRes = await fetch(
                `/api/reports/${encodeURIComponent(order.id)}/share-drive`,
                { cache: 'no-store' }
              );
              if (!stRes.ok) break;
              const stData = await stRes.json();
              if (!stData.inProgress && stData.cachedShare?.webViewLink) {
                setSaveMessage({
                  type: 'success',
                  text: 'تم حفظ النتائج ورفع التقرير تلقائياً على Google Drive (رابط الواتساب جاهز)',
                });
                break;
              }
              if (!stData.inProgress && stData.lastError) {
                setSaveMessage({
                  type: 'success',
                  text: `تم حفظ النتائج بنجاح (تعذر الرفع التلقائي لـ Drive: ${stData.lastError})`,
                });
                break;
              }
            } catch {
              break;
            }
          }
        })();
      } else {
        setSaveMessage({
          type: 'success',
          text: 'Results saved successfully! / تم حفظ النتائج بنجاح',
        });
      }
      window.dispatchEvent(new CustomEvent('labwise-alerts-updated'));
      if (returnToOverview) {
        exitFocusedProfile();
      }
      if (onSavedCallback) onSavedCallback(order.id);
      if (!embedded) {
        router.refresh();
      }
    } catch (err: any) {
      setSaveMessage({ type: 'error', text: 'Failed to save: ' + (err?.message || 'Error') });
    } finally {
      setSaving(false);
    }
  };

  const isTestResultPrinted = (testId: string, currentVal: string) => {
    const saved = savedResultsMeta[testId];
    if (!saved) return false;
    return isResultPrinted({
      resultValue: currentVal,
      printedAt: saved.printedAt,
      printedValue: saved.printedValue,
    });
  };

  const renderPrintMark = (testId: string, currentVal: string) => {
    if (!hasEnteredResultValue(currentVal)) return null;
    const saved = savedResultsMeta[testId];
    if (isTestResultPrinted(testId, currentVal)) {
      const printedLabel = saved?.printedAt
        ? new Date(saved.printedAt).toLocaleString('ar-EG', {
            month: 'numeric',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })
        : '';
      return (
        <span
          title={printedLabel ? `تمت طباعة هذه النتيجة في ${printedLabel}` : 'تمت طباعة هذه النتيجة'}
          dir="rtl"
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap shrink-0"
        >
          <Check className="w-3 h-3 shrink-0" strokeWidth={2.5} />
          <span>مطبوع</span>
        </span>
      );
    }

    if (printState.isPrinted) {
      return (
        <span
          title="نتيجة جديدة أو معدلة لم تُطبع في آخر تقرير مطبوع"
          dir="rtl"
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap shrink-0"
        >
          <span>●</span>
          <span>جديد • لم يُطبع</span>
        </span>
      );
    }

    if (saved && saved.resultValue === currentVal) {
      return (
        <span
          title="نتيجة محفوظة ولم يُطبع تقريرها بعد"
          dir="rtl"
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap shrink-0"
        >
          <span>لم يُطبع</span>
        </span>
      );
    }

    return null;
  };

  // Check if any critical values exist in current results
  const hasCriticalResults = Object.values(results).some((r: any) =>
    r.flag && r.flag.toLowerCase().includes('critical')
  );

  // Shared helper to render the right input control (QualitativeComboInput, WheelSelect, textarea, or numeric)
  const renderResultInput = (
    test: any,
    resData: { value: string; flag: string; comment: string },
    isCritical: boolean,
    options: string[],
    categoryCode: string,
    isMobile: boolean
  ) => {
    const isComboCategory = COMBO_ELIGIBLE_CATEGORIES.has(String(categoryCode).toUpperCase());
    if (isComboCategory && options.length > 0) {
      return (
        <QualitativeComboInput
          testId={test.id}
          categoryCode={categoryCode}
          testCode={test.code}
          value={resData.value}
          options={options}
          flag={resData.flag}
          unit={test.unit}
          onChangeValue={(nextVal) => handleValueChange(test, nextVal)}
          onKeyDownEnter={handleKeyDownEnter}
        />
      );
    }

    if (test.resultType === 'select' && options.length > 0) {
      return (
        <WheelSelect
          value={resData.value}
          options={options}
          placeholderOption="-- Select / اختر --"
          onChangeValue={(nextVal) => handleValueChange(test, nextVal)}
          onKeyDown={handleKeyDownEnter}
          className={`semantic-field result-entry-input w-full ${
            isMobile ? 'min-h-[44px] py-2' : 'py-1.5'
          } text-sm text-center font-semibold border rounded-xl ${
            isCritical
              ? 'border-2 border-red-600 bg-red-50 text-red-950 font-bold focus:ring-red-500'
              : resData.flag === 'high'
              ? 'border-rose-400 bg-rose-50/70 text-rose-900 focus:ring-rose-400'
              : 'border-slate-300 bg-white text-slate-900 focus:ring-blue-500'
          }`}
        />
      );
    }

    if (test.resultType === 'text') {
      return (
        <textarea
          rows={2}
          value={resData.value}
          onKeyDown={handleKeyDownEnter}
          onChange={(e) =>
            setResults((prev) => ({
              ...prev,
              [test.id]: { ...prev[test.id], value: e.target.value },
            }))
          }
          className={`result-entry-input w-full px-3 py-1.5 text-center border border-slate-300 rounded-xl focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 ${
            isMobile ? 'text-sm' : 'text-xs'
          }`}
          placeholder="Enter observation or comment..."
        />
      );
    }

    return (
      <input
        type="text"
        dir="ltr"
        inputMode={isMobile ? 'decimal' : undefined}
        value={resData.value}
        onKeyDown={handleKeyDownEnter}
        onChange={(e) => handleValueChange(test, e.target.value)}
        placeholder="Enter value"
        className={`semantic-field result-entry-input w-full px-3.5 text-center font-mono ${
          isMobile ? 'min-h-[44px] py-2 text-base' : 'py-1.5 text-sm'
        } rounded-xl border focus:ring-2 focus:outline-none transition-[background-color,border-color,color,box-shadow,transform] duration-150 ${
          isCritical
            ? 'border-2 border-red-600 bg-red-100 text-red-950 font-black ring-2 ring-red-400 focus:ring-red-600 animate-pulse'
            : resData.flag === 'high'
            ? 'border-red-400 bg-red-50/60 text-red-900 focus:ring-red-500 font-bold'
            : resData.flag === 'low'
            ? 'border-blue-400 bg-blue-50/60 text-blue-900 focus:ring-blue-500 font-bold'
            : 'border-slate-300 bg-white text-slate-900 focus:border-blue-600 focus:ring-blue-500/20 font-semibold'
        }`}
      />
    );
  };

  useEffect(() => {
    if (!focusedCategoryId && viewMode !== 'expanded') return;
    const t = setTimeout(() => {
      const pickVisibleInput = (container: Element | null) => {
        if (!container) return null;
        const candidates = Array.from(
          container.querySelectorAll<HTMLElement>(
            'input.result-entry-input, select.result-entry-input, textarea.result-entry-input, input:not([type="checkbox"]), select, textarea'
          )
        );
        return candidates.find((el) => !el.hasAttribute('disabled') && el.offsetParent !== null) || null;
      };

      let targetEl: HTMLElement | null = null;
      if (focusedTestId) {
        const escaped =
          typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(focusedTestId) : focusedTestId;
        targetEl =
          pickVisibleInput(document.getElementById(`profile-row-${escaped}`)) ||
          pickVisibleInput(document.getElementById(`mobile-profile-row-${escaped}`));
      }
      if (!targetEl && focusedCategoryId) {
        const firstVisible = Array.from(
          document.querySelectorAll<HTMLElement>('.result-entry-input')
        ).find((el) => !el.hasAttribute('disabled') && el.offsetParent !== null && !el.closest('[data-entry-active="0"]'));
        targetEl = firstVisible || null;
      }
      if (targetEl) {
        targetEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        targetEl.focus({ preventScroll: true });
        if (targetEl instanceof HTMLInputElement && targetEl.type === 'text') {
          targetEl.select();
        }
      }
    }, 90);
    return () => clearTimeout(t);
  }, [focusedCategoryId, focusedTestId, cbcViewMode, urineViewMode, stoolViewMode, viewMode]);

  const handleReferenceRangeSaved = (updatedTest: any) => {
    if (!updatedTest?.id) return;
    setOrder((prev: any) => {
      if (!prev) return prev;
      return {
        ...prev,
        orderTests: (prev.orderTests || []).map((ot: any) => {
          const nextTestDef =
            ot.testDefinition?.id === updatedTest.id
              ? {
                  ...ot.testDefinition,
                  unit: updatedTest.unit,
                  defaultValues: updatedTest.defaultValues,
                  referenceRanges: updatedTest.referenceRanges,
                }
              : ot.testDefinition;
          const nextCatTests = ot.category?.tests
            ? ot.category.tests.map((ct: any) =>
                ct.id === updatedTest.id
                  ? {
                      ...ct,
                      unit: updatedTest.unit,
                      defaultValues: updatedTest.defaultValues,
                      referenceRanges: updatedTest.referenceRanges,
                    }
                  : ct
              )
            : ot.category?.tests;
          return {
            ...ot,
            testDefinition: nextTestDef,
            category: ot.category ? { ...ot.category, tests: nextCatTests } : ot.category,
          };
        }),
      };
    });

    // Re-evaluate live flag immediately for this test if a value is entered
    setResults((prev) => {
      const current = prev[updatedTest.id];
      if (!current || !hasEnteredResultValue(current.value)) return prev;
      return {
        ...prev,
        [updatedTest.id]: {
          ...current,
          flag: calculateFlag(updatedTest, current.value),
        },
      };
    });

    setSaveMessage({
      type: 'success',
      text: `تم تحديث المدى الطبيعي لتحليل ${updatedTest.nameAr || updatedTest.name} بنجاح`,
    });
    onSavedCallback?.(order.id);
  };

  const dailyDisplayNumber = React.useMemo(() => {
    const parts = String(order.orderNumber || '').split('-');
    const last = parts[parts.length - 1];
    const num = parseInt(last, 10);
    return Number.isNaN(num) ? order.orderNumber : `#${num}`;
  }, [order.orderNumber]);

  const allOrderedTestIds = React.useMemo(() => {
    const ids: string[] = [];
    Array.from(categoryMap.values()).forEach(({ tests }) => {
      tests.forEach((t: any) => ids.push(String(t.id)));
    });
    return ids;
  }, [order.orderTests]);

  const worstFlagOf = (flags: string[]): OverviewRow['statusFlag'] => {
    let worst: OverviewRow['statusFlag'] = '';
    for (const f of flags) {
      const low = String(f || '').toLowerCase();
      if (low.includes('critical')) return 'critical';
      if (low === 'high') worst = 'high';
      else if (low === 'low' && worst !== 'high') worst = 'low';
      else if (low === 'normal' && !worst) worst = 'normal';
    }
    return worst;
  };

  const overviewRows = React.useMemo<OverviewRow[]>(() => {
    const rows: OverviewRow[] = [];
    const sortedCats = Array.from(categoryMap.values()).sort(
      (a, b) => (a.category.sortOrder ?? 999) - (b.category.sortOrder ?? 999)
    );

    const makePanelRow = (
      key: string,
      cat: any,
      panelTests: any[],
      label: string,
      subLabel?: string | null,
      customPreview?: string
    ): OverviewRow => {
      const testIds = panelTests.map((t: any) => String(t.id));
      const entered = panelTests.filter((t: any) => hasEnteredResultValue(results[t.id]?.value));
      const enteredTestIds = entered.map((t: any) => String(t.id));
      const uCode = String(cat.code || '').toUpperCase();
      const isCulture = uCode === 'CULTURE';
      const namedCultureTests = isCulture
        ? panelTests.filter((t: any) => /^CULT_1\d{2}$/i.test(String(t.code || '')))
        : [];
      const savedCultureList = isCulture && Array.isArray(order.cultureResults) ? order.cultureResults : [];
      const hasCultureEntered = isCulture && savedCultureList.length > 0;

      // Match ordered CULT_1xx tests 1-to-1 with saved cultureResults
      let missingCultureCode: string | undefined;
      let matchedCultureCount = savedCultureList.length;
      if (isCulture && namedCultureTests.length > 1) {
        const availByCode = new Map<string, number>();
        for (const sc of savedCultureList) {
          const c = String(sc?.cultureCode || '').trim();
          if (c) availByCode.set(c, (availByCode.get(c) || 0) + 1);
        }
        matchedCultureCount = 0;
        for (const t of namedCultureTests) {
          const c = String(t.code || '').replace(/^CULT_/i, '');
          const rem = availByCode.get(c) || 0;
          if (rem > 0) {
            availByCode.set(c, rem - 1);
            matchedCultureCount += 1;
          } else if (!missingCultureCode) {
            missingCultureCode = c;
          }
        }
      }

      const allCulturesEntered = isCulture
        ? namedCultureTests.length > 1
          ? matchedCultureCount >= namedCultureTests.length
          : hasCultureEntered
        : false;
      const firstNamedCulture = namedCultureTests[0] || null;
      const detectedCultureCode = isCulture
        ? missingCultureCode ||
          savedCultureList[0]?.cultureCode ||
          (firstNamedCulture ? String(firstNamedCulture.code).replace(/^CULT_/i, '') : undefined)
        : undefined;

      let preview = customPreview || '';
      if (!preview) {
        if (isCulture) {
          if (namedCultureTests.length > 1 && !allCulturesEntered) {
            const savedText = hasCultureEntered
              ? savedCultureList
                  .map((c: any) => `${c.organism || 'Growth'}${c.specimenType ? ` (${c.specimenType})` : ''}`)
                  .join(' • ')
              : '';
            preview = savedText
              ? `${matchedCultureCount}/${namedCultureTests.length} • ${savedText}`
              : `0/${namedCultureTests.length} cultures`;
          } else {
            preview = hasCultureEntered
              ? savedCultureList
                  .map((c: any) => `${c.organism || 'Growth'}${c.specimenType ? ` (${c.specimenType})` : ''}`)
                  .join(' • ')
              : '—';
          }
        } else if (uCode === 'CBC') {
          const picked = ['HGB', 'WBC', 'PLT']
            .map((c) => {
              const found = panelTests.find((t: any) => String(t.code).toUpperCase() === c);
              if (!found || !hasEnteredResultValue(results[found.id]?.value)) return null;
              const short = c === 'HGB' ? 'Hb' : c === 'PLT' ? 'Plt' : 'WBC';
              return `${short}: ${results[found.id].value}`;
            })
            .filter(Boolean);
          preview = picked.length > 0 ? picked.join(' • ') : entered.length > 0 ? `${entered.length} parameters` : '—';
        } else if (uCode === 'ESR') {
          const parts = panelTests
            .filter((t: any) => hasEnteredResultValue(results[t.id]?.value))
            .slice(0, 2)
            .map((t: any) => `${t.code === 'ESR_1ST' ? '1st' : t.code === 'ESR_2ND' ? '2nd' : t.name}: ${results[t.id].value}`);
          preview = parts.length > 0 ? parts.join(' • ') : '—';
        } else if (uCode === 'URINE' || uCode === 'STOOL') {
          const abnormalParts = entered
            .filter((t: any) => {
              const f = String(results[t.id]?.flag || '').toLowerCase();
              return f && f !== 'normal';
            })
            .slice(0, 2)
            .map((t: any) => `${t.name}: ${results[t.id].value}`);
          preview =
            abnormalParts.length > 0
              ? abnormalParts.join(' • ')
              : entered.length > 0
              ? 'Normal / Completed'
              : '—';
        } else {
          const parts = entered
            .slice(0, 2)
            .map((t: any) => `${t.name}: ${results[t.id].value}`);
          preview = parts.length > 0 ? parts.join(' • ') : '—';
        }
      }

      const isFinished = isCulture ? allCulturesEntered : enteredTestIds.length > 0;
      const isVerified = isCulture
        ? allCulturesEntered && verifiedCulture
        : enteredTestIds.length > 0 && enteredTestIds.every((id) => verifiedTestIds.has(id));
      const isPrintedInDb =
        entered.length > 0 && entered.every((t: any) => isTestResultPrinted(t.id, results[t.id]?.value || ''));

      return {
        key,
        categoryId: cat.id,
        categoryCode: uCode,
        primaryTestId: panelTests[0]?.id,
        label,
        subLabel: showArabicNames ? subLabel : null,
        resultText: preview || '—',
        statusFlag: worstFlagOf(entered.map((t: any) => results[t.id]?.flag || '')),
        isFinished,
        isVerified,
        isPrintedInDb,
        testIds,
        enteredTestIds,
        isCulture,
        cultureCode: detectedCultureCode,
      };
    };

    for (const { category: cat, tests } of sortedCats) {
      const sortedTests = [...tests].sort((a: any, b: any) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
      const uCode = String(cat.code || '').toUpperCase();

      if (FOLDED_OVERVIEW_CATEGORIES.has(uCode)) {
        let rowLabel = cat.name;
        let rowSubLabel = cat.nameAr || null;
        if (uCode === 'CULTURE') {
          const namedCults = sortedTests.filter((t: any) => /^CULT_1\d{2}$/i.test(String(t.code || '')));
          if (namedCults.length > 0) {
            rowLabel = namedCults.map((t: any) => t.name).join(' • ');
            rowSubLabel = namedCults.map((t: any) => t.nameAr || t.name).join(' • ');
          }
        }
        rows.push(
          makePanelRow(
            `cat-${cat.id}`,
            cat,
            sortedTests,
            rowLabel,
            rowSubLabel
          )
        );
        continue;
      }

      if (uCode === 'COAG') {
        const ptTests = sortedTests.filter((t: any) => PT_PANEL_CODES.has(String(t.code || '').toUpperCase()));
        const nonPtTests = sortedTests.filter((t: any) => !PT_PANEL_CODES.has(String(t.code || '').toUpperCase()));

        if (ptTests.length > 0) {
          const findCodeVal = (code: string) => {
            const match = ptTests.find((t: any) => String(t.code || '').toUpperCase() === code);
            return match && hasEnteredResultValue(results[match.id]?.value)
              ? String(results[match.id].value).trim()
              : '';
          };
          const ptPatient = findCodeVal('PT_PATIENT');
          const inrVal = findCodeVal('INR');
          const concVal = findCodeVal('PT_CONC');
          const ptParts = [
            ptPatient ? `PT: ${ptPatient}s` : '',
            concVal ? `Conc: ${concVal}%` : '',
            inrVal ? `INR: ${inrVal}` : '',
          ].filter(Boolean);
          rows.push(
            makePanelRow(
              `pt-${cat.id}`,
              cat,
              ptTests,
              'PT (Prothrombin Time)',
              'زمن البروثرومبين والسيولة',
              ptParts.length > 0 ? ptParts.join(' • ') : '—'
            )
          );
        }

        for (const test of nonPtTests) {
          const r = results[test.id] || { value: '', flag: 'normal', comment: '' };
          const hasVal = hasEnteredResultValue(r.value);
          rows.push({
            key: `test-${test.id}`,
            categoryId: cat.id,
            categoryCode: uCode,
            primaryTestId: test.id,
            label: test.name,
            subLabel: showArabicNames ? test.nameAr : null,
            resultText: hasVal ? String(r.value) : '—',
            statusFlag: hasVal ? worstFlagOf([r.flag]) : '',
            isFinished: hasVal,
            isVerified: hasVal && verifiedTestIds.has(String(test.id)),
            isPrintedInDb: hasVal && isTestResultPrinted(test.id, r.value),
            testIds: [String(test.id)],
            enteredTestIds: hasVal ? [String(test.id)] : [],
          });
        }
        continue;
      }

      for (const test of sortedTests) {
        const r = results[test.id] || { value: '', flag: 'normal', comment: '' };
        const hasVal = hasEnteredResultValue(r.value);
        rows.push({
          key: `test-${test.id}`,
          categoryId: cat.id,
          categoryCode: uCode,
          primaryTestId: test.id,
          label: test.name,
          subLabel: showArabicNames ? test.nameAr : null,
          resultText: hasVal ? String(r.value) : '—',
          statusFlag: hasVal ? worstFlagOf([r.flag]) : '',
          isFinished: hasVal,
          isVerified: hasVal && verifiedTestIds.has(String(test.id)),
          isPrintedInDb: hasVal && isTestResultPrinted(test.id, r.value),
          testIds: [String(test.id)],
          enteredTestIds: hasVal ? [String(test.id)] : [],
        });
      }
    }

    return rows;
  }, [categoryMap, results, verifiedTestIds, verifiedCulture, order.cultureResults, savedResultsMeta, showArabicNames]);

  const handleToggleVerifyIds = async (
    targetTestIds: string[],
    nextVerified: boolean,
    opts?: { isCulture?: boolean; hasCultureEntered?: boolean; rowLabel?: string }
  ) => {
    setSaveMessage(null);
    if (opts?.isCulture) {
      if (!opts.hasCultureEntered) {
        setSaveMessage({
          type: 'error',
          text: 'يرجى إدخال نتيجة المزرعة أولاً (دبل كليك على صف المزرعة) قبل تأكيد المراجعة',
        });
        return;
      }
    } else if (targetTestIds.length === 0) {
      setSaveMessage({
        type: 'error',
        text: opts?.rowLabel
          ? `أدخل نتيجة (${opts.rowLabel}) أولاً قبل تأكيد المراجعة — اضغط دبل كليك لفتح الإدخال`
          : 'لا توجد نتائج مدخلة للمراجعة بعد',
      });
      return;
    }

    setSavingOrderAction(true);
    try {
      // Auto-save any unsaved entered results first so Verify always finds DB rows
      if (!opts?.isCulture && targetTestIds.length > 0 && hasDirtyResults()) {
        await persistCurrentResultsToApi();
      }

      const res = await fetch('/api/results/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          verified: nextVerified,
          testDefinitionIds: opts?.isCulture ? undefined : targetTestIds,
          includeCulture: Boolean(opts?.isCulture),
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveMessage({
          type: 'error',
          text: payload?.error || 'تعذر تحديث حالة المراجعة (تأكد من تسجيل الدخول بصلاحية طبيب أو فني)',
        });
        return;
      }

      if (Array.isArray(payload?.verifiedTestDefinitionIds)) {
        setVerifiedTestIds(new Set(payload.verifiedTestDefinitionIds.map(String)));
      } else if (!opts?.isCulture) {
        setVerifiedTestIds((prev) => {
          const copy = new Set(prev);
          targetTestIds.forEach((id) => {
            if (nextVerified) copy.add(String(id));
            else copy.delete(String(id));
          });
          return copy;
        });
      }

      if (typeof payload?.cultureVerified === 'boolean') {
        setVerifiedCulture(payload.cultureVerified);
        setReportConfig((prev) => ({ ...prev, cultureVerified: payload.cultureVerified }));
      }
      if (payload?.orderStatus) {
        setOrder((prev: any) => ({ ...prev, status: payload.orderStatus }));
      }
      setSaveMessage({
        type: 'success',
        text: nextVerified ? 'تم تأكيد مراجعة النتيجة بنجاح' : 'تم إلغاء حالة المراجعة',
      });
      onSavedCallback?.(order.id);
      if (!embedded) {
        router.refresh();
      }
    } catch (err: any) {
      setSaveMessage({
        type: 'error',
        text: err?.message || 'حدث خطأ أثناء تحديث المراجعة',
      });
    } finally {
      setSavingOrderAction(false);
    }
  };

  const cultureCategoryGroup = Array.from(categoryMap.values()).find(
    (g) => String(g.category?.code || '').toUpperCase() === 'CULTURE'
  );
  const hasCultureGroup = Boolean(
    cultureCategoryGroup || (order.cultureResults?.length || 0) > 0
  );
  const cultureTestIdsSet = new Set(
    (cultureCategoryGroup?.tests || []).map((t: any) => String(t.id))
  );
  const isCulturePrintSelected = hasCultureGroup ? culturePrintSelected : false;

  const togglePrintRowSelection = (row: OverviewRow) => {
    if (row.isCulture) {
      setCulturePrintSelected((prev) => !prev);
    }
    if (row.testIds.length > 0) {
      setPrintSelectedIds((prev) => {
        const next = new Set(prev);
        const allSelected = row.testIds.every((id) => next.has(id));
        row.testIds.forEach((id) => {
          if (allSelected) next.delete(id);
          else next.add(id);
        });
        return next;
      });
    }
  };

  const toggleAllPrintSelection = () => {
    const allNonCultureSelected =
      allOrderedTestIds.length > 0 && allOrderedTestIds.every((id) => printSelectedIds.has(id));
    const allSelected =
      (allOrderedTestIds.length === 0 || allNonCultureSelected) &&
      (!hasCultureGroup || culturePrintSelected);

    if (allSelected) {
      setPrintSelectedIds(new Set());
      setCulturePrintSelected(false);
    } else {
      setPrintSelectedIds(new Set(allOrderedTestIds));
      setCulturePrintSelected(true);
    }
  };

  const buildReportUrl = (opts?: {
    combined?: boolean;
    autoprint?: boolean;
    blank?: boolean;
    selectedTestIds?: string[];
    includeCulture?: boolean;
  }) => {
    const params = new URLSearchParams();
    params.set('from', embedded ? 'workstation' : 'order-workstation');
    params.set('orderId', String(order.id));
    if (opts?.blank) params.set('blank', '1');
    if (opts?.combined) params.set('combined', '1');
    if (opts?.autoprint) params.set('autoprint', '1');

    if (opts?.selectedTestIds) {
      if (opts.selectedTestIds.length === 0 && opts.includeCulture) {
        params.set('onlyCulture', '1');
        params.set('culture', '1');
      } else {
        params.set('tests', opts.selectedTestIds.join(','));
        params.set('culture', opts.includeCulture ? '1' : '0');
      }
    } else if (!opts?.combined && !opts?.blank) {
      const nonCultureIds = Array.from(printSelectedIds).filter(
        (id) => !cultureTestIdsSet.has(id)
      );
      const isPartialTests = printSelectedIds.size < allOrderedTestIds.length;
      const isPartialCulture = hasCultureGroup && !culturePrintSelected;
      if (isPartialTests || isPartialCulture) {
        if (nonCultureIds.length === 0 && isCulturePrintSelected) {
          params.set('onlyCulture', '1');
          params.set('culture', '1');
        } else {
          params.set('tests', Array.from(printSelectedIds).join(','));
          params.set('culture', isCulturePrintSelected ? '1' : '0');
        }
      }
    }
    const q = params.toString();
    return `/reports/${order.id}${q ? `?${q}` : ''}`;
  };

  const openReportWithAutoSave = async (opts?: { autoprint?: boolean }) => {
    if (
      (allOrderedTestIds.length > 0 || hasCultureGroup) &&
      printSelectedIds.size === 0 &&
      !isCulturePrintSelected
    ) {
      setSaveMessage({
        type: 'error',
        text: 'يرجى تحديد تحليل واحد على الأقل من عمود Print أو استخدام زر تقرير مجمع لاختيار التحاليل',
      });
      return;
    }
    setSavingOrderAction(true);
    try {
      if (hasDirtyResults()) {
        await persistCurrentResultsToApi();
      }
      router.push(buildReportUrl({ autoprint: opts?.autoprint }));
    } catch (err: any) {
      setSaveMessage({ type: 'error', text: err?.message || 'تعذر حفظ النتائج قبل فتح التقرير' });
    } finally {
      setSavingOrderAction(false);
    }
  };

  const handleApplyAndOpenCombinedReport = async (params: {
    selectedTestIds: string[];
    includeCulture: boolean;
    categoryOrder: string[];
    customReportTitle: string;
    customReportComment: string;
    autoprint: boolean;
  }) => {
    setSubmittingCombined(true);
    setSaveMessage(null);
    try {
      if (hasDirtyResults()) {
        await persistCurrentResultsToApi();
      }
      const nextConfig: OrderReportConfig = {
        ...reportConfig,
        categoryOrder: params.categoryOrder,
        customReportTitle: params.customReportTitle || undefined,
        customReportComment: params.customReportComment || undefined,
      };
      const cfgRes = await fetch(`/api/reports/${encodeURIComponent(order.id)}/config`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextConfig),
      });
      if (!cfgRes.ok) {
        throw new Error('تعذر حفظ إعدادات التقرير المجمع');
      }
      setReportConfig(nextConfig);
      setShowCombinedModal(false);
      router.push(
        buildReportUrl({
          combined: true,
          autoprint: params.autoprint,
          selectedTestIds: params.selectedTestIds,
          includeCulture: params.includeCulture,
        })
      );
    } catch (err: any) {
      setSaveMessage({
        type: 'error',
        text: err?.message || 'حدث خطأ أثناء تجهيز التقرير المجمع',
      });
    } finally {
      setSubmittingCombined(false);
    }
  };

  const handleSavePatientQuickEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order.patient?.id) return;
    setSavingPatient(true);
    try {
      const res = await fetch(`/api/patients/${encodeURIComponent(order.patient.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patientDraft),
      });
      if (res.ok) {
        const updated = await res.json();
        setOrder((prev: any) => ({ ...prev, patient: { ...prev.patient, ...updated } }));
        setShowPatientModal(false);
        setSaveMessage({ type: 'success', text: 'تم تحديث بيانات المريض بنجاح' });
        onSavedCallback?.(order.id);
        if (!embedded) {
          router.refresh();
        }
      }
    } finally {
      setSavingPatient(false);
    }
  };

  const openOverviewRowProfile = (row: OverviewRow) => {
    if (row.isCulture) {
      const q = new URLSearchParams({ orderId: String(order.id) });
      if (row.cultureCode) q.set('cultureCode', row.cultureCode);
      router.push(`/culture?${q.toString()}`);
    } else {
      setSelectedOverviewKey(row.key);
      setFocusedCategoryId(row.categoryId);
      setFocusedTestId(row.primaryTestId || null);
    }
  };

  const totalOverviewTests = overviewRows.length;
  const completedOverviewTests = overviewRows.filter((r) => r.isFinished).length;
  const completionPct =
    totalOverviewTests > 0
      ? Math.round((completedOverviewTests / totalOverviewTests) * 100)
      : 0;
  const isAllTestsComplete = totalOverviewTests > 0 && completedOverviewTests === totalOverviewTests;

  return (
    <div
      className={
        fillHeight
          ? 'lg:h-full flex flex-col gap-2 lg:min-h-0 lg:overflow-hidden'
          : 'space-y-3'
      }
    >
      {/* Compact Vora-Aligned Patient Header Strip (hidden on phones when page header already shows patient info) */}
      <div
        className={`${
          embedded ? 'block' : 'hidden md:block'
        } bg-white rounded-[20px] border border-[#F0F0F0] px-4 py-2.5 shadow-vora-card shrink-0`}
        dir="rtl"
      >
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center gap-3 text-xs">
          {/* Right side: Back link + Patient Name & Department (takes equal share with left side so center is dead-center) */}
          <div className="flex items-center gap-2 min-w-0 w-full justify-self-start">
            {!embedded && (
              <Link
                href={`/workstation?orderId=${order.id}`}
                className="px-3 py-1 rounded-full bg-[#F4F4F4] hover:bg-[#EEF2FF] text-[#404040] hover:text-[#2953E8] font-semibold inline-flex items-center gap-1 shrink-0 transition-colors"
              >
                <ArrowRight className="w-3 h-3" />
                <span>قائمة المرضى</span>
              </Link>
            )}
            <div className="min-w-0 flex-1 max-w-[420px] space-y-1.5">
              <div className="flex items-center gap-1.5 bg-[#F8F9FC] rounded-full px-3.5 py-1.5">
                <span className="font-semibold text-[#858585] shrink-0">الاسم:</span>
                <span className="font-bold text-sm text-[#0F0F0F] font-arabic truncate">
                  {order.patient?.nameAr || order.patient?.name}
                </span>
              </div>
              <div className="flex items-center gap-1.5 bg-[#F8F9FC] rounded-full px-3.5 py-1">
                <span className="font-semibold text-[#858585] shrink-0">القسم:</span>
                <span className="font-semibold text-[#404040] truncate">
                  {order.patient?.department || order.referralDoctor?.name || 'عيادة العبور'}
                </span>
              </div>
            </div>
          </div>

          {/* Center: Sleek, wide, low-profile Completion Progress Widget */}
          <div className="justify-self-center w-full max-w-[360px] lg:w-[320px] xl:w-[370px] rounded-2xl border border-[#E6E8EE] bg-[#F8FAFC] px-4 py-2 flex flex-col justify-center gap-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px] leading-none">
              <span className="font-semibold text-[#64748B] shrink-0">اكتمال التحاليل</span>
              <span className="font-semibold text-[#475569] whitespace-nowrap">
                <span className="font-mono font-bold text-[#0F172A]">{completedOverviewTests}</span>
                {' '}من{' '}
                <span className="font-mono font-bold text-[#0F172A]">{totalOverviewTests}</span>
                {isAllTestsComplete ? ' • مكتمل' : ' تحليل'}
              </span>
              <span
                className={`font-mono font-extrabold text-xs shrink-0 ${
                  isAllTestsComplete
                    ? 'text-[#16A34A]'
                    : completedOverviewTests > 0
                    ? 'text-[#2953E8]'
                    : 'text-[#64748B]'
                }`}
              >
                {completionPct}%
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#E2E8F0] overflow-hidden" dir="ltr">
              <div
                className={`h-full rounded-full transition-[background-color,border-color,color,box-shadow,transform] duration-300 ${
                  isAllTestsComplete
                    ? 'bg-[#22C55E]'
                    : completedOverviewTests > 0
                    ? 'bg-[#2953E8]'
                    : 'bg-[#94A3B8]'
                }`}
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </div>

          {/* Left side: Age/Gender, Lab ID, Patient Code, Insurance & Order Code */}
          <div className="justify-self-end space-y-1.5">
            <div className="flex flex-wrap items-center justify-end gap-2">
              <div className="flex items-center gap-1.5 bg-[#F8F9FC] rounded-full px-3.5 py-1.5 shrink-0">
                <span className="font-semibold text-[#858585]">العمر / النوع:</span>
                <span className="font-semibold text-[#0F0F0F] font-mono" dir="ltr">
                  {getPatientAgeDisplayEn(order.patient)} • {order.patient?.gender === 'female' ? 'Female' : 'Male'}
                </span>
              </div>

              <span className="font-mono font-bold text-xs px-3 py-1.5 rounded-full bg-[#2953E8] text-white shrink-0">
                Lab ID: {dailyDisplayNumber}
              </span>

              <span className="font-mono font-semibold text-xs px-3 py-1.5 rounded-full bg-[#EEF2FF] text-[#2953E8] shrink-0">
                {order.patient?.patientCode}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <div className="flex items-center gap-1.5 bg-[#F8F9FC] rounded-full px-3.5 py-1 shrink-0">
                <span className="font-semibold text-[#858585]">الرقم التأميني:</span>
                <span className="font-mono font-semibold text-[#0F0F0F]">
                  {order.patient?.insuranceNumber || '—'}
                </span>
              </div>

              <div className="flex items-center gap-1.5 bg-[#EEF2FF] rounded-full px-3.5 py-1 shrink-0">
                <span className="font-semibold text-[#2953E8]">الكود:</span>
                <span className="font-mono font-semibold text-[#2953E8]">{order.orderNumber}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Top Critical / Panic Values Banner */}
      <AnimatePresence>
        {hasCriticalResults && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={springSmooth}
            className="bg-red-600 text-white p-4 rounded-2xl shadow-xl border-2 border-red-700 flex items-center justify-between gap-4 animate-pulse"
          >
            <div className="flex items-center gap-3">
              <Siren className="w-7 h-7 shrink-0" strokeWidth={2} />
              <div>
                <div className="font-black text-base tracking-wide keep-white">
                  تنبيه فوري: تم رصد نتائج حرجة (Critical / Panic Values)!
                </div>
                <div className="text-xs text-red-100 mt-0.5">
                  النتائج المحددة باللون الأحمر تعتبر خطيرة سريرياً على حياة المريض. يرجى إعادة فحص العينة وإبلاغ الطبيب المعالج أو قسم الطوارئ فوراً.
                </div>
              </div>
            </div>
            <span className="bg-white text-red-700 font-mono font-black text-xs px-3 py-1.5 rounded-lg shadow-sm shrink-0 inline-flex items-center gap-1">
              <span>PANIC VALUE</span>
              <Siren className="w-3.5 h-3.5 shrink-0" strokeWidth={2.4} />
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {saveMessage && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={springSmooth}
            className={`p-3.5 rounded-2xl text-sm font-semibold shadow-sm flex items-center gap-2 ${
              saveMessage.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                : 'bg-red-50 text-red-800 border border-red-300'
            }`}
          >
            {saveMessage.type === 'success' ? (
              saveMessage.text.includes('Google Drive') ? (
                <Cloud className="w-4 h-4 shrink-0 text-emerald-700" strokeWidth={2} />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" strokeWidth={2} />
              )
            ) : (
              <XCircle className="w-4 h-4 shrink-0 text-red-700" strokeWidth={2} />
            )}
            <span>{saveMessage.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODE A: RealLab Read-Only Results Display Grid (frmResults: high-contrast rows, Double-Click to open Profile, Inner Scroll, Floating Pinned Footer) */}
      {viewMode === 'summary' && !focusedCategoryId && (
        <div
          className={
            fillHeight
              ? 'flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden'
              : 'space-y-3'
          }
        >
          <div className="flex-1 min-h-[240px] rounded-[20px] border border-[#F0F0F0] bg-white shadow-vora-card overflow-hidden flex flex-col">
            {/* Mobile Overview Cards (md:hidden) — no horizontal scroll required to read results & open profiles */}
            <div className="md:hidden divide-y divide-[#F0F0F0] bg-white">
              <div className="flex items-center justify-between px-4 py-2.5 bg-[#FEFEFE] border-b border-[#F0F0F0] text-[11px] font-semibold text-[#858585]">
                <span>Test &amp; Result (اضغط للفتح)</span>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={
                      (allOrderedTestIds.length > 0 || hasCultureGroup) &&
                      allOrderedTestIds.every((id) => printSelectedIds.has(id)) &&
                      (!hasCultureGroup || culturePrintSelected)
                    }
                    onChange={toggleAllPrintSelection}
                    className="h-4 w-4 rounded border-[#EAEAEA] text-[#2953E8] accent-[#2953E8] cursor-pointer"
                  />
                  <span>Print</span>
                </label>
              </div>
              {overviewRows.length === 0 ? (
                <div className="py-12 px-4 text-center text-sm text-[#858585] font-semibold">
                  لا توجد تحاليل مسجلة في هذا الطلب بعد
                </div>
              ) : (
                overviewRows.map((row) => {
                  const isPrintChecked = row.isCulture
                    ? isCulturePrintSelected
                    : row.testIds.some((id) => printSelectedIds.has(id));
                  const isSelectedRow = selectedOverviewKey === row.key;
                  const resultColor =
                    row.statusFlag === 'critical' || row.statusFlag === 'high'
                      ? 'text-[#FF4C41] font-bold'
                      : row.statusFlag === 'low'
                      ? 'text-[#2953E8] font-bold'
                      : row.isFinished
                      ? 'text-[#0F0F0F] font-semibold'
                      : 'text-[#AAAAAA] font-medium';

                  return (
                    <div
                      key={`mob-${row.key}`}
                      onClick={() => {
                        setSelectedOverviewKey(row.key);
                        openOverviewRowProfile(row);
                      }}
                      className={`p-3.5 flex items-start justify-between gap-3 cursor-pointer active:bg-[#EEF2FF] transition-colors ${
                        isSelectedRow ? 'bg-[#EEF2FF]/70 border-l-4 border-l-[#2953E8]' : 'bg-white'
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className={`font-semibold text-sm leading-snug ${isSelectedRow ? 'text-[#2953E8]' : 'text-[#0F0F0F]'}`}>
                          {row.label}
                        </div>
                        {row.subLabel && (
                          <div className="text-xs font-arabic text-[#858585] font-medium">
                            {row.subLabel}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <span className={`font-mono text-sm ${resultColor}`}>
                            {row.resultText}
                          </span>
                          {row.statusFlag === 'critical' ? (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#FFEBEB] text-[#FF4C41]">CRIT</span>
                          ) : row.statusFlag === 'high' ? (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#FFEBEB] text-[#FF4C41]">High</span>
                          ) : row.statusFlag === 'low' ? (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#EEF2FF] text-[#2953E8]">Low</span>
                          ) : row.isVerified ? (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#E2FFE7] text-[#379941]">Verified</span>
                          ) : row.isFinished ? (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F4F4F4] text-[#404040]">Normal</span>
                          ) : null}
                        </div>
                      </div>
                      <label
                        onClick={(e) => e.stopPropagation()}
                        className="w-10 h-10 shrink-0 rounded-xl bg-[#F8F9FC] flex items-center justify-center cursor-pointer"
                        title="تضمين في الطباعة"
                      >
                        <input
                          type="checkbox"
                          checked={isPrintChecked}
                          onChange={() => togglePrintRowSelection(row)}
                          className="h-4 w-4 rounded border-[#EAEAEA] text-[#2953E8] accent-[#2953E8] cursor-pointer"
                        />
                      </label>
                    </div>
                  );
                })
              )}
            </div>

            <div className="hidden md:block flex-1 min-h-0 overflow-auto bg-white">
              <table className="w-full min-w-[660px] text-left text-sm border-collapse" dir="ltr">
                <thead className="sticky top-0 z-10 border-b border-[#E2E5EC] text-[#6B7280] text-[11px] font-semibold uppercase tracking-wider select-none">
                  <tr className="hover:bg-transparent">
                    <th className="py-3.5 px-5 w-[42%] bg-[#F8F9FC] border-r border-[#E2E5EC]">
                      Test Abbreviation
                    </th>
                    <th className="py-3.5 px-4 w-[32%] text-center bg-[#EDF2FF] text-[#3B5BDB] border-r border-[#E2E5EC]">
                      Result
                    </th>
                    <th className="py-3.5 px-3 w-[15%] text-center bg-[#F1F3F7] text-[#4B5563] border-r border-[#E2E5EC]">
                      Status
                    </th>
                    <th className="py-3.5 px-3 w-[11%] text-center bg-[#EBF6EE] text-[#2F6F44]">
                      <label className="inline-flex items-center justify-center gap-1.5 cursor-pointer" title="تحديد / إلغاء تحديد جميع الفحوصات للطباعة">
                        <input
                          type="checkbox"
                          checked={
                            (allOrderedTestIds.length > 0 || hasCultureGroup) &&
                            allOrderedTestIds.every((id) => printSelectedIds.has(id)) &&
                            (!hasCultureGroup || culturePrintSelected)
                          }
                          onChange={toggleAllPrintSelection}
                          className="h-3.5 w-3.5 rounded border-[#CBD5E1] text-[#2953E8] accent-[#2953E8] cursor-pointer"
                        />
                        <span>Print</span>
                      </label>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E8EE]">
                  {overviewRows.length === 0 ? (
                    <tr className="bg-white">
                      <td colSpan={4} className="py-16 text-center text-sm text-[#858585] font-semibold">
                        لا توجد تحاليل مسجلة في هذا الطلب بعد — يمكنك إضافة تحاليل من زر &quot;تعديل التحاليل&quot;
                      </td>
                    </tr>
                  ) : (
                    overviewRows.map((row) => {
                      const isPrintChecked = row.isCulture
                        ? isCulturePrintSelected
                        : row.testIds.some((id) => printSelectedIds.has(id));
                      const isSelectedRow = selectedOverviewKey === row.key;
                      const resultColor = row.statusFlag === 'critical'
                        ? 'text-[#FF4C41] font-bold'
                        : row.statusFlag === 'high'
                        ? 'text-[#FF4C41] font-bold'
                        : row.statusFlag === 'low'
                        ? 'text-[#2953E8] font-bold'
                        : row.isFinished
                        ? 'text-[#0F0F0F] font-semibold'
                        : 'text-[#AAAAAA] font-medium';

                      return (
                        <tr
                          key={row.key}
                          tabIndex={0}
                          data-selected={isSelectedRow ? 'true' : undefined}
                          onClick={() => setSelectedOverviewKey(row.key)}
                          onDoubleClick={() => openOverviewRowProfile(row)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              openOverviewRowProfile(row);
                            }
                          }}
                          className={`group transition-colors duration-150 cursor-pointer select-none focus:outline-none ${
                            isSelectedRow
                              ? 'bg-[#EEF2FF] text-[#0F0F0F] border-l-4 border-l-[#2953E8]'
                              : 'bg-white text-[#0F0F0F]'
                          }`}
                          title="اضغط للتحديد أو دبل كليك لفتح نافذة إدخال النتائج"
                        >
                          <td
                            className={`py-3.5 px-5 border-r border-[#E6E8EE] transition-colors ${
                              isSelectedRow ? 'bg-[#EEF2FF]' : 'bg-white group-hover:bg-[#F5F7FB]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div
                                className={`font-semibold text-[15px] leading-snug tracking-tight truncate ${
                                  isSelectedRow ? 'text-[#2953E8]' : 'text-[#0F0F0F]'
                                }`}
                              >
                                {row.label}
                              </div>
                              {row.subLabel && (
                                <div className="text-xs font-arabic mt-0.5 truncate text-[#858585] font-medium">
                                  {row.subLabel}
                                </div>
                              )}
                            </div>
                          </td>

                          <td
                            className={`py-3.5 px-4 text-center font-mono text-[15px] border-r border-[#E6E8EE] transition-colors ${resultColor} ${
                              isSelectedRow ? 'bg-[#E5ECFF]' : 'bg-[#F5F8FF] group-hover:bg-[#EBF1FF]'
                            }`}
                          >
                            {row.resultText}
                          </td>

                          <td
                            className={`py-3.5 px-3 text-center border-r border-[#E6E8EE] transition-colors ${
                              isSelectedRow ? 'bg-[#E8ECF7]' : 'bg-[#F7F8FA] group-hover:bg-[#EEF0F5]'
                            }`}
                          >
                            {row.statusFlag === 'critical' ? (
                              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#FFEBEB] text-[#FF4C41]">
                                CRIT
                              </span>
                            ) : row.statusFlag === 'high' ? (
                              <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#FFEBEB] text-[#FF4C41]">
                                High
                              </span>
                            ) : row.statusFlag === 'low' ? (
                              <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#EEF2FF] text-[#2953E8]">
                                Low
                              </span>
                            ) : row.isVerified ? (
                              <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#E2FFE7] text-[#379941]">
                                Verified
                              </span>
                            ) : row.isFinished ? (
                              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-white text-[#404040] border border-[#E2E5EC]">
                                Normal
                              </span>
                            ) : null}
                          </td>

                          {/* Print Toggle */}
                          <td
                            className={`py-3.5 px-3 text-center transition-colors ${
                              isSelectedRow ? 'bg-[#E4F0EA]' : 'bg-[#F3FAF5] group-hover:bg-[#E9F5ED]'
                            }`}
                            onClick={(e) => e.stopPropagation()}
                            onDoubleClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1.5">
                              <input
                                type="checkbox"
                                checked={isPrintChecked}
                                onChange={() => togglePrintRowSelection(row)}
                                title="تضمين في الطباعة"
                                className="h-4 w-4 rounded border-[#CBD5E1] text-[#2953E8] accent-[#2953E8] cursor-pointer"
                              />
                              {row.isPrintedInDb && (
                                <span
                                  className="w-2 h-2 rounded-full bg-[#54D969]"
                                  title="تمت طباعته مسبقاً"
                                />
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Compact Pinned Bottom Action Deck */}
          <div className="bg-white rounded-[20px] border border-[#F0F0F0] px-4 py-2.5 shadow-vora-card shrink-0 sticky bottom-2 z-20" dir="rtl">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowPatientModal(true)}
                  className="min-h-[34px] px-3 py-1 rounded-pill ds-btn-secondary text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <UserCog className="w-3.5 h-3.5 text-slate-700" />
                  <span>بيانات المريض</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowCombinedModal(true)}
                  className="min-h-[34px] px-3 py-1 rounded-pill ds-btn-dark text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>تقرير مجمع</span>
                </button>

                <button
                  type="button"
                  disabled={savingOrderAction}
                  onClick={() => void openReportWithAutoSave({ autoprint: false })}
                  className="min-h-[34px] px-3 py-1 rounded-pill ds-btn-blue-soft text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>معاينة</span>
                </button>

                <button
                  type="button"
                  disabled={savingOrderAction}
                  onClick={() => void openReportWithAutoSave({ autoprint: true })}
                  className="min-h-[34px] px-3.5 py-1 rounded-pill ds-btn-primary text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>طباعة</span>
                </button>

                <Link
                  href={`/patients/${order.patient?.id}?from=${embedded ? 'workstation' : 'order-workstation'}&orderId=${order.id}`}
                  className="min-h-[34px] px-3 py-1 rounded-pill bg-white hover:bg-slate-100 text-slate-900 border border-slate-300 text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs"
                >
                  <History className="w-3.5 h-3.5 text-slate-700" />
                  <span>التاريخ المرضي</span>
                </Link>

                <Link
                  href={`/worklists/order/${order.id}?from=${embedded ? 'workstation' : 'order-workstation'}`}
                  className="min-h-[34px] px-3 py-1 rounded-pill bg-white hover:bg-slate-100 text-slate-900 border border-slate-300 text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs"
                >
                  <ClipboardList className="w-3.5 h-3.5 text-slate-700" />
                  <span>طباعة ظرف</span>
                </Link>

                <Link
                  href={`/barcode/${order.id}?from=${embedded ? 'workstation' : 'order-workstation'}`}
                  className="min-h-[34px] px-3 py-1 rounded-pill bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs"
                >
                  <Tag className="w-3.5 h-3.5" />
                  <span>باركود</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Render focused category (in Summary Drill-Down) OR all categories (in Expanded mode) inside contrasting scrollable surface */}
      {(viewMode === 'expanded' || focusedCategoryId) && (
        <div
          className={
            fillHeight
              ? 'flex-1 min-h-0 overflow-y-auto rounded-[20px] border border-[#F0F0F0] bg-[#F8F9FC] p-3 sm:p-4 space-y-3'
              : 'rounded-[20px] border border-[#F0F0F0] bg-[#F8F9FC] p-3 sm:p-5 space-y-4'
          }
        >
        {Array.from(categoryMap.values())
          .filter(({ category: cat }) => (focusedCategoryId ? cat.id === focusedCategoryId : true))
          .sort((a, b) => (a.category.sortOrder ?? 999) - (b.category.sortOrder ?? 999))
          .map(({ category: cat, tests: orderedCatTests }) => {
            const orderedIds = new Set(orderedCatTests.map((t: any) => t.id));
            const baseProfileTests =
              focusedCategoryId &&
              profileShowAll &&
              cat.tests &&
              cat.tests.length > 0 &&
              !['URINE', 'STOOL', 'CBC', 'SEMEN', 'SEMEN5'].includes(cat.code)
                ? [...cat.tests]
                : [...orderedCatTests];
            const tests = [...baseProfileTests].sort(
              (a: any, b: any) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999)
            );
            const hasPtTests =
              cat.code === 'COAG' &&
              tests.some((t: any) => ['PT_PATIENT', 'PT_CONTROL'].includes(String(t.code).toUpperCase()));

        return (
          <div key={cat.id} className="rounded-[20px] border border-[#F0F0F0] bg-white shadow-vora-card overflow-hidden">
            {/* Vora Profile Group Header */}
            <div className="bg-[#FEFEFE] text-[#0F0F0F] border-b border-[#F0F0F0] px-5 py-3 flex flex-wrap justify-between items-center gap-2">
              <div className="flex flex-wrap items-center gap-2.5">
                {focusedCategoryId && (
                  <button
                    type="button"
                    onClick={exitFocusedProfile}
                    className="px-3.5 py-1.5 rounded-full bg-[#E7ECFF] hover:bg-[#DCE4FF] text-[#2953E8] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                    <span>رجوع للنتائج</span>
                  </button>
                )}

                <h3 className="font-bold text-base text-[#0F0F0F] flex items-center gap-2 flex-wrap">
                  <Microscope className="w-4 h-4 shrink-0 text-[#2953E8]" strokeWidth={2.2} />
                  <span>{cat.name}</span>
                  {showArabicNames && cat.nameAr && (
                    <span className="text-xs font-arabic font-medium text-[#858585]">
                      ({cat.nameAr})
                    </span>
                  )}
                </h3>

                {hasPtTests && (
                  <div className="inline-flex items-center gap-2 bg-rose-50 border border-rose-300 rounded-pill px-2.5 py-0.5 text-[11px] font-bold text-rose-800">
                    <span>Control: {ptControlDefault}s</span>
                    <span className="text-rose-300">|</span>
                    <label className="inline-flex items-center gap-1">
                      <span>ISI:</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0.5"
                        max="3"
                        value={ptIsiDefault}
                        onChange={(e) => {
                          const nextIsi = parseFloat(e.target.value);
                          if (Number.isFinite(nextIsi) && nextIsi > 0) {
                            setPtIsiDefault(nextIsi);
                            const ptTest = tests.find(
                              (t: any) => String(t.code).toUpperCase() === 'PT_PATIENT'
                            );
                            if (ptTest && results[ptTest.id]?.value) {
                              handleValueChange(ptTest, results[ptTest.id].value, nextIsi);
                            }
                          }
                        }}
                        className="w-12 px-1 py-0 text-center font-mono text-[11px] border border-rose-300 rounded bg-white text-slate-900 focus:outline-none"
                      />
                    </label>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {cat.code === 'CBC' && (
                  <div className="inline-flex rounded-pill border border-slate-300 bg-white p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setCbcViewMode('reallab')}
                      className={`px-2.5 py-0.5 rounded-pill transition-colors cursor-pointer ${
                        cbcViewMode === 'reallab'
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      نموذج RealLab
                    </button>
                    <button
                      type="button"
                      onClick={() => setCbcViewMode('table')}
                      className={`px-2.5 py-0.5 rounded-pill transition-colors cursor-pointer ${
                        cbcViewMode === 'table'
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      جدول
                    </button>
                  </div>
                )}
                {cat.code === 'URINE' && (
                  <div className="inline-flex rounded-pill border border-slate-300 bg-white p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setUrineViewMode('reallab')}
                      className={`px-2.5 py-0.5 rounded-pill transition-colors cursor-pointer ${
                        urineViewMode === 'reallab'
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      نموذج RealLab
                    </button>
                    <button
                      type="button"
                      onClick={() => setUrineViewMode('table')}
                      className={`px-2.5 py-0.5 rounded-pill transition-colors cursor-pointer ${
                        urineViewMode === 'table'
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      جدول
                    </button>
                  </div>
                )}
                {cat.code === 'STOOL' && (
                  <div className="inline-flex rounded-pill border border-slate-300 bg-white p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setStoolViewMode('reallab')}
                      className={`px-2.5 py-0.5 rounded-pill transition-colors cursor-pointer ${
                        stoolViewMode === 'reallab'
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      نموذج RealLab
                    </button>
                    <button
                      type="button"
                      onClick={() => setStoolViewMode('table')}
                      className={`px-2.5 py-0.5 rounded-pill transition-colors cursor-pointer ${
                        stoolViewMode === 'table'
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      جدول
                    </button>
                  </div>
                )}
              </div>
            </div>

            {cat.code === 'CBC' && cbcViewMode === 'reallab' ? (
              <RealLabCbcForm
                tests={tests}
                patientGender={order.patient.gender}
                patientAgeYears={order.patient.ageYears}
                patientAgeValue={order.patient.ageValue}
                patientAgeUnit={order.patient.ageUnit}
                results={results}
                onValueChange={(t, val) => handleValueChange(t, val)}
                onKeyDownEnter={handleKeyDownEnter}
                onEditReferenceRange={setEditingRefTest}
              />
            ) : cat.code === 'URINE' && urineViewMode === 'reallab' ? (
              <RealLabUrineForm
                tests={tests}
                patientGender={order.patient.gender}
                results={results}
                onUpdateField={(test, val, flag, comment) => {
                  setResults((prev) => ({
                    ...prev,
                    [test.id]: {
                      value: val,
                      flag: flag ?? prev[test.id]?.flag ?? 'normal',
                      comment: comment !== undefined ? comment : prev[test.id]?.comment || '',
                    },
                  }));
                }}
                onResetDefaults={() => handlePreFillCategory(cat)}
              />
            ) : cat.code === 'STOOL' && stoolViewMode === 'reallab' ? (
              <RealLabStoolForm
                tests={tests}
                results={results}
                onUpdateField={(test, val, flag, comment) => {
                  setResults((prev) => ({
                    ...prev,
                    [test.id]: {
                      value: val,
                      flag: flag ?? prev[test.id]?.flag ?? 'normal',
                      comment: comment !== undefined ? comment : prev[test.id]?.comment || '',
                    },
                  }));
                }}
                onResetDefaults={() => handlePreFillCategory(cat)}
              />
            ) : (
            <>
            {/* Mobile Result Entry Cards (< md) */}
            <div className="md:hidden p-3 space-y-3 bg-slate-50/40">
              {tests.map((test: any) => {
                const resData = results[test.id] || { value: '', flag: 'normal', comment: '' };
                const isCritical = resData.flag.toLowerCase().includes('critical');
                let options: string[] = [];
                if (test.selectOptions) {
                  try {
                    options = JSON.parse(test.selectOptions);
                  } catch {}
                }
                const range = selectMatchingReferenceRange(
                  test.referenceRanges,
                  order.patient.gender,
                  order.patient.ageYears,
                  order.patient.ageValue,
                  order.patient.ageUnit
                );
                const codeUpper = String(test.code).toUpperCase();
                const calcNote = calcNotes[codeUpper];
                const isExtraProfileTest = focusedCategoryId && !orderedIds.has(test.id);
                const isRowActive =
                  !isExtraProfileTest ||
                  enabledExtraTestIds.has(test.id) ||
                  hasEnteredResultValue(resData.value);

                return (
                  <div
                    key={test.id}
                    id={`mobile-profile-row-${test.id}`}
                    data-entry-active={isRowActive ? '1' : '0'}
                    className={`rounded-2xl p-3.5 border space-y-2.5 shadow-2xs transition ${
                      isCritical
                        ? 'border-red-500 bg-red-50/80 ring-1 ring-red-400'
                        : !isRowActive
                        ? 'border-slate-200/70 bg-slate-50/70 opacity-75'
                        : 'border-blue-200 bg-white ring-1 ring-blue-100'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex items-center gap-2">
                        {profileShowAll && (
                          <input
                            type="checkbox"
                            checked={isRowActive}
                            onChange={() =>
                              setEnabledExtraTestIds((prev) => {
                                const next = new Set(prev);
                                if (next.has(test.id)) next.delete(test.id);
                                else next.add(test.id);
                                return next;
                              })
                            }
                            className="h-4 w-4 rounded border-slate-300 text-blue-600 accent-blue-600 shrink-0"
                          />
                        )}
                        <div className={`font-bold text-sm flex flex-wrap items-center gap-1.5 ${isCritical ? 'text-red-950 font-black' : 'text-slate-900'}`}>
                          <span>{test.name}</span>
                          {profileShowAll && !isExtraProfileTest && focusedCategoryId && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold border border-blue-200">
                              مطلوب
                            </span>
                          )}
                          {profileShowAll && isExtraProfileTest && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                              إضافي بالبروفيل
                            </span>
                          )}
                          {renderPrintMark(test.id, resData.value)}
                        </div>
                        {showArabicNames && test.nameAr && (
                          <div className="text-xs text-slate-600 font-arabic">{test.nameAr}</div>
                        )}
                        {calcNote && (
                          <div className="text-[11px] text-blue-700 font-semibold mt-0.5">{calcNote}</div>
                        )}
                      </div>
                      {isCritical ? (
                        <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-red-600 text-white animate-pulse">
                          <Siren className="w-3 h-3 shrink-0" strokeWidth={2.4} />
                          <span>CRITICAL {resData.flag === 'critical_high' ? '↑' : resData.flag === 'critical_low' ? '↓' : ''}</span>
                        </span>
                      ) : resData.flag === 'high' ? (
                        <span className="shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-700 border border-red-300">
                          ↑ HIGH
                        </span>
                      ) : resData.flag === 'low' ? (
                        <span className="shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-700 border border-blue-300">
                          ↓ LOW
                        </span>
                      ) : resData.value ? (
                        <span className="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-medium text-emerald-700 bg-emerald-50">
                          Normal
                        </span>
                      ) : null}
                    </div>

                    {renderResultInput(test, resData, isCritical, options, cat.code, true)}

                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#656565]">
                      <button
                        type="button"
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          setEditingRefTest(test);
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingRefTest(test);
                        }}
                        title="اضغط لتعديل المدى الطبيعي (Reference Range)"
                        className="group inline-flex items-center gap-1.5 font-mono bg-[#F6F8FC] hover:bg-[#EEF2FF] text-[#334155] hover:text-[#2953E8] px-2.5 py-1 rounded-xl border border-[#E6EAF5] hover:border-[#2953E8]/40 whitespace-pre-line text-left transition-colors cursor-pointer"
                      >
                        <span>Ref: {range ? range.displayText : test.defaultValues || '—'}</span>
                        <Pencil className="w-2.5 h-2.5 opacity-60 group-hover:opacity-100 shrink-0" />
                      </button>
                      {test.unit && <span className="font-mono font-semibold text-[#858585]">{test.unit}</span>}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Test Parameters Grid / Table (Desktop md+) with Clear Column & Row Separators */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm border-collapse">
                <thead className="bg-slate-200/80 text-slate-900 text-xs font-extrabold uppercase tracking-wider border-b-2 border-slate-300 select-none">
                  <tr className="divide-x divide-slate-300 hover:bg-transparent">
                    <th className="py-2.5 px-4 w-[28%]">Test Name / التحليل</th>
                    <th className="py-2.5 px-4 w-[26%] text-center">Result Value / النتيجة</th>
                    <th className="py-2.5 px-3 w-[10%] text-center">Unit</th>
                    <th className="py-2.5 px-3 w-[25%] min-w-[175px] text-center">Reference Range (المدى الطبيعي)</th>
                    <th className="py-2.5 px-3 w-[11%] text-center">Flag</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300">
                  {tests.map((test: any) => {
                    const resData = results[test.id] || { value: '', flag: 'normal', comment: '' };
                    const isCritical = resData.flag.toLowerCase().includes('critical');

                    let options: string[] = [];
                    if (test.selectOptions) {
                      try {
                        options = JSON.parse(test.selectOptions);
                      } catch {}
                    }

                    // Matching age + gender reference range
                    const range = selectMatchingReferenceRange(
                      test.referenceRanges,
                      order.patient.gender,
                      order.patient.ageYears,
                      order.patient.ageValue,
                      order.patient.ageUnit
                    );
                    const codeUpper = String(test.code).toUpperCase();
                    const calcNote = calcNotes[codeUpper];
                    const isExtraProfileTest = focusedCategoryId && !orderedIds.has(test.id);
                    const isRowActive =
                      !isExtraProfileTest ||
                      enabledExtraTestIds.has(test.id) ||
                      hasEnteredResultValue(resData.value);
                    const isGlucoseRow =
                      cat.code === 'GLUCOSE' && ['FBG', 'PPBG', 'RBS'].includes(codeUpper);
                    const glueKey = codeUpper as 'FBG' | 'PPBG' | 'RBS';
                    const glueVal =
                      reportConfig.pairedGlucoseUrine?.[glueKey]?.glucose ?? 'No Sample';
                    const acetVal =
                      reportConfig.pairedGlucoseUrine?.[glueKey]?.acetone ?? 'No Sample';

                    return (
                      <React.Fragment key={test.id}>
                      <tr
                        id={`profile-row-${test.id}`}
                        data-entry-active={isRowActive ? '1' : '0'}
                        onClick={() => {
                          if (!isRowActive) {
                            setEnabledExtraTestIds((prev) => new Set(prev).add(test.id));
                          }
                        }}
                        className={`transition divide-x divide-[#F0F0F0] ${
                          isCritical
                            ? 'bg-[#FFEBEB]/65 border-r-4 border-r-[#FF4C41]'
                            : !isRowActive
                            ? 'bg-[#F8F9FC] opacity-75 hover:opacity-100'
                            : 'bg-white hover:bg-[#F8F9FC]'
                        }`}
                      >
                        {/* Test Name + Requested Profile Activation Checkbox */}
                        <td className="py-3 px-4">
                          <div className={`font-bold text-sm flex flex-wrap items-center gap-2 ${isCritical ? 'text-red-950 font-black' : 'text-slate-900'}`}>
                            {profileShowAll && (
                              <input
                                type="checkbox"
                                checked={isRowActive}
                                onClick={(e) => e.stopPropagation()}
                                onChange={() =>
                                  setEnabledExtraTestIds((prev) => {
                                    const next = new Set(prev);
                                    if (next.has(test.id)) next.delete(test.id);
                                    else next.add(test.id);
                                    return next;
                                  })
                                }
                                title={isExtraProfileTest ? 'تفعيل لإدخال هذا التحليل في البروفايل' : 'تحليل مطلوب ضمن الطلب'}
                                className="h-4 w-4 rounded border-slate-300 text-blue-600 accent-blue-600 cursor-pointer shrink-0"
                              />
                            )}
                            <span>{test.name}</span>
                            {profileShowAll && !isExtraProfileTest && focusedCategoryId && (
                              <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold border border-blue-200">
                                مطلوب
                              </span>
                            )}
                            {profileShowAll && isExtraProfileTest && !isRowActive && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px] font-semibold border border-slate-200">
                                بالبروفيل
                              </span>
                            )}
                            {renderPrintMark(test.id, resData.value)}
                          </div>
                          {showArabicNames && test.nameAr && (
                            <div className="text-xs text-slate-600 font-arabic mt-0.5 pr-6">{test.nameAr}</div>
                          )}
                          {calcNote && (
                            <div className="text-[11px] text-blue-700 font-semibold mt-0.5 pr-6">{calcNote}</div>
                          )}
                        </td>

                        {/* Result Input Field Centered in Column */}
                        <td className="py-3 px-4 text-center align-middle">
                          <div className="w-full max-w-[260px] mx-auto">
                            {renderResultInput(test, resData, isCritical, options, cat.code, false)}
                          </div>
                        </td>

                        {/* Unit */}
                        <td className="py-3 px-4 text-center text-xs font-mono text-slate-600 align-middle">
                          {test.unit || '—'}
                        </td>

                        {/* Reference Range (Double-click to edit inline like RealLab) */}
                        <td
                          className="py-2.5 px-2.5 text-center text-xs align-middle"
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            setEditingRefTest(test);
                          }}
                        >
                          <button
                            type="button"
                            dir="ltr"
                            onDoubleClick={(e) => {
                              e.stopPropagation();
                              setEditingRefTest(test);
                            }}
                            title="دبل كليك لتعديل المدى الطبيعي (Reference Range)"
                            className="group relative inline-flex items-center justify-center font-mono text-[11px] leading-snug bg-[#F6F8FC] hover:bg-[#EEF2FF] text-[#334155] hover:text-[#2953E8] px-3 py-1.5 rounded-xl border border-[#E6EAF5] hover:border-[#2953E8]/40 whitespace-pre-line text-center transition-colors cursor-pointer select-none max-w-full"
                          >
                            <span>{range ? range.displayText : test.defaultValues || '—'}</span>
                            <Pencil className="w-2.5 h-2.5 ml-1.5 hidden group-hover:inline-block shrink-0" />
                          </button>
                        </td>

                        {/* Flag Badge with Critical Indicator */}
                        <td className="py-3 px-4 text-center">
                          {isCritical ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-red-600 text-white shadow-md animate-pulse tracking-wide">
                              <Siren className="w-3.5 h-3.5 shrink-0" strokeWidth={2.4} />
                              <span>
                                CRITICAL {resData.flag === 'critical_high' ? '↑' : resData.flag === 'critical_low' ? '↓' : ''}
                              </span>
                            </span>
                          ) : resData.flag === 'high' ? (
                            <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-700 border border-red-300 animate-pulse">
                              ↑ HIGH
                            </span>
                          ) : resData.flag === 'low' ? (
                            <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-700 border border-blue-300">
                              ↓ LOW
                            </span>
                          ) : resData.value ? (
                            <span className="inline-block px-2 py-0.5 rounded text-xs font-medium text-emerald-700 bg-emerald-50">
                              Normal
                            </span>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                      </tr>
                      {isGlucoseRow && (
                        <tr className="bg-slate-50/60">
                          <td colSpan={5} className="px-6 py-2">
                            <div className="flex flex-wrap items-center gap-3 text-xs" dir="ltr">
                              <span className="font-bold text-slate-700">Urine Sample:</span>
                              <label className="inline-flex items-center gap-1.5">
                                <span className="text-slate-600 font-semibold">Glucose:</span>
                                <select
                                  value={glueVal}
                                  onChange={(e) => {
                                    const nv = e.target.value;
                                    setReportConfig((prev) => ({
                                      ...prev,
                                      pairedGlucoseUrine: {
                                        ...(prev.pairedGlucoseUrine || {}),
                                        [glueKey]: {
                                          ...(prev.pairedGlucoseUrine?.[glueKey] || {}),
                                          glucose: nv,
                                          acetone: acetVal,
                                        },
                                      },
                                    }));
                                  }}
                                  className="px-2 py-1 border border-slate-300 rounded-lg bg-white text-xs font-bold text-blue-700"
                                >
                                  {['No Sample', 'Absent', 'Trace', '+', '++', '+++', '++++'].map((o) => (
                                    <option key={o} value={o}>{o}</option>
                                  ))}
                                </select>
                              </label>
                              <label className="inline-flex items-center gap-1.5">
                                <span className="text-slate-600 font-semibold">Acetone:</span>
                                <select
                                  value={acetVal}
                                  onChange={(e) => {
                                    const nv = e.target.value;
                                    setReportConfig((prev) => ({
                                      ...prev,
                                      pairedGlucoseUrine: {
                                        ...(prev.pairedGlucoseUrine || {}),
                                        [glueKey]: {
                                          ...(prev.pairedGlucoseUrine?.[glueKey] || {}),
                                          glucose: glueVal,
                                          acetone: nv,
                                        },
                                      },
                                    }));
                                  }}
                                  className="px-2 py-1 border border-slate-300 rounded-lg bg-white text-xs font-bold text-blue-700"
                                >
                                  {['No Sample', 'Absent', 'Trace', '+', '++', '+++'].map((o) => (
                                    <option key={o} value={o}>{o}</option>
                                  ))}
                                </select>
                              </label>
                            </div>
                          </td>
                        </tr>
                      )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
            </>
            )}
          </div>
        );
      })}
        </div>
      )}

      {/* Save / Profile Action Pinned Floating Footer */}
      {(viewMode === 'expanded' || focusedCategoryId) && (
        <div className="shrink-0 sticky bottom-2 glass-popover-solid border-2 border-slate-300/95 p-2.5 sm:p-3 rounded-2xl shadow-lg flex flex-wrap items-center justify-between gap-2 z-30" dir="rtl">
          <div className="flex flex-wrap items-center gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.985 }}
              transition={{ duration: 0.14 }}
              onClick={() => void handleSave(Boolean(focusedCategoryId))}
              disabled={saving}
              className="whitespace-nowrap shrink-0 min-h-[40px] px-4 sm:px-5 py-2 brand-blue-pill hover:brightness-105 text-white text-xs font-bold rounded-pill shadow-brand-blue inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4 shrink-0" strokeWidth={2} />
              <span>{saving ? 'جاري الحفظ...' : focusedCategoryId ? 'حفظ والعودة للنتائج' : 'حفظ النتائج'}</span>
            </motion.button>

            {focusedCategoryId && (
              <button
                type="button"
                onClick={() => void handleSave(false)}
                disabled={saving}
                className="whitespace-nowrap min-h-[40px] px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-bold rounded-pill inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>حفظ فقط</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={savingOrderAction}
              onClick={() => void openReportWithAutoSave({ autoprint: true })}
              className="whitespace-nowrap min-h-[38px] px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-pill inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة</span>
            </button>

            <button
              type="button"
              disabled={savingOrderAction}
              onClick={() => void openReportWithAutoSave({ autoprint: false })}
              className="whitespace-nowrap min-h-[38px] px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-xs font-bold rounded-pill inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Eye className="w-3.5 h-3.5 text-blue-700" />
              <span>معاينة الطباعة</span>
            </button>

            <button
              type="button"
              onClick={() => setShowCombinedModal(true)}
              className="whitespace-nowrap min-h-[38px] px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-xs font-bold rounded-pill inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-slate-600" />
              <span>تقرير مجمع</span>
            </button>

            <Link
              href={`/patients/${order.patient?.id}?from=${embedded ? 'workstation' : 'order-workstation'}&orderId=${order.id}`}
              className="whitespace-nowrap min-h-[38px] px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-xs font-bold rounded-pill inline-flex items-center gap-1.5"
            >
              <History className="w-3.5 h-3.5 text-slate-600" />
              <span>التاريخ المرضي</span>
            </Link>

            {focusedCategoryId && (
              <button
                type="button"
                onClick={exitFocusedProfile}
                className="whitespace-nowrap min-h-[38px] px-3.5 py-1.5 ds-btn-secondary text-xs font-bold rounded-pill inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>رجوع</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Modal: Quick Edit Patient Demographics (بيانات المريض) */}
      <ReferenceRangeModal
        test={editingRefTest}
        patientGender={order.patient?.gender}
        patientAgeYears={order.patient?.ageYears}
        patientAgeValue={order.patient?.ageValue}
        patientAgeUnit={order.patient?.ageUnit}
        onClose={() => setEditingRefTest(null)}
        onSaved={handleReferenceRangeSaved}
      />

      {showPatientModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2 font-extrabold text-sm text-slate-900">
                <UserCog className="w-4 h-4 text-blue-600" />
                <span>تعديل بيانات المريض ({order.patient?.patientCode})</span>
              </div>
              <button
                type="button"
                onClick={() => setShowPatientModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-200 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSavePatientQuickEdit} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="font-bold text-slate-700">الاسم بالعربية</span>
                  <input
                    type="text"
                    value={patientDraft.nameAr}
                    onKeyDown={(e) =>
                      handleForceArabicKeyDown(e, (next) =>
                        setPatientDraft((p) => ({ ...p, nameAr: next }))
                      )
                    }
                    onChange={(e) => setPatientDraft((p) => ({ ...p, nameAr: mapEnKeysToAr(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-bold text-slate-700">الاسم بالإنجليزية</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={patientDraft.name}
                    onChange={(e) => setPatientDraft((p) => ({ ...p, name: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-bold text-slate-700">القسم / جهة الإحالة</span>
                  <input
                    type="text"
                    value={patientDraft.department}
                    onChange={(e) => setPatientDraft((p) => ({ ...p, department: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-bold text-slate-700">الرقم التأميني</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={patientDraft.insuranceNumber}
                    onChange={(e) => setPatientDraft((p) => ({ ...p, insuranceNumber: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-bold text-slate-700">النوع</span>
                  <select
                    value={patientDraft.gender}
                    onChange={(e) => setPatientDraft((p) => ({ ...p, gender: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="male">ذكر (Male)</option>
                    <option value="female">أنثى (Female)</option>
                  </select>
                </label>
                <div className="space-y-1 block">
                  <span className="font-bold text-slate-700 block">العمر / Age</span>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min="0"
                      max={patientDraft.ageUnit === 'days' ? 3650 : patientDraft.ageUnit === 'months' ? 240 : 125}
                      value={patientDraft.ageValue}
                      onChange={(e) => setPatientDraft((p) => ({ ...p, ageValue: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
                    />
                    <select
                      value={patientDraft.ageUnit}
                      onChange={(e) => setPatientDraft((p) => ({ ...p, ageUnit: e.target.value as 'years' | 'months' | 'days' }))}
                      className="px-2.5 py-2 border border-slate-300 rounded-xl bg-white font-bold text-xs shrink-0"
                    >
                      <option value="years">سنة (Years)</option>
                      <option value="months">شهر (Months)</option>
                      <option value="days">يوم (Days)</option>
                    </select>
                  </div>
                </div>
                <label className="space-y-1 block sm:col-span-2">
                  <span className="font-bold text-slate-700">رقم الهاتف</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={patientDraft.phone}
                    onChange={(e) => setPatientDraft((p) => ({ ...p, phone: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
                  />
                </label>
              </div>
              <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowPatientModal(false);
                    openModifyModal();
                  }}
                  className="px-4 py-2 rounded-pill bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>إضافة / تعديل التحاليل</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPatientModal(false)}
                    className="px-4 py-2 rounded-pill bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={savingPatient}
                    className="px-5 py-2 rounded-pill brand-blue-pill text-white font-bold shadow-brand-blue cursor-pointer disabled:opacity-60"
                  >
                    {savingPatient ? 'جاري الحفظ...' : 'حفظ التعديلات'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Modify / Add Discrete or Panel Tests in this Order */}
      <AddOrderTestsModal
        isOpen={showModifyModal}
        onClose={() => setShowModifyModal(false)}
        order={order}
        showArabicNames={showArabicNames}
        onOrderUpdated={handleOrderTestsUpdated}
      />

      {/* Modal: Combined Report Picker, Ordering & Comment (التقرير المجمع) */}
      <CombinedReportModal
        isOpen={showCombinedModal}
        onClose={() => setShowCombinedModal(false)}
        patientName={order.patient?.nameAr || order.patient?.name || ''}
        orderNumber={order.orderNumber}
        categories={Array.from(categoryMap.values())
          .sort((a, b) => (a.category.sortOrder ?? 999) - (b.category.sortOrder ?? 999))
          .map(({ category: cat, tests }): CombinedReportCategoryGroup => {
            const uCode = String(cat.code || '').toUpperCase();
            const isCulture = uCode === 'CULTURE';
            const hasCultureEntered = isCulture && Boolean(order.cultureResults?.length > 0);
            const cultureSummary = hasCultureEntered
              ? order.cultureResults
                  .map((c: any) => `${c.organism || 'Growth'}${c.specimenType ? ` (${c.specimenType})` : ''}`)
                  .join(' • ')
              : undefined;
            return {
              categoryId: String(cat.id),
              categoryCode: uCode,
              categoryName: cat.name,
              categoryNameAr: cat.nameAr,
              isCulture,
              hasCultureEntered,
              cultureSummary,
              tests: [...tests]
                .sort((a: any, b: any) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999))
                .map((t: any) => {
                  const r = results[t.id] || { value: '', flag: 'normal', comment: '' };
                  const val = String(r.value ?? '');
                  return {
                    id: String(t.id),
                    code: String(t.code || ''),
                    name: t.name,
                    nameAr: t.nameAr,
                    resultValue: val,
                    flag: r.flag || 'normal',
                    hasEntered: hasEnteredResultValue(val),
                    isPrintedInDb: isTestResultPrinted(t.id, val),
                  };
                }),
            };
          })}
        initialSelectedIds={printSelectedIds}
        initialCultureSelected={isCulturePrintSelected}
        initialCategoryOrder={reportConfig.categoryOrder}
        initialCustomTitle={reportConfig.customReportTitle}
        initialCustomComment={reportConfig.customReportComment}
        showArabicNames={showArabicNames}
        submitting={submittingCombined}
        onApplyAndOpenReport={handleApplyAndOpenCombinedReport}
      />
    </div>
  );
}
