'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Loader2,
  Lock,
  Plus,
  Save,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { easeApple } from '@/components/ui/Motion';
import { selectMatchingReferenceRange } from '@/lib/referenceRangeHelper';

interface RangeDraft {
  id?: string;
  gender: 'both' | 'male' | 'female';
  ageMin: string;
  ageMax: string;
  ageUnit: 'years' | 'months' | 'days';
  lowValue: string;
  highValue: string;
  criticalLow: string;
  criticalHigh: string;
  normalText: string;
  displayText: string;
}

interface ReferenceRangeModalProps {
  test: any | null;
  patientGender?: string | null;
  patientAgeYears?: number | null;
  patientAgeValue?: number | null;
  patientAgeUnit?: string | null;
  onClose: () => void;
  onSaved: (updatedTest: any) => void;
}

function buildDisplayPreview(low: string, high: string, unit: string, normalText: string): string {
  const l = low.trim();
  const h = high.trim();
  const u = unit.trim();
  const n = normalText.trim();
  if (l && h) return `${l} - ${h}${u ? ` ${u}` : ''}`;
  if (h) return `Up to ${h}${u ? ` ${u}` : ''}`;
  if (l) return `>= ${l}${u ? ` ${u}` : ''}`;
  return n;
}

function toDraft(r: any): RangeDraft {
  const gRaw = String(r?.gender || 'both').toLowerCase();
  const gender: 'both' | 'male' | 'female' =
    gRaw === 'male' ? 'male' : gRaw === 'female' ? 'female' : 'both';
  const uRaw = String(r?.ageUnit || 'years').toLowerCase();
  const ageUnit: 'years' | 'months' | 'days' =
    uRaw === 'days' ? 'days' : uRaw === 'months' ? 'months' : 'years';
  return {
    id: r?.id,
    gender,
    ageMin: r?.ageMin !== null && r?.ageMin !== undefined ? String(r.ageMin) : '0',
    ageMax: r?.ageMax !== null && r?.ageMax !== undefined ? String(r.ageMax) : '120',
    ageUnit,
    lowValue: r?.lowValue !== null && r?.lowValue !== undefined ? String(r.lowValue) : '',
    highValue: r?.highValue !== null && r?.highValue !== undefined ? String(r.highValue) : '',
    criticalLow: r?.criticalLow !== null && r?.criticalLow !== undefined ? String(r.criticalLow) : '',
    criticalHigh: r?.criticalHigh !== null && r?.criticalHigh !== undefined ? String(r.criticalHigh) : '',
    normalText: r?.normalText || '',
    displayText: r?.displayText || '',
  };
}

