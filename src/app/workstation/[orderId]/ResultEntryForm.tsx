'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  Cloud,
  Microscope,
  Pencil,
  Save,
  Siren,
  XCircle,
  Zap,
} from 'lucide-react';
import { springSmooth, springBouncy } from '@/components/ui/Motion';
import ReportPrintStatusButton from '@/components/ReportPrintStatusButton';
import RealLabUrineForm from './components/RealLabUrineForm';
import RealLabStoolForm from './components/RealLabStoolForm';
import AddOrderTestsModal from '@/components/AddOrderTestsModal';
import WheelSelect from '@/components/ui/WheelSelect';
import QualitativeComboInput, {
  COMBO_ELIGIBLE_CATEGORIES,
} from '@/components/QualitativeComboInput';
import { getDepartmentTheme } from '@/lib/clinicalCatalog';
import {
  AUTO_CALCULATED_TARGET_CODES,
  computeAutoCalculations,
} from '@/lib/autoCalculations';
import {
  evaluateResultFlag,
  selectMatchingReferenceRange,
} from '@/lib/referenceRangeHelper';
import {
  hasEnteredResultValue,
  isResultPrinted,
  summarizeOrderPrintState,
} from '@/lib/reportHelpers';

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

export default function ResultEntryForm({ order: initialOrder }: { order: any }) {
  const router = useRouter();
  const [order, setOrder] = useState<any>(initialOrder);

  // Language settings: Show Arabic vs Pure English
  const [showArabicNames, setShowArabicNames] = useState(true);
  const [ptControlDefault, setPtControlDefault] = useState<number>(13);
  const [ptIsiDefault, setPtIsiDefault] = useState<number>(1.0);
  const [calcNotes, setCalcNotes] = useState<Record<string, string>>({});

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

  const [results, setResults] = useState<
    Record<string, { value: string; flag: string; comment: string }>
  >(() => buildInitialMap(initialOrder, 13));
  const [urineViewMode, setUrineViewMode] = useState<'reallab' | 'table'>('reallab');
  const [stoolViewMode, setStoolViewMode] = useState<'reallab' | 'table'>('reallab');
  const [savedResultsMeta, setSavedResultsMeta] = useState<
    Record<string, SavedResultPrintMeta>
  >(() => buildSavedMetaMap(initialOrder.testResults));
  const [printState, setPrintState] = useState(() => summarizeOrderPrintState(initialOrder));
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setOrder(initialOrder);
    setSavedResultsMeta(buildSavedMetaMap(initialOrder.testResults));
    setPrintState(summarizeOrderPrintState(initialOrder));
  }, [initialOrder]);

  // Modify tests modal state (Add / Delete)
  const [showModifyModal, setShowModifyModal] = useState(false);

  // Load lab settings (Arabic vs English, PT Control & ISI defaults)
  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await fetch('/api/settings');
        const settings = await res.json();
        if (Array.isArray(settings)) {
          const sMap: Record<string, string> = {};
          settings.forEach((s: any) => (sMap[s.key] = s.value));
          setShowArabicNames(sMap['show_arabic_test_names'] !== 'false');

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

  // Listen for Escape key to dismiss modals
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowModifyModal(false);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  // Jump to next result input on Enter key
  const handleKeyDownEnter = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const allFields = Array.from(
        document.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
          '.result-entry-input'
        )
      );
      const currentIndex = allFields.indexOf(e.currentTarget as any);
      if (currentIndex >= 0 && currentIndex < allFields.length - 1) {
        allFields[currentIndex + 1].focus();
        if ('select' in allFields[currentIndex + 1]) {
          (allFields[currentIndex + 1] as HTMLInputElement).select?.();
        }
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
    router.refresh();
  };

  // Evaluate normal/high/low/critical flag based on age + gender reference range
  const calculateFlag = (test: any, valStr: string) =>
    evaluateResultFlag(test, valStr, order.patient.gender, order.patient.ageYears);

  const handleValueChange = (test: any, val: string, overrideIsi?: number) => {
    const allOrderTests = Array.from(categoryMap.values()).flatMap((g) => g.tests);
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
          order.patient.ageYears
        );
        if (range && range.lowValue !== null && range.lowValue !== undefined && range.highValue !== null && range.highValue !== undefined) {
          const mid = ((range.lowValue + range.highValue) / 2).toFixed(1);
          updated[t.id] = { value: String(mid), flag: 'normal', comment: updated[t.id]?.comment || '' };
        }
      }
    });
    setResults(updated);
  };

  // Save all results to backend
  const handleSave = async () => {
    setSaving(true);
    setSaveMessage(null);
    try {
      const payload = Object.entries(results).map(([testDefinitionId, data]) => {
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

      if (res.ok) {
        const resData = await res.json().catch(() => ({}));
        if (resData?.printSummary) {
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
        router.refresh();
      } else {
        const err = await res.json();
        setSaveMessage({ type: 'error', text: 'Failed to save: ' + err.error });
      }
    } catch (err: any) {
      setSaveMessage({ type: 'error', text: 'Error: ' + err.message });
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
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap shrink-0"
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
          } px-3 text-sm font-semibold border rounded-xl ${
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
          className={`result-entry-input w-full px-3 py-1.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 ${
            isMobile ? 'text-sm' : 'text-xs'
          }`}
          placeholder="Enter observation or comment..."
        />
      );
    }

    return (
      <input
        type="text"
        inputMode={isMobile ? 'decimal' : undefined}
        value={resData.value}
        onKeyDown={handleKeyDownEnter}
        onChange={(e) => handleValueChange(test, e.target.value)}
        placeholder="Enter value"
        className={`semantic-field result-entry-input w-full px-3.5 ${
          isMobile ? 'min-h-[44px] py-2 text-base' : 'py-1.5 text-sm'
        } rounded-xl border focus:ring-2 focus:outline-none transition ${
          isCritical
            ? 'border-2 border-red-600 bg-red-100 text-red-950 font-black ring-2 ring-red-400 focus:ring-red-600 animate-pulse'
            : resData.flag === 'high'
            ? 'border-red-400 bg-red-50/60 text-red-900 focus:ring-red-500 font-bold'
            : resData.flag === 'low'
            ? 'border-blue-400 bg-blue-50/60 text-blue-900 focus:ring-blue-500 font-bold'
            : 'border-slate-300 bg-white text-slate-900 focus:ring-blue-500 font-semibold'
        }`}
      />
    );
  };

  return (
    <div className="space-y-6">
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
            className={`p-4 rounded-2xl text-sm font-semibold shadow-sm flex items-center gap-2 ${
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

      {/* Report Print Status & Modify Tests Action Bar */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <ReportPrintStatusButton
            orderId={order.id}
            isPrinted={printState.isPrinted}
            reportPrintedAt={printState.reportPrintedAt}
            reportPrintCount={printState.reportPrintCount}
            unprintedCount={printState.unprintedCount}
            totalEnteredCount={printState.totalEnteredCount}
            onStatusChanged={(updatedOrder) => {
              setSavedResultsMeta(buildSavedMetaMap(updatedOrder.testResults || []));
              setPrintState({
                isPrinted: Boolean(updatedOrder.isPrinted),
                reportPrintedAt: updatedOrder.reportPrintedAt,
                reportPrintCount: updatedOrder.reportPrintCount ?? 0,
                totalEnteredCount: updatedOrder.totalEnteredCount ?? 0,
                printedResultsCount: updatedOrder.printedResultsCount ?? 0,
                unprintedCount: updatedOrder.unprintedCount ?? 0,
                hasNewUnprintedResults: Boolean(updatedOrder.hasNewUnprintedResults),
              });
              router.refresh();
            }}
          />

          <div className="text-xs text-slate-600 flex flex-wrap items-center gap-2" dir="rtl">
            <span>
              <strong className="text-slate-900">التحاليل:</strong>{' '}
              <span className="font-mono font-bold text-blue-700">{order.orderTests.length}</span> باقات
            </span>
            {printState.totalEnteredCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-semibold whitespace-nowrap">
                مطبوع: {printState.printedResultsCount} / {printState.totalEnteredCount} نتيجة
              </span>
            )}
          </div>
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.95 }}
          transition={springBouncy}
          onClick={openModifyModal}
          className="min-h-[40px] sm:min-h-[36px] px-4 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200/90 font-bold text-xs rounded-pill shadow-2xs transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          title="تعديل تحاليل الحالة (إضافة تحاليل جديدة أو حذف تحاليل مسجلة)"
        >
          <Pencil className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          <span>تعديل تحاليل الطلب</span>
        </motion.button>
      </div>

      {/* Render each requested test category */}
      {Array.from(categoryMap.values())
        .sort((a, b) => (a.category.sortOrder ?? 999) - (b.category.sortOrder ?? 999))
        .map(({ category: cat, tests }) => {
          tests.sort((a: any, b: any) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
          const theme = getDepartmentTheme(cat.department);
          const hasPtTests =
            cat.code === 'COAG' &&
            tests.some((t: any) => ['PT_PATIENT', 'PT_CONTROL'].includes(String(t.code).toUpperCase()));

        return (
          <div key={cat.id} className={`rounded-2xl border ${theme.headerBorderClass} bg-white/95 shadow-sm overflow-hidden`}>
            {/* Colorful Department-Themed Category Header */}
            <div className={`${theme.headerBgClass} border-b ${theme.headerBorderClass} px-5 py-3.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 relative`}>
              <span className={`absolute top-0 bottom-0 right-0 w-1.5 ${theme.accentBarClass}`} />
              <div className="pr-1">
                <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2 flex-wrap">
                  <Microscope className={`w-4 h-4 shrink-0 ${theme.tagTextClass}`} strokeWidth={2.2} />
                  <span>{cat.name}</span>
                  {showArabicNames && cat.nameAr && (
                    <span className="text-sm font-arabic font-semibold text-slate-600">
                      ({cat.nameAr})
                    </span>
                  )}
                </h3>
                <div className="flex flex-wrap items-center gap-2 mt-0.5">
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-pill ${theme.badgeClass}`}>
                    {cat.reportTitle}
                  </span>
                  {hasPtTests && (
                    <div className="inline-flex items-center gap-2 bg-white/90 border border-rose-200 rounded-pill px-2.5 py-0.5 text-[11px] font-bold text-rose-900">
                      <span>Control: {ptControlDefault}s</span>
                      <span className="text-slate-300">|</span>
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
                          className="w-12 px-1 py-0 text-center font-mono text-[11px] border border-rose-200 rounded bg-rose-50/60 focus:outline-none"
                        />
                      </label>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {cat.code === 'URINE' && (
                  <div className="inline-flex rounded-pill border border-slate-300 bg-white p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setUrineViewMode('reallab')}
                      className={`px-2.5 py-0.5 rounded-pill transition-colors cursor-pointer ${
                        urineViewMode === 'reallab'
                          ? 'bg-sky-700 text-white'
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
                          ? 'bg-sky-700 text-white'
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
                          ? 'bg-emerald-700 text-white'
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
                          ? 'bg-emerald-700 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      جدول
                    </button>
                  </div>
                )}
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.94 }}
                  transition={springBouncy}
                  onClick={() => handlePreFillCategory(cat)}
                  className="px-3 py-1 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-pill border border-slate-300 shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
                  title="Auto-fills common negative/normal values"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" strokeWidth={2.2} />
                  <span>Auto-Fill Normals / تعبئة الطبيعي</span>
                </motion.button>
              </div>
            </div>

            {cat.code === 'URINE' && urineViewMode === 'reallab' ? (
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
                  order.patient.ageYears
                );
                const codeUpper = String(test.code).toUpperCase();
                const isAutoTarget = AUTO_CALCULATED_TARGET_CODES.has(codeUpper);
                const calcNote = calcNotes[codeUpper];

                return (
                  <div
                    key={test.id}
                    className={`rounded-2xl p-3.5 border space-y-2.5 shadow-2xs ${
                      isCritical
                        ? 'border-red-500 bg-red-50/80 ring-1 ring-red-400'
                        : `${theme.cardClass}`
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className={`font-bold text-sm flex flex-wrap items-center gap-1.5 ${isCritical ? 'text-red-950 font-black' : 'text-slate-900'}`}>
                          <span>{test.name}</span>
                          {isAutoTarget && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                              <Zap className="w-2.5 h-2.5" />
                              <span>تلقائي</span>
                            </span>
                          )}
                          {renderPrintMark(test.id, resData.value)}
                        </div>
                        {showArabicNames && test.nameAr && (
                          <div className="text-xs text-slate-600 font-arabic">{test.nameAr}</div>
                        )}
                        {calcNote && (
                          <div className="text-[11px] text-amber-700 font-semibold mt-0.5">{calcNote}</div>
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

                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span className="font-mono bg-white/80 px-2 py-0.5 rounded border border-slate-200">
                        Ref: {range ? range.displayText : test.defaultValues || '—'}
                      </span>
                      {test.unit && <span className="font-mono font-semibold">{test.unit}</span>}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Test Parameters Grid / Table (Desktop md+) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="bg-slate-100/75 text-slate-700 text-xs uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4 w-[32%]">Test Name / التحليل</th>
                    <th className="py-2.5 px-4 w-[30%]">Result Value / النتيجة</th>
                    <th className="py-2.5 px-4 w-20">Unit</th>
                    <th className="py-2.5 px-4 w-1/5">Reference Range (المدى الطبيعي)</th>
                    <th className="py-2.5 px-4 w-28 text-center">Flag</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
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
                      order.patient.ageYears
                    );
                    const codeUpper = String(test.code).toUpperCase();
                    const isAutoTarget = AUTO_CALCULATED_TARGET_CODES.has(codeUpper);
                    const calcNote = calcNotes[codeUpper];

                    return (
                      <tr
                        key={test.id}
                        className={`transition ${
                          isCritical
                            ? 'bg-red-50/90 border-r-4 border-r-red-600'
                            : 'hover:bg-slate-50/80'
                        }`}
                      >
                        {/* Test Name */}
                        <td className="py-3 px-4">
                          <div className={`font-bold text-sm flex flex-wrap items-center gap-1.5 ${isCritical ? 'text-red-950 font-black' : 'text-slate-900'}`}>
                            <span>{test.name}</span>
                            {isAutoTarget && (
                              <span
                                title="يحسب تلقائياً عند إدخال القيم المرتبطة"
                                className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200"
                              >
                                <Zap className="w-2.5 h-2.5" />
                                <span>تلقائي</span>
                              </span>
                            )}
                            {renderPrintMark(test.id, resData.value)}
                          </div>
                          {showArabicNames && test.nameAr && (
                            <div className="text-xs text-slate-600 font-arabic mt-0.5">{test.nameAr}</div>
                          )}
                          {calcNote && (
                            <div className="text-[11px] text-amber-700 font-semibold mt-0.5">{calcNote}</div>
                          )}
                        </td>

                        {/* Result Input Field with Critical Highlight */}
                        <td className="py-3 px-4">
                          {renderResultInput(test, resData, isCritical, options, cat.code, false)}
                        </td>

                        {/* Unit */}
                        <td className="py-3 px-4 text-xs font-mono text-slate-600">
                          {test.unit || '—'}
                        </td>

                        {/* Reference Range */}
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {range ? (
                            <span className="font-mono bg-slate-100 px-2 py-1 rounded border border-slate-200">
                              {range.displayText}
                            </span>
                          ) : (
                            test.defaultValues || '—'
                          )}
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

      {/* Save Action Sticky Footer */}
      <div className="sticky bottom-24 md:bottom-4 glass-popover-solid p-3.5 sm:p-4 rounded-2xl flex flex-col xl:flex-row xl:items-center justify-between gap-3 z-30">
        <div className="text-xs text-slate-600 leading-relaxed min-w-0 flex-1">
          Make sure to review all values before saving. Saved results are instantly formatted for printing and synced to Google Drive when linked.
        </div>
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full xl:w-auto shrink-0">
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.95 }}
            transition={springBouncy}
            onClick={handleSave}
            disabled={saving}
            className="flex-1 sm:flex-none whitespace-nowrap shrink-0 min-h-[42px] px-4 sm:px-5 py-2.5 brand-blue-pill hover:brightness-105 text-white text-xs sm:text-sm font-bold rounded-pill shadow-brand-blue flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4 shrink-0" strokeWidth={2} />
            <span>{saving ? 'Saving...' : 'Save All Results / حفظ النتائج'}</span>
          </motion.button>
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.95 }}
            transition={springBouncy}
            onClick={() => router.push(`/reports/${order.id}`)}
            className="whitespace-nowrap shrink-0 min-h-[42px] px-4 sm:px-5 py-2.5 bg-slate-800 hover:bg-slate-900 text-white text-xs sm:text-sm font-bold rounded-pill shadow flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>View Report</span>
            <span>→</span>
          </motion.button>
        </div>
      </div>

      {/* Modal: Modify / Add Discrete or Panel Tests in this Order */}
      <AddOrderTestsModal
        isOpen={showModifyModal}
        onClose={() => setShowModifyModal(false)}
        order={order}
        showArabicNames={showArabicNames}
        onOrderUpdated={handleOrderTestsUpdated}
      />
    </div>
  );
}
