'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Circle,
  ClipboardList,
  Layers,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { MotionModal } from '@/components/ui/Motion';
import { useFeedback } from '@/components/ui/Feedback';
import { handleForceEnglishKeyDown, mapArKeysToEn } from '@/lib/keyboardLayout';
import {
  buildClinicalCatalog,
  getDepartmentTheme,
  isClinicalTestInOrder,
  resolveCustomPanelTests,
  type CategoryCatalogItem,
  type ClinicalTest,
  type CustomPanelItem,
} from '@/lib/clinicalCatalog';

interface AddOrderTestsModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: any | null;
  showArabicNames?: boolean;
  onBeforeMutate?: () => Promise<void> | void;
  onOrderUpdated: (updatedOrder: any) => void;
}

export default function AddOrderTestsModal({
  isOpen,
  onClose,
  order,
  showArabicNames = true,
  onBeforeMutate,
  onOrderUpdated,
}: AddOrderTestsModalProps) {
  const { notify, confirm } = useFeedback();
  const [categories, setCategories] = useState<CategoryCatalogItem[]>([]);
  const [customPanels, setCustomPanels] = useState<CustomPanelItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);

  const [selectedItems, setSelectedItems] = useState<ClinicalTest[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchMode, setSearchMode] = useState<'contains' | 'starts_with'>('contains');
  const [activeTab, setActiveTab] = useState<'all' | 'grouped' | 'custom'>('all');

  const [submitting, setSubmitting] = useState(false);
  const [deletingTestId, setDeletingTestId] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedItems([]);
    setSearchQuery('');

    if (categories.length === 0) {
      setLoadingCatalog(true);
      Promise.all([fetch('/api/categories'), fetch('/api/custom-panels')])
        .then(async ([catRes, panelRes]) => {
          const cats = await catRes.json();
          const panels = await panelRes.json();
          setCategories(Array.isArray(cats) ? cats : []);
          setCustomPanels(Array.isArray(panels) ? panels : []);
        })
        .catch((err) => console.error('Failed to load catalog:', err))
        .finally(() => setLoadingCatalog(false));
    }

    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 120);
    return () => clearTimeout(timer);
  }, [isOpen, categories.length]);

  const clinicalCatalog = useMemo(() => buildClinicalCatalog(categories), [categories]);

  const filteredCatalog = useMemo(() => {
    if (!searchQuery.trim()) return clinicalCatalog;
    const q = searchQuery.trim().toLowerCase();
    return clinicalCatalog.filter((test) => {
      const nameEn = test.name.toLowerCase();
      const nameAr = (test.nameAr || '').toLowerCase();
      const code = test.code.toLowerCase();
      const summary = (test.parametersSummary || '').toLowerCase();
      if (searchMode === 'starts_with') {
        return nameEn.startsWith(q) || nameAr.startsWith(q) || code.startsWith(q);
      }
      return (
        nameEn.includes(q) ||
        nameAr.includes(q) ||
        code.includes(q) ||
        summary.includes(q)
      );
    });
  }, [clinicalCatalog, searchQuery, searchMode]);

  const departmentCatalog = useMemo(() => {
    const map: Record<string, ClinicalTest[]> = {};
    filteredCatalog.forEach((test) => {
      const dept = test.department || 'biochemistry';
      if (!map[dept]) map[dept] = [];
      map[dept].push(test);
    });
    return map;
  }, [filteredCatalog]);

  const filteredCustomPanels = useMemo(() => {
    if (!searchQuery.trim()) return customPanels;
    const q = searchQuery.trim().toLowerCase();
    return customPanels.filter((p) => {
      const name = p.name.toLowerCase();
      const nameAr = (p.nameAr || '').toLowerCase();
      const dept = (p.department || '').toLowerCase();
      if (searchMode === 'starts_with') {
        return name.startsWith(q) || nameAr.startsWith(q);
      }
      return name.includes(q) || nameAr.includes(q) || dept.includes(q);
    });
  }, [customPanels, searchQuery, searchMode]);

  const orderTests = order?.orderTests || [];

  const firstSelectableTest = useMemo(() => {
    if (activeTab === 'all') {
      return filteredCatalog.find((t) => !isClinicalTestInOrder(t, orderTests)) || null;
    }
    if (activeTab === 'grouped') {
      for (const list of Object.values(departmentCatalog)) {
        for (const t of list) {
          if (!isClinicalTestInOrder(t, orderTests)) {
            return t;
          }
        }
      }
    }
    return null;
  }, [activeTab, filteredCatalog, departmentCatalog, orderTests]);

  const firstSelectableCustomPanel = useMemo(() => {
    if (activeTab !== 'custom') return null;
    return (
      filteredCustomPanels.find((panel) =>
        resolveCustomPanelTests(panel, clinicalCatalog).some(
          (t) => !isClinicalTestInOrder(t, orderTests)
        )
      ) || null
    );
  }, [activeTab, filteredCustomPanels, clinicalCatalog, orderTests]);

  const toggleSelectItem = (test: ClinicalTest) => {
    if (isClinicalTestInOrder(test, orderTests)) return;
    setSelectedItems((prev) =>
      prev.some((s) => s.id === test.id)
        ? prev.filter((s) => s.id !== test.id)
        : [...prev, test]
    );
  };

  const handleToggleCustomPanel = (panel: CustomPanelItem) => {
    const panelTests = resolveCustomPanelTests(panel, clinicalCatalog).filter(
      (t) => !isClinicalTestInOrder(t, orderTests)
    );
    if (panelTests.length === 0) return;

    const allSelected = panelTests.every((pt) =>
      selectedItems.some((s) => s.id === pt.id)
    );
    if (allSelected) {
      const ids = new Set(panelTests.map((t) => t.id));
      setSelectedItems((prev) => prev.filter((s) => !ids.has(s.id)));
    } else {
      setSelectedItems((prev) => {
        const existing = new Set(prev.map((s) => s.id));
        const toAdd = panelTests.filter((t) => !existing.has(t.id));
        return [...prev, ...toAdd];
      });
    }
  };

  const handleRemoveExistingTest = async (orderTestId: string) => {
    if (!order) return;
    const confirmed = await confirm({
      title: 'حذف التحليل',
      message: 'هل أنت متأكد من حذف هذا التحليل من هذا الطلب؟',
      confirmLabel: 'حذف',
      danger: true,
    });
    if (!confirmed) return;

    setDeletingTestId(orderTestId);
    try {
      if (onBeforeMutate) await onBeforeMutate();
      const res = await fetch(`/api/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ removeOrderTestIds: [orderTestId] }),
      });
      if (res.ok) {
        const updated = await res.json();
        onOrderUpdated(updated);
      } else {
        const err = await res.json().catch(() => ({}));
        notify(`فشل حذف التحليل: ${err.error || 'Unknown error'}`, 'error');
      }
    } catch (err) {
      console.error(err);
      notify('حدث خطأ أثناء حذف التحليل', 'error');
    } finally {
      setDeletingTestId(null);
    }
  };

  const handleConfirmAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || selectedItems.length === 0) return;
    setSubmitting(true);
    try {
      if (onBeforeMutate) await onBeforeMutate();
      const addItems = selectedItems.map((item) => ({
        categoryId: item.categoryId,
        testDefinitionId: item.testDefinitionId || null,
        testParameterIds: item.testParameterIds || null,
        price: item.price,
      }));
      const res = await fetch(`/api/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ addItems }),
      });
      if (res.ok) {
        const updated = await res.json();
        setSelectedItems([]);
        onOrderUpdated(updated);
        onClose();
      } else {
        const err = await res.json().catch(() => ({}));
        notify(`فشل إضافة التحاليل: ${err.error || 'Unknown error'}`, 'error');
      }
    } catch (err) {
      console.error(err);
      notify('حدث خطأ أثناء إضافة التحاليل', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (!order) return null;

  const renderModalTestCard = (test: ClinicalTest) => {
    const inOrder = isClinicalTestInOrder(test, orderTests);
    const isSelected = selectedItems.some((s) => s.id === test.id);

    return (
      <button
        key={test.id}
        type="button"
        disabled={inOrder}
        onClick={() => toggleSelectItem(test)}
        className={`relative text-left p-3 min-h-[66px] rounded-xl border transition-[background-color,border-color,color,box-shadow,transform] flex items-start justify-between gap-2 ${
          inOrder
            ? 'bg-slate-100 border-slate-200 text-slate-400 opacity-65 cursor-not-allowed'
            : isSelected
            ? 'brand-blue-pill border-blue-600 text-white shadow-sm font-bold cursor-pointer'
            : 'bg-white hover:bg-slate-50/90 border-slate-200/90 hover:border-blue-300 text-slate-900 shadow-2xs cursor-pointer'
        }`}
      >
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-start gap-1.5">
            <span
              className={`mt-0.5 shrink-0 ${
                inOrder
                  ? 'text-emerald-600'
                  : isSelected
                  ? 'text-white'
                  : 'text-slate-400'
              }`}
            >
              {inOrder || isSelected ? (
                <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
              ) : (
                <Circle className="w-3.5 h-3.5" strokeWidth={2} />
              )}
            </span>
            <span className="text-xs font-bold leading-snug line-clamp-2 break-words">
              {test.name}
            </span>
          </div>
          {showArabicNames && test.nameAr && (
            <div
              className={`text-[11px] font-arabic line-clamp-1 pr-5 ${
                isSelected ? 'text-white/90' : 'text-slate-500'
              }`}
            >
              {test.nameAr}
            </div>
          )}
        </div>
        <span
          className={`text-[11px] font-mono font-bold px-1.5 py-0.5 rounded-pill shrink-0 ${
            inOrder
              ? 'bg-emerald-100 text-emerald-700'
              : isSelected
              ? 'bg-white/20 text-white'
              : 'bg-slate-100 text-slate-600 border border-slate-200/70'
          }`}
        >
          {inOrder ? 'مضاف' : test.parametersCount > 1 ? `${test.parametersCount}ع` : test.categoryCode}
        </span>
      </button>
    );
  };

  return (
    <MotionModal
      isOpen={isOpen}
      onClose={onClose}
      className="glass-popover-solid rounded-2xl sm:rounded-3xl max-w-4xl w-full p-4 sm:p-6 space-y-4 text-slate-900"
    >
      {/* Header */}
      <div className="flex justify-between items-start gap-2 border-b border-slate-200 pb-3">
        <div className="min-w-0">
          <h3 className="font-bold text-base sm:text-lg text-slate-900">
            إضافة / تعديل تحاليل الطلب ({order.orderNumber})
          </h3>
          <p className="text-xs text-slate-500 truncate mt-0.5">
            المريض: {order.patient?.nameAr || order.patient?.name} ({order.patient?.patientCode}) — يمكنك إضافة أي تحليل منفرد أو باقة مباشرة على نفس الطلب
          </p>
        </div>
        <motion.button
          type="button"
          aria-label="Close"
          whileTap={{ scale: 0.95 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          className="w-9 h-9 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" strokeWidth={2.2} />
        </motion.button>
      </div>

      {/* Currently Registered Tests */}
      <div className="bg-slate-50/90 p-3 rounded-2xl border border-slate-200 space-y-2">
        <div className="text-xs font-bold text-slate-800 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5">
            <ClipboardList className="w-3.5 h-3.5 text-blue-600 shrink-0" strokeWidth={2} />
            <span>التحاليل المسجلة حالياً ({orderTests.length}):</span>
          </span>
          <span className="text-[11px] text-slate-500 font-normal">
            يمكنك إضافة تحاليل أخرى من نفس القسم أو أي قسم آخر
          </span>
        </div>

        {orderTests.length === 0 ? (
          <div className="text-xs text-slate-400 py-2 text-center">
            لا توجد تحاليل مسجلة حالياً
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-0.5">
            {orderTests.map((ot: any) => {
              const testLabel = showArabicNames
                ? ot.testDefinition?.nameAr ||
                  ot.testDefinition?.name ||
                  ot.category?.nameAr ||
                  ot.category?.name
                : ot.testDefinition?.name ||
                  ot.testDefinition?.nameAr ||
                  ot.category?.name ||
                  ot.category?.nameAr;

              return (
                <div
                  key={ot.id}
                  className="flex items-center gap-1.5 text-xs bg-white text-slate-800 border border-slate-200 px-2.5 py-1 rounded-pill font-medium shadow-2xs"
                >
                  <Check className="w-3 h-3 text-emerald-600 shrink-0" strokeWidth={2.5} />
                  <span>{testLabel}</span>
                  <button
                    type="button"
                    disabled={deletingTestId === ot.id}
                    onClick={() => handleRemoveExistingTest(ot.id)}
                    className="ml-0.5 inline-flex items-center gap-0.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 px-1.5 py-0.5 rounded text-[11px] font-bold transition disabled:opacity-50 cursor-pointer"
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

      {/* Add Individual Tests / Panels Form */}
      <form
        onSubmit={handleConfirmAdd}
        onKeyDown={(e) => {
          if (
            e.key === 'Enter' &&
            (e.target as HTMLElement)?.getAttribute('type') !== 'submit'
          ) {
            e.preventDefault();
          }
        }}
        className="space-y-3"
      >
        {/* Search + Mode + Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(mapArKeysToEn(e.target.value))}
              onKeyDown={(e) => {
                handleForceEnglishKeyDown(e, setSearchQuery);
                if (e.defaultPrevented) return;
                if (e.key === 'Enter') {
                  e.preventDefault();
                  e.stopPropagation();
                  if (activeTab === 'custom' && firstSelectableCustomPanel) {
                    handleToggleCustomPanel(firstSelectableCustomPanel);
                    return;
                  }
                  if (firstSelectableTest) {
                    toggleSelectItem(firstSelectableTest);
                  }
                }
              }}
              placeholder="ابحث عن اسم أو كود التحليل... (مثل: AST, Urea, HCV, LDL)"
              className="w-full pl-3 pr-8 py-2 text-xs font-semibold border border-slate-300 rounded-xl bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
            />
            <Search
              className="w-3.5 h-3.5 absolute right-2.5 top-2.5 text-slate-400 pointer-events-none"
              strokeWidth={2}
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-pill border border-slate-200 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setSearchMode('contains')}
              className={`px-2.5 py-1 rounded-pill transition cursor-pointer ${
                searchMode === 'contains' ? 'brand-blue-pill text-white' : 'text-slate-600'
              }`}
            >
              يحتوي
            </button>
            <button
              type="button"
              onClick={() => setSearchMode('starts_with')}
              className={`px-2.5 py-1 rounded-pill transition cursor-pointer ${
                searchMode === 'starts_with' ? 'brand-blue-pill text-white' : 'text-slate-600'
              }`}
            >
              يبدأ بـ
            </button>
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-pill border border-slate-200 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-2.5 py-1 rounded-pill inline-flex items-center gap-1 transition cursor-pointer ${
                activeTab === 'all' ? 'brand-blue-pill text-white' : 'text-slate-600'
              }`}
            >
              <ClipboardList className="w-3 h-3" />
              <span>All ({filteredCatalog.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('grouped')}
              className={`px-2.5 py-1 rounded-pill inline-flex items-center gap-1 transition cursor-pointer ${
                activeTab === 'grouped' ? 'brand-blue-pill text-white' : 'text-slate-600'
              }`}
            >
              <Layers className="w-3 h-3" />
              <span>الأقسام</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('custom')}
              className={`px-2.5 py-1 rounded-pill inline-flex items-center gap-1 transition cursor-pointer ${
                activeTab === 'custom' ? 'brand-blue-pill text-white' : 'text-slate-600'
              }`}
            >
              <Star className="w-3 h-3" />
              <span>باقات ({filteredCustomPanels.length})</span>
            </button>
          </div>
        </div>

        {/* Selected Queue Pills */}
        {selectedItems.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 bg-blue-50/80 border border-blue-200 rounded-xl p-2">
            <span className="text-[11px] font-bold text-blue-800 ml-1">
              المختار للإضافة ({selectedItems.length}):
            </span>
            {selectedItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleSelectItem(item)}
                className="inline-flex items-center gap-1 text-[11px] font-bold bg-blue-600 text-white px-2.5 py-0.5 rounded-pill hover:bg-blue-700 cursor-pointer"
              >
                <span>{item.name}</span>
                <X className="w-3 h-3" />
              </button>
            ))}
          </div>
        )}

        {/* Catalog List */}
        <div className="max-h-[45vh] overflow-y-auto pr-1 space-y-3">
          {loadingCatalog ? (
            <div className="text-center py-10 text-xs text-slate-500">
              جاري تحميل قائمة التحاليل...
            </div>
          ) : activeTab === 'all' ? (
            filteredCatalog.length === 0 ? (
              <div className="text-center py-10 text-xs text-slate-400">
                لا توجد تحاليل مطابقة للبحث
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {filteredCatalog.map((test) => renderModalTestCard(test))}
              </div>
            )
          ) : activeTab === 'grouped' ? (
            Object.keys(departmentCatalog).length === 0 ? (
              <div className="text-center py-10 text-xs text-slate-400">
                لا توجد تحاليل مطابقة للبحث
              </div>
            ) : (
              Object.entries(departmentCatalog).map(([deptKey, deptTests]) => {
                const theme = getDepartmentTheme(deptKey);
                const selectedInGroup = deptTests.filter((t) =>
                  selectedItems.some((s) => s.id === t.id)
                ).length;

                return (
                  <div
                    key={deptKey}
                    className="rounded-2xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden"
                  >
                    <div className="flex items-center justify-between gap-2 px-3.5 py-2 bg-slate-50/95 border-b border-slate-200/80">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                        <span className="text-[11px] font-extrabold uppercase tracking-wide text-slate-800 truncate">
                          {theme.titleEn}
                          <span className="text-slate-500 font-arabic font-semibold normal-case mr-1.5 ml-1.5">
                            • {theme.titleAr}
                          </span>
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {selectedInGroup > 0 && (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-pill bg-blue-50 text-blue-700 border border-blue-200">
                            {selectedInGroup} محدد
                          </span>
                        )}
                        <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-pill bg-white text-slate-600 border border-slate-200">
                          {deptTests.length}
                        </span>
                      </div>
                    </div>

                    <div className="p-2.5 bg-slate-50/35 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {deptTests.map((test) => renderModalTestCard(test))}
                    </div>
                  </div>
                );
              })
            )
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {filteredCustomPanels.map((panel) => {
                const panelTests = resolveCustomPanelTests(panel, clinicalCatalog).filter(
                  (t) => !isClinicalTestInOrder(t, orderTests)
                );
                const selectedCount = panelTests.filter((t) =>
                  selectedItems.some((s) => s.id === t.id)
                ).length;
                const allDone = panelTests.length === 0;
                const allSel = !allDone && selectedCount === panelTests.length;

                return (
                  <button
                    key={panel.id}
                    type="button"
                    disabled={allDone}
                    onClick={() => handleToggleCustomPanel(panel)}
                    className={`text-left p-3 rounded-xl border transition-[background-color,border-color,color,box-shadow,transform] flex flex-col justify-between gap-1.5 ${
                      allDone
                        ? 'bg-slate-100 border-slate-200 text-slate-400 opacity-65 cursor-not-allowed'
                        : allSel
                        ? 'brand-blue-pill border-blue-600 text-white font-bold cursor-pointer'
                        : selectedCount > 0
                        ? 'bg-blue-50/60 border-blue-300 text-slate-900 cursor-pointer'
                        : 'bg-white border-slate-200/90 hover:border-blue-300 hover:bg-slate-50/70 text-slate-900 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-extrabold leading-snug">
                        {panel.nameAr || panel.name}
                      </span>
                      <span className="text-[11px] font-mono font-bold shrink-0">
                        {allDone ? 'مضافة' : `${selectedCount}/${panelTests.length}`}
                      </span>
                    </div>
                    {panel.nameAr && panel.name && (
                      <div className={`text-[11px] font-mono ${allSel ? 'text-white/80' : 'text-slate-500'}`}>
                        {panel.name}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center pt-3 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-200 rounded-pill text-xs text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
          >
            إغلاق
          </button>
          <button
            type="submit"
            disabled={submitting || selectedItems.length === 0}
            className="px-5 py-2 brand-blue-pill hover:brightness-105 disabled:opacity-40 text-white rounded-pill text-xs font-bold shadow-brand-blue inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
            <span>
              {submitting
                ? 'جاري الإضافة...'
                : `تأكيد إضافة (${selectedItems.length}) للطلب`}
            </span>
          </button>
        </div>
      </form>
    </MotionModal>
  );
}