export default function ReferenceRangeModal({
  test,
  patientGender,
  patientAgeYears,
  patientAgeValue,
  patientAgeUnit,
  onClose,
  onSaved,
}: ReferenceRangeModalProps) {
  const { hasRole } = useAuth();
  const isAdmin = hasRole(['admin']);

  const [mounted, setMounted] = useState(false);
  const [unit, setUnit] = useState('');
  const [defaultValues, setDefaultValues] = useState('');
  const [rules, setRules] = useState<RangeDraft[]>([]);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!test) return;
    setUnit(test.unit || '');
    setDefaultValues(test.defaultValues || '');
    setRules(Array.isArray(test.referenceRanges) ? test.referenceRanges.map(toDraft) : []);
    setErrorMsg(null);
  }, [test]);

  useEffect(() => {
    if (!test) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, { capture: true });
    return () => window.removeEventListener('keydown', onKey, { capture: true });
  }, [test, onClose]);

  if (!mounted) return null;

  const matchedRule = test
    ? selectMatchingReferenceRange(
        rules.map((r, idx) => ({
          ...r,
          id: r.id || `draft-${idx}`,
          ageMin: Number(r.ageMin) || 0,
          ageMax: Number(r.ageMax) || 120,
          lowValue: r.lowValue !== '' ? Number(r.lowValue) : null,
          highValue: r.highValue !== '' ? Number(r.highValue) : null,
          criticalLow: r.criticalLow !== '' ? Number(r.criticalLow) : null,
          criticalHigh: r.criticalHigh !== '' ? Number(r.criticalHigh) : null,
        })),
        patientGender,
        patientAgeYears,
        patientAgeValue,
        patientAgeUnit
      )
    : null;

  const updateRule = (idx: number, patch: Partial<RangeDraft>) => {
    setRules((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const addRule = () => {
    setRules((prev) => [
      ...prev,
      {
        gender: 'both',
        ageMin: '0',
        ageMax: '120',
        ageUnit: 'years',
        lowValue: '',
        highValue: '',
        criticalLow: '',
        criticalHigh: '',
        normalText: '',
        displayText: '',
      },
    ]);
  };

  const removeRule = (idx: number) => {
    setRules((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    if (!test || !isAdmin) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const payload = {
        unit: unit.trim(),
        defaultValues: defaultValues.trim(),
        referenceRanges: rules.map((r) => ({
          gender: r.gender,
          ageMin: r.ageMin === '' ? 0 : Number(r.ageMin),
          ageMax: r.ageMax === '' ? 120 : Number(r.ageMax),
          ageUnit: r.ageUnit,
          lowValue: r.lowValue.trim() === '' ? null : Number(r.lowValue),
          highValue: r.highValue.trim() === '' ? null : Number(r.highValue),
          criticalLow: r.criticalLow.trim() === '' ? null : Number(r.criticalLow),
          criticalHigh: r.criticalHigh.trim() === '' ? null : Number(r.criticalHigh),
          normalText: r.normalText.trim() || null,
          displayText:
            r.displayText.trim() ||
            buildDisplayPreview(r.lowValue, r.highValue, unit, r.normalText),
        })),
      };

      const res = await fetch(`/api/tests/${encodeURIComponent(test.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error || 'تعذر حفظ القيم المرجعية');
      }

      const updated = await res.json();
      onSaved(updated);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'حدث خطأ أثناء الحفظ');
    } finally {
      setSaving(false);
    }
  };

  const patientAgeBadge =
    patientAgeValue !== null && patientAgeValue !== undefined
      ? `${patientAgeValue} ${patientAgeUnit || 'years'}`
      : patientAgeYears !== null && patientAgeYears !== undefined
      ? `${patientAgeYears} years`
      : null;

  return createPortal(
    <AnimatePresence>
      {test && (
        <div
          className="fixed inset-0 z-[110] flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto"
          dir="rtl"
          role="dialog"
          aria-modal="true"
          aria-label="تعديل المدى الطبيعي"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.2, ease: easeApple }}
            className="relative z-10 w-full max-w-4xl bg-white rounded-[24px] border border-[#EAEAEA] shadow-2xl overflow-hidden my-auto max-h-[92dvh] flex flex-col"
          >
            {/* Vora Modal Header */}
            <div className="px-5 py-4 bg-white border-b border-[#F0F0F0] flex items-start justify-between gap-3 shrink-0">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-[14px] bg-[#EEF2FF] text-[#2953E8] flex items-center justify-center shrink-0">
                  <SlidersHorizontal className="w-5 h-5" strokeWidth={2.1} />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-[#0F0F0F] truncate">
                      إعدادات المدى الطبيعي (Reference Range)
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EEF2FF] text-[#2953E8] font-mono text-[11px] font-bold">
                      {test.code}
                    </span>
                  </div>
                  <div className="text-xs text-[#656565] mt-0.5 flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#0F0F0F]" dir="ltr">{test.name}</span>
                    {test.nameAr && <span>• {test.nameAr}</span>}
                    {patientGender && (
                      <span className="px-2 py-0.5 rounded-full bg-[#F8F8F8] border border-[#EAEAEA] text-[10px] font-semibold text-[#404040]" dir="ltr">
                        Patient: {patientGender}
                        {patientAgeBadge ? ` · ${patientAgeBadge}` : ''}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                aria-label="Close"
                onClick={onClose}
                className="modal-close-btn w-9 h-9 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] text-[#555555] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1 bg-[#F8F9FC]">
              {!isAdmin && (
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-[16px] bg-[#FFF2EB] border border-[#FFE1CC] text-[#A85B1C] text-xs font-semibold">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>عرض فقط — تعديل وحفظ القيم المرجعية متاح لحساب المدير (Admin) فقط.</span>
                </div>
              )}

              {errorMsg && (
                <div className="px-3.5 py-2.5 rounded-[16px] bg-[#FFEBEB] border border-[#FFCACA] text-[#C62828] text-xs font-semibold">
                  {errorMsg}
                </div>
              )}

              {/* Unit & Default Value (RealLab testunit & default) */}
              <div className="bg-white rounded-[20px] border border-[#F0F0F0] p-4 shadow-vora-card grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#656565] mb-1">
                    وحدة القياس (Unit)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    disabled={!isAdmin}
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="e.g. mg/dL, g/dL, U/L"
                    className="w-full h-10 px-3 rounded-xl bg-[#F8F8F8] border border-[#EAEAEA] text-sm font-mono font-semibold text-[#0F0F0F] focus:outline-none focus:border-[#2953E8] focus:ring-2 focus:ring-[#2953E8]/15 disabled:opacity-65"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#656565] mb-1">
                    القيمة الافتراضية (Default Value)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    disabled={!isAdmin}
                    value={defaultValues}
                    onChange={(e) => setDefaultValues(e.target.value)}
                    placeholder="e.g. Negative, Absent, Normal"
                    className="w-full h-10 px-3 rounded-xl bg-[#F8F8F8] border border-[#EAEAEA] text-sm font-semibold text-[#0F0F0F] focus:outline-none focus:border-[#2953E8] focus:ring-2 focus:ring-[#2953E8]/15 disabled:opacity-65"
                  />
                </div>
              </div>

              {/* Rules List Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#0F0F0F]">
                    قواعد المدى الطبيعي حسب الجنس والعمر
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#EEF2FF] text-[#2953E8] font-mono text-[11px] font-bold">
                    {rules.length}
                  </span>
                </div>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={addRule}
                    className="h-9 px-3.5 rounded-full bg-[#E7ECFF] hover:bg-[#DCE4FF] text-[#2953E8] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" strokeWidth={2.4} />
                    <span>إضافة مدى جديد</span>
                  </button>
                )}
              </div>

              {/* Rules Cards (RealLab normalrange structure in Vora design) */}
              <div className="space-y-3">
                {rules.length === 0 ? (
                  <div className="bg-white rounded-[20px] border border-dashed border-[#D8DCE6] py-10 px-4 text-center space-y-1.5">
                    <div className="text-sm font-bold text-[#404040]">لا توجد قيم مرجعية مسجلة لهذا التحليل</div>
                    <div className="text-xs text-[#858585]">
                      {isAdmin
                        ? 'اضغط «إضافة مدى جديد» لإضافة قاعدة حسب الجنس والعمر.'
                        : 'لم يتم إضافة قيم مرجعية لهذا التحليل بعد.'}
                    </div>
                  </div>
                ) : (
                  rules.map((rule, idx) => {
                    const ruleKey = rule.id || `draft-${idx}`;
                    const isMatched = matchedRule?.id === ruleKey;

                    return (
                      <div
                        key={ruleKey}
                        className={`bg-white rounded-[20px] border p-3.5 sm:p-4 space-y-3 shadow-vora-card transition-colors ${
                          isMatched
                            ? 'border-[#54D969] ring-1 ring-[#54D969]/30'
                            : 'border-[#F0F0F0]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#F2F3F7]">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-[#F4F4F4] text-[#404040] font-mono text-[11px] font-bold flex items-center justify-center">
                              {idx + 1}
                            </span>
                            <span className="text-xs font-bold text-[#0F0F0F]">قاعدة مرجعية</span>
                            {isMatched && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E2FFE7] text-[#379941] text-[10px] font-bold">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>مطابق للمريض الحالي</span>
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            {isAdmin && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const gen = buildDisplayPreview(
                                      rule.lowValue,
                                      rule.highValue,
                                      unit,
                                      rule.normalText
                                    );
                                    if (gen) updateRule(idx, { displayText: gen });
                                  }}
                                  className="h-7 px-2.5 rounded-full bg-[#F4F6FC] hover:bg-[#EEF2FF] text-[#2953E8] text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                                  title="توليد نص العرض تلقائياً من الحد الأدنى والأعلى والوحدة"
                                >
                                  <Sparkles className="w-3 h-3" />
                                  <span>توليد النص</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeRule(idx)}
                                  className="w-7 h-7 rounded-full bg-[#FFEBEB] hover:bg-[#FFD6D6] text-[#FF4C41] flex items-center justify-center cursor-pointer transition-colors"
                                  title="حذف هذه القاعدة"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Row 1: Sex + Age Range + Age Unit */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5" dir="ltr">
                          <div>
                            <label className="block text-[10px] font-bold text-[#858585] mb-1">Sex / Gender</label>
                            <select
                              disabled={!isAdmin}
                              value={rule.gender}
                              onChange={(e) =>
                                updateRule(idx, {
                                  gender: e.target.value as 'both' | 'male' | 'female',
                                })
                              }
                              className="w-full h-9 px-2.5 rounded-xl bg-[#F8F8F8] border border-[#EAEAEA] text-xs font-semibold text-[#0F0F0F] focus:outline-none focus:border-[#2953E8] disabled:opacity-65"
                            >
                              <option value="both">All / Both</option>
                              <option value="male">Male</option>
                              <option value="female">Female</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-[#858585] mb-1">Age From</label>
                            <input
                              type="number"
                              step="any"
                              disabled={!isAdmin}
                              value={rule.ageMin}
                              onChange={(e) => updateRule(idx, { ageMin: e.target.value })}
                              className="w-full h-9 px-2.5 rounded-xl bg-[#F8F8F8] border border-[#EAEAEA] text-xs font-mono font-semibold text-center text-[#0F0F0F] focus:outline-none focus:border-[#2953E8] disabled:opacity-65"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-[#858585] mb-1">Age To</label>
                            <input
                              type="number"
                              step="any"
                              disabled={!isAdmin}
                              value={rule.ageMax}
                              onChange={(e) => updateRule(idx, { ageMax: e.target.value })}
                              className="w-full h-9 px-2.5 rounded-xl bg-[#F8F8F8] border border-[#EAEAEA] text-xs font-mono font-semibold text-center text-[#0F0F0F] focus:outline-none focus:border-[#2953E8] disabled:opacity-65"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-[#858585] mb-1">Age Unit</label>
                            <select
                              disabled={!isAdmin}
                              value={rule.ageUnit}
                              onChange={(e) =>
                                updateRule(idx, {
                                  ageUnit: e.target.value as 'years' | 'months' | 'days',
                                })
                              }
                              className="w-full h-9 px-2.5 rounded-xl bg-[#F8F8F8] border border-[#EAEAEA] text-xs font-semibold text-[#0F0F0F] focus:outline-none focus:border-[#2953E8] disabled:opacity-65"
                            >
                              <option value="years">Years</option>
                              <option value="months">Months</option>
                              <option value="days">Days</option>
                            </select>
                          </div>
                        </div>

                        {/* Row 2: Low / High / Critical Low / Critical High / Normal Text */}
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5" dir="ltr">
                          <div>
                            <label className="block text-[10px] font-bold text-[#2953E8] mb-1">Low Limit</label>
                            <input
                              type="number"
                              step="any"
                              disabled={!isAdmin}
                              value={rule.lowValue}
                              onChange={(e) => updateRule(idx, { lowValue: e.target.value })}
                              placeholder="—"
                              className="w-full h-9 px-2.5 rounded-xl bg-[#F8F8F8] border border-[#EAEAEA] text-xs font-mono font-bold text-center text-[#2953E8] focus:outline-none focus:border-[#2953E8] disabled:opacity-65"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-[#FF4C41] mb-1">High Limit</label>
                            <input
                              type="number"
                              step="any"
                              disabled={!isAdmin}
                              value={rule.highValue}
                              onChange={(e) => updateRule(idx, { highValue: e.target.value })}
                              placeholder="—"
                              className="w-full h-9 px-2.5 rounded-xl bg-[#F8F8F8] border border-[#EAEAEA] text-xs font-mono font-bold text-center text-[#FF4C41] focus:outline-none focus:border-[#2953E8] disabled:opacity-65"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-[#858585] mb-1">Critical Low</label>
                            <input
                              type="number"
                              step="any"
                              disabled={!isAdmin}
                              value={rule.criticalLow}
                              onChange={(e) => updateRule(idx, { criticalLow: e.target.value })}
                              placeholder="—"
                              className="w-full h-9 px-2.5 rounded-xl bg-[#FFF6F6] border border-[#FAD4D4] text-xs font-mono font-semibold text-center text-[#C62828] focus:outline-none focus:border-[#FF4C41] disabled:opacity-65"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-[#858585] mb-1">Critical High</label>
                            <input
                              type="number"
                              step="any"
                              disabled={!isAdmin}
                              value={rule.criticalHigh}
                              onChange={(e) => updateRule(idx, { criticalHigh: e.target.value })}
                              placeholder="—"
                              className="w-full h-9 px-2.5 rounded-xl bg-[#FFF6F6] border border-[#FAD4D4] text-xs font-mono font-semibold text-center text-[#C62828] focus:outline-none focus:border-[#FF4C41] disabled:opacity-65"
                            />
                          </div>

                          <div className="col-span-2 sm:col-span-1">
                            <label className="block text-[10px] font-bold text-[#858585] mb-1">Normal Text</label>
                            <input
                              type="text"
                              disabled={!isAdmin}
                              value={rule.normalText}
                              onChange={(e) => updateRule(idx, { normalText: e.target.value })}
                              placeholder="Negative"
                              className="w-full h-9 px-2.5 rounded-xl bg-[#F8F8F8] border border-[#EAEAEA] text-xs font-semibold text-center text-[#379941] focus:outline-none focus:border-[#2953E8] disabled:opacity-65"
                            />
                          </div>
                        </div>

                        {/* Row 3: Multi-line Display Reference Text (RealLab normalrang) */}
                        <div dir="ltr">
                          <label className="block text-[10px] font-bold text-[#858585] mb-1">
                            Display Reference Text (Shown in Workstation &amp; Printed Report)
                          </label>
                          <textarea
                            rows={2}
                            disabled={!isAdmin}
                            value={rule.displayText}
                            onChange={(e) => updateRule(idx, { displayText: e.target.value })}
                            placeholder="e.g. 12.0 - 16.0 g/dL  (supports multi-line text like RealLab)"
                            className="w-full px-3 py-2 rounded-xl bg-[#F8F8F8] border border-[#EAEAEA] text-xs font-mono text-[#0F0F0F] focus:outline-none focus:border-[#2953E8] focus:ring-2 focus:ring-[#2953E8]/15 disabled:opacity-65"
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-3.5 bg-white border-t border-[#F0F0F0] flex items-center justify-between gap-2 shrink-0">
              <span className="text-[11px] text-[#858585] hidden sm:inline">
                {isAdmin
                  ? 'يتم تحديث المدى وإعادة تقييم النتيجة فوراً بدون مغادرة شاشة المريض.'
                  : 'اضغط Esc للإغلاق.'}
              </span>
              <div className="flex items-center gap-2 mr-auto">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 px-4 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] text-[#404040] text-xs font-bold cursor-pointer transition-colors"
                >
                  {isAdmin ? 'إلغاء (Esc)' : 'إغلاق'}
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSave}
                    className="h-10 px-5 rounded-full brand-blue-pill text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" strokeWidth={2.2} />
                    )}
                    <span>{saving ? 'جاري الحفظ...' : 'حفظ المدى الطبيعي'}</span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
