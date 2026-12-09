'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Cloud,
  Microscope,
  Pencil,
  Save,
  Siren,
  Trash2,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { MotionModal, springSmooth, springBouncy } from '@/components/ui/Motion';
import ReportPrintStatusButton from '@/components/ReportPrintStatusButton';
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

export default function ResultEntryForm({ order }: { order: any }) {
  const router = useRouter();

  // Language settings: Show Arabic vs Pure English
  const [showArabicNames, setShowArabicNames] = useState(true);

  // Initialize values map from existing saved results or defaults
  const initialValues: Record<string, { value: string; flag: string; comment: string }> = {};

  // Group order tests by category so only requested tests are presented
  const categoryMap = new Map<string, { category: any; tests: any[] }>();

  order.orderTests.forEach((ot: any) => {
    const cat = ot.category;
    if (!categoryMap.has(cat.id)) {
      categoryMap.set(cat.id, { category: cat, tests: [] });
    }
    const entry = categoryMap.get(cat.id)!;
    const testsToAdd = ot.testDefinitionId
      ? cat.tests.filter((t: any) => t.id === ot.testDefinitionId)
      : cat.tests;

    testsToAdd.forEach((t: any) => {
      if (!entry.tests.some((et) => et.id === t.id)) {
        entry.tests.push(t);
      }
      const existing = order.testResults.find((r: any) => r.testDefinitionId === t.id);
      initialValues[t.id] = {
        value: existing ? existing.resultValue : '',
        flag: existing ? existing.flag : 'normal',
        comment: existing ? existing.comment || '' : '',
      };
    });
  });

  const [results, setResults] = useState(initialValues);
  const [savedResultsMeta, setSavedResultsMeta] = useState<
    Record<string, SavedResultPrintMeta>
  >(() => buildSavedMetaMap(order.testResults));
  const [printState, setPrintState] = useState(() => summarizeOrderPrintState(order));
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setSavedResultsMeta(buildSavedMetaMap(order.testResults));
    setPrintState(summarizeOrderPrintState(order));
  }, [order.testResults, order.reportPrintedAt, order.reportPrintCount]);

  // Modify tests modal state (Add / Delete)
  const [showModifyModal, setShowModifyModal] = useState(false);
  const [allCategories, setAllCategories] = useState<any[]>([]);
  const [selectedNewCats, setSelectedNewCats] = useState<string[]>([]);
  const [modifyingTests, setModifyingTests] = useState(false);
  const [deletingTestId, setDeletingTestId] = useState<string | null>(null);

  // Load lab settings (Arabic vs English)
  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await fetch('/api/settings');
        const settings = await res.json();
        if (Array.isArray(settings)) {
          const sMap: Record<string, string> = {};
          settings.forEach((s: any) => (sMap[s.key] = s.value));
          setShowArabicNames(sMap['show_arabic_test_names'] === 'true');
        }
      } catch (e) {
        console.error('Failed to load settings:', e);
      }
    }
    loadSettings();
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

  const openModifyModal = async () => {
    setShowModifyModal(true);
    setSelectedNewCats([]);
    if (allCategories.length === 0) {
      try {
        const res = await fetch('/api/categories');
        const data = await res.json();
        setAllCategories(Array.isArray(data) ? data : []);
      } catch (e) {
        console.error(e);
      }
    }
  };

  // Remove a test directly from this order
  const handleRemoveTest = async (orderTestId: string) => {
    const confirmed = window.confirm('هل أنت متأكد من حذف هذا التحليل من هذا الطلب؟');
    if (!confirmed) return;

    setDeletingTestId(orderTestId);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          removeOrderTestIds: [orderTestId],
        }),
      });

      if (res.ok) {
        window.location.reload();
      } else {
        const err = await res.json();
        alert(`فشل حذف التحليل: ${err.error || 'Unknown error'}`);
      }
    } catch (err) {
      console.error(err);
      alert('حدث خطأ أثناء حذف التحليل');
    } finally {
      setDeletingTestId(null);
    }
  };

  // Add new selected tests to this order
  const handleConfirmAddTests = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedNewCats.length === 0) return;
    setModifyingTests(true);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ addCategoryIds: selectedNewCats }),
      });
      if (res.ok) {
        window.location.reload();
      } else {
        alert('Failed to add tests');
      }
    } catch (err) {
      console.error(err);
      alert('Error adding tests');
    } finally {
      setModifyingTests(false);
    }
  };

  // Evaluate normal/high/low/critical flag based on reference range
  const calculateFlag = (test: any, valStr: string) => {
    if (!valStr || test.resultType !== 'numeric') return 'normal';
    const val = parseFloat(valStr);
    if (isNaN(val)) return 'normal';

    const gender = order.patient.gender || 'both';
    const range =
      test.referenceRanges.find((r: any) => r.gender === gender) ||
      test.referenceRanges.find((r: any) => r.gender === 'both') ||
      test.referenceRanges[0];

    if (!range) return 'normal';

    // 1. Explicit Critical Limits (Panic Values)
    if (range.criticalLow !== null && range.criticalLow !== undefined && val <= range.criticalLow) {
      return 'critical_low';
    }
    if (range.criticalHigh !== null && range.criticalHigh !== undefined && val >= range.criticalHigh) {
      return 'critical_high';
    }

    // 2. Generic Clinical Panic heuristic if extreme deviation (> 2.5x upper limit or < 0.5x lower limit)
    if (range.lowValue && range.lowValue > 0 && val <= range.lowValue * 0.5) {
      return 'critical_low';
    }
    if (range.highValue && range.highValue > 0 && val >= range.highValue * 2.5) {
      return 'critical_high';
    }

    // 3. Standard High / Low
    if (range.lowValue !== null && range.lowValue !== undefined && val < range.lowValue) {
      return 'low';
    }
    if (range.highValue !== null && range.highValue !== undefined && val > range.highValue) {
      return 'high';
    }
    return 'normal';
  };

  const handleValueChange = (test: any, val: string) => {
    const flag = calculateFlag(test, val);
    setResults((prev) => ({
      ...prev,
      [test.id]: {
        ...prev[test.id],
        value: val,
        flag,
      },
    }));
  };

  // Quick pre-fill all tests in a category with default normal values
  const handlePreFillCategory = (category: any) => {
    const updated = { ...results };
    category.tests.forEach((t: any) => {
      if (t.resultType === 'select' && t.selectOptions) {
        try {
          const opts = JSON.parse(t.selectOptions);
          updated[t.id] = { value: opts[0], flag: 'normal', comment: '' };
        } catch {}
      } else if (t.defaultValues) {
        updated[t.id] = { value: t.defaultValues, flag: 'normal', comment: '' };
      } else if (t.resultType === 'numeric') {
        const range = t.referenceRanges[0];
        if (range && range.lowValue !== null && range.highValue !== null) {
          const mid = ((range.lowValue + range.highValue) / 2).toFixed(1);
          updated[t.id] = { value: String(mid), flag: 'normal', comment: '' };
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
      const payload = Object.entries(results).map(([testDefinitionId, data]) => ({
        testDefinitionId,
        resultValue: data.value,
        numericValue: !isNaN(parseFloat(data.value)) ? parseFloat(data.value) : null,
        flag: data.flag,
        comment: data.comment,
      }));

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
        return (
          <div key={cat.id} className="bg-white rounded-xl border border-slate-200/90 shadow-sm overflow-hidden">
            {/* Category Header */}
            <div className="bg-slate-50 border-b border-slate-200 px-5 py-3.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
              <div>
                <h3 className="font-bold text-base text-slate-800 flex items-center gap-2">
                  <Microscope className="w-4 h-4 text-blue-600 shrink-0" strokeWidth={2} />
                  {cat.name}
                  {showArabicNames && cat.nameAr && (
                    <span className="text-sm font-arabic font-normal text-slate-500">
                      ({cat.nameAr})
                    </span>
                  )}
                </h3>
                <span className="text-xs text-teal-700 font-semibold">{cat.reportTitle}</span>
              </div>

              <div className="flex items-center gap-2">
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

            {/* Mobile Result Entry Cards (< md) */}
            <div className="md:hidden p-3 space-y-3 bg-slate-50/40">
              {tests.map((test: any) => {
                const resData = results[test.id] || { value: '', flag: 'normal', comment: '' };
                const isCritical = resData.flag.toLowerCase().includes('critical');
                let options: string[] = [];
                if (test.resultType === 'select' && test.selectOptions) {
                  try {
                    options = JSON.parse(test.selectOptions);
                  } catch {}
                }
                const gender = order.patient.gender || 'both';
                const range =
                  test.referenceRanges.find((r: any) => r.gender === gender) ||
                  test.referenceRanges.find((r: any) => r.gender === 'both') ||
                  test.referenceRanges[0];

                return (
                  <div
                    key={test.id}
                    className={`rounded-2xl p-3.5 border space-y-2.5 bg-white shadow-2xs ${
                      isCritical
                        ? 'border-red-500 bg-red-50/80 ring-1 ring-red-400'
                        : 'border-slate-200/90'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className={`font-bold text-sm flex flex-wrap items-center gap-1.5 ${isCritical ? 'text-red-950 font-black' : 'text-slate-900'}`}>
                          <span>{test.name}</span>
                          {renderPrintMark(test.id, resData.value)}
                        </div>
                        {showArabicNames && test.nameAr && (
                          <div className="text-xs text-slate-500 font-arabic">{test.nameAr}</div>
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

                    {test.resultType === 'select' && options.length > 0 ? (
                      <select
                        value={resData.value}
                        onKeyDown={handleKeyDownEnter}
                        onChange={(e) =>
                          setResults((prev) => ({
                            ...prev,
                            [test.id]: {
                              ...prev[test.id],
                              value: e.target.value,
                              flag:
                                e.target.value.toLowerCase().includes('positive') ||
                                e.target.value.toLowerCase().includes('reactive')
                                  ? 'high'
                                  : 'normal',
                            },
                          }))
                        }
                        className="result-entry-input w-full min-h-[44px] px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                      >
                        <option value="">-- Select / اختر --</option>
                        {options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : test.resultType === 'text' ? (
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
                        className="result-entry-input w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                        placeholder="Enter observation or comment..."
                      />
                    ) : (
                      <input
                        type="text"
                        inputMode="decimal"
                        value={resData.value}
                        onKeyDown={handleKeyDownEnter}
                        onChange={(e) => handleValueChange(test, e.target.value)}
                        placeholder="Enter value"
                        className={`result-entry-input w-full min-h-[44px] px-3.5 py-2 text-base rounded-xl border focus:ring-2 focus:outline-none font-bold ${
                          isCritical
                            ? 'border-2 border-red-600 bg-red-100 text-red-950'
                            : resData.flag === 'high'
                            ? 'border-red-400 bg-red-50/50 text-red-900'
                            : resData.flag === 'low'
                            ? 'border-blue-400 bg-blue-50/50 text-blue-900'
                            : 'border-slate-300 bg-white text-slate-900'
                        }`}
                      />
                    )}

                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span className="font-mono bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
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
                <thead className="bg-slate-100/60 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4 w-1/3">Test Name / التحليل</th>
                    <th className="py-2.5 px-4 w-1/4">Result Value / النتيجة</th>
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
                    if (test.resultType === 'select' && test.selectOptions) {
                      try {
                        options = JSON.parse(test.selectOptions);
                      } catch {}
                    }

                    // Matching reference range for gender
                    const gender = order.patient.gender || 'both';
                    const range =
                      test.referenceRanges.find((r: any) => r.gender === gender) ||
                      test.referenceRanges.find((r: any) => r.gender === 'both') ||
                      test.referenceRanges[0];

                    return (
                      <tr
                        key={test.id}
                        className={`transition ${
                          isCritical
                            ? 'bg-red-50/90 border-r-4 border-r-red-600'
                            : 'hover:bg-slate-50/60'
                        }`}
                      >
                        {/* Test Name */}
                        <td className="py-3 px-4">
                          <div className={`font-semibold flex flex-wrap items-center gap-1.5 ${isCritical ? 'text-red-950 font-black' : 'text-slate-800'}`}>
                            <span>{test.name}</span>
                            {renderPrintMark(test.id, resData.value)}
                          </div>
                          {showArabicNames && test.nameAr && (
                            <div className="text-xs text-slate-500 font-arabic">{test.nameAr}</div>
                          )}
                        </td>

                        {/* Result Input Field with Critical Highlight */}
                        <td className="py-3 px-4">
                          {test.resultType === 'select' && options.length > 0 ? (
                            <select
                              value={resData.value}
                              onKeyDown={handleKeyDownEnter}
                              onChange={(e) =>
                                setResults((prev) => ({
                                  ...prev,
                                  [test.id]: {
                                    ...prev[test.id],
                                    value: e.target.value,
                                    flag:
                                      e.target.value.toLowerCase().includes('positive') ||
                                      e.target.value.toLowerCase().includes('reactive')
                                        ? 'high'
                                        : 'normal',
                                  },
                                }))
                              }
                              className={`result-entry-input w-full px-3 py-1.5 text-sm border rounded-lg focus:ring-2 bg-white ${
                                isCritical
                                  ? 'border-2 border-red-600 bg-red-50 text-red-950 font-bold'
                                  : 'border-slate-300 focus:ring-teal-500'
                              }`}
                            >
                              <option value="">-- Select / اختر --</option>
                              {options.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          ) : test.resultType === 'text' ? (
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
                              className="result-entry-input w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
                              placeholder="Enter observation or comment..."
                            />
                          ) : (
                            <input
                              type="text"
                              value={resData.value}
                              onKeyDown={handleKeyDownEnter}
                              onChange={(e) => handleValueChange(test, e.target.value)}
                              placeholder="Enter value"
                              className={`result-entry-input w-full px-3 py-1.5 text-sm rounded-lg border focus:ring-2 focus:outline-none transition ${
                                isCritical
                                  ? 'border-2 border-red-600 bg-red-100 text-red-950 font-black ring-2 ring-red-400 focus:ring-red-600 animate-pulse'
                                  : resData.flag === 'high'
                                  ? 'border-red-400 bg-red-50/50 text-red-900 focus:ring-red-500 font-bold'
                                  : resData.flag === 'low'
                                  ? 'border-blue-400 bg-blue-50/50 text-blue-900 focus:ring-blue-500 font-bold'
                                  : 'border-slate-300 bg-white text-slate-800 focus:ring-teal-500 font-semibold'
                              }`}
                            />
                          )}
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

      {/* Modal: Modify Tests in this Order (Add / Delete) */}
      <MotionModal
        isOpen={showModifyModal}
        onClose={() => setShowModifyModal(false)}
        className="glass-popover-solid rounded-2xl sm:rounded-3xl max-w-xl w-full p-4 sm:p-6 space-y-4"
      >
        <div className="flex justify-between items-start gap-2 border-b border-slate-200 pb-3">
              <div className="min-w-0">
                <h3 className="font-bold text-base sm:text-lg text-slate-800">
                  تعديل تحاليل الطلب ({order.orderNumber})
                </h3>
                <p className="text-xs text-slate-500 truncate">
                  المريض: {order.patient.nameAr || order.patient.name} ({order.patient.patientCode})
                </p>
              </div>
              <motion.button
                type="button"
                aria-label="Close"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                transition={springBouncy}
                onClick={() => setShowModifyModal(false)}
                className="w-10 h-10 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={2.2} />
              </motion.button>
            </div>

            {/* Currently Registered Tests with Delete Button */}
            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2">
              <span className="text-xs font-bold text-slate-800 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5">
                  <ClipboardList className="w-3.5 h-3.5 text-blue-600 shrink-0" strokeWidth={2} />
                  <span>التحاليل المسجلة حالياً في هذا الطلب:</span>
                </span>
                <span className="text-[11px] text-slate-400 font-normal">
                  (انقر زر الحذف لإلغاء أي فحص)
                </span>
              </span>

              {order.orderTests.length === 0 ? (
                <div className="text-xs text-slate-400 py-2 text-center">لا توجد تحاليل مسجلة حالياً</div>
              ) : (
                <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-1">
                  {order.orderTests.map((ot: any) => {
                    const testLabel = showArabicNames
                      ? (ot.testDefinition?.nameAr || ot.testDefinition?.name || ot.category?.nameAr || ot.category?.name)
                      : (ot.testDefinition?.name || ot.testDefinition?.nameAr || ot.category?.name || ot.category?.nameAr);

                    return (
                      <div
                        key={ot.id}
                        className="flex items-center gap-1.5 text-xs bg-white text-slate-800 border border-slate-300 px-2.5 py-1 rounded-pill font-medium shadow-2xs"
                      >
                        <Check className="w-3 h-3 text-emerald-600 shrink-0" strokeWidth={2.5} />
                        <span>{testLabel}</span>
                        <button
                          type="button"
                          disabled={deletingTestId === ot.id}
                          onClick={() => handleRemoveTest(ot.id)}
                          className="ml-1 inline-flex items-center gap-1 text-red-500 hover:text-red-700 hover:bg-red-50 px-1.5 py-0.5 rounded text-[11px] font-bold transition disabled:opacity-50 cursor-pointer"
                          title="حذف هذا التحليل من الطلب"
                        >
                          <Trash2 className="w-3 h-3 shrink-0" strokeWidth={2} />
                          <span>{deletingTestId === ot.id ? '...' : 'حذف'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Available Categories to Add */}
            <form onSubmit={handleConfirmAddTests} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-800">
                  + اختر الفحوصات المطلوب إضافتها فوراً للطلب:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto border border-slate-200 p-2.5 rounded-2xl bg-slate-50">
                  {allCategories.map((c) => {
                    const alreadyInOrder = order.orderTests.some((ot: any) => ot.categoryId === c.id);
                    const isChecked = selectedNewCats.includes(c.id);

                    if (alreadyInOrder) {
                      return (
                        <div
                          key={c.id}
                          className="flex items-start gap-2 p-2 rounded-xl border bg-slate-100 text-slate-400 border-slate-200 text-xs opacity-60 cursor-not-allowed"
                        >
                          <Check className="w-3.5 h-3.5 mt-0.5 shrink-0" strokeWidth={2.5} />
                          <div>
                            <div>{c.name}</div>
                            {showArabicNames && c.nameAr && <div className="text-[10px]">{c.nameAr}</div>}
                          </div>
                        </div>
                      );
                    }

                    return (
                      <label
                        key={c.id}
                        className={`flex items-start gap-2 p-2 rounded-xl border text-xs cursor-pointer transition ${
                          isChecked
                            ? 'brand-blue-pill border-blue-600 font-bold text-white shadow-brand-blue'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {
                            setSelectedNewCats((prev) =>
                              prev.includes(c.id) ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                            );
                          }}
                          className="mt-0.5 rounded text-blue-600 focus:ring-blue-500 h-3.5 w-3.5"
                        />
                        <div>
                          <div>{c.name}</div>
                          {showArabicNames && c.nameAr && (
                            <div className={`text-[10px] ${isChecked ? 'text-white/80' : 'text-slate-500'}`}>
                              {c.nameAr}
                            </div>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-between items-center pt-3 border-t border-slate-200">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.95 }}
                  transition={springBouncy}
                  onClick={() => setShowModifyModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-pill text-xs text-slate-600 hover:bg-slate-100 font-medium cursor-pointer"
                >
                  إغلاق
                </motion.button>
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.95 }}
                  transition={springBouncy}
                  disabled={modifyingTests || selectedNewCats.length === 0}
                  className="px-5 py-2 brand-blue-pill hover:brightness-105 disabled:opacity-50 text-white rounded-pill text-xs font-bold shadow-brand-blue flex items-center gap-1.5 cursor-pointer"
                >
                  {modifyingTests ? (
                    'جاري الإضافة...'
                  ) : (
                    <>
                      <span>+</span>
                      <span>تأكيد إضافة ({selectedNewCats.length}) فئات للطلب</span>
                    </>
                  )}
                </motion.button>
              </div>
            </form>
      </MotionModal>
    </div>
  );
}
