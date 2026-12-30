'use client';

import React, { useMemo, useState } from 'react';
import {
  Baby,
  Check,
  HeartPulse,
  Pill,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useFeedback } from '@/components/ui/Feedback';

export interface CommercialNameSlot {
  name: string;
  print: boolean;
}

export interface CultureAntibioticRow {
  id: string;
  cultureCode: string;
  cultureName: string;
  antiNum: number;
  symbol: string;
  scientificName: string;
  sensitivityThreshold: string;
  unit: string;
  allowPregnant: boolean;
  allowChildren: boolean;
  commercialNames: CommercialNameSlot[];
}

export interface AntibioticMasterRow {
  id: string;
  symbol: string;
  scientificName: string;
}

export interface CulturePresetMeta {
  code: string;
  name: string;
  microTitle: string;
  samples: string[];
  organisms: string[];
  conditions: string[];
  colonyCounts: string[];
  defaultSample: string;
  defaultOrganism: string;
  defaultCondition: string;
  defaultColony: string;
  microItems: Array<{ label: string; refRange: string; options: string[] }>;
}

interface AntibioticsManagerPanelProps {
  cultures: CulturePresetMeta[];
  masterList: AntibioticMasterRow[];
  cultureAntibiotics: CultureAntibioticRow[];
  initialCultureCode?: string;
  onRefreshData: () => Promise<void>;
}

function empty8Slots(): CommercialNameSlot[] {
  return Array.from({ length: 8 }, () => ({ name: '', print: false }));
}

function pad8Slots(slots?: CommercialNameSlot[]): CommercialNameSlot[] {
  const padded = empty8Slots();
  if (Array.isArray(slots)) {
    slots.slice(0, 8).forEach((s, i) => {
      padded[i] = { name: s?.name || '', print: Boolean(s?.print) };
    });
  }
  return padded;
}

export default function AntibioticsManagerPanel({
  cultures,
  masterList,
  cultureAntibiotics,
  initialCultureCode = '100',
  onRefreshData,
}: AntibioticsManagerPanelProps) {
  const { confirm } = useFeedback();
  const [selectedCultureCode, setSelectedCultureCode] = useState(
    cultures.find((c) => c.code === initialCultureCode)?.code || cultures[0]?.code || '100'
  );
  const [masterSearch, setMasterSearch] = useState('');
  const [cultureSearchBy, setCultureSearchBy] = useState<'abbr' | 'scientific'>('abbr');
  const [cultureSearch, setCultureSearch] = useState('');

  // Form state (replicates bottom panel of Image 13)
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [symbol, setSymbol] = useState('');
  const [scientificName, setScientificName] = useState('');
  const [sensitivityThreshold, setSensitivityThreshold] = useState('> 18 mm');
  const [allowPregnant, setAllowPregnant] = useState(true);
  const [allowChildren, setAllowChildren] = useState(true);
  const [commercialSlots, setCommercialSlots] = useState<CommercialNameSlot[]>(empty8Slots());

  // Quick Add Master antibiotic modal/inline
  const [showNewMaster, setShowNewMaster] = useState(false);
  const [newMasterSym, setNewMasterSym] = useState('');
  const [newMasterSci, setNewMasterSci] = useState('');

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const selectedCulture = cultures.find((c) => c.code === selectedCultureCode) || cultures[0];

  const rowsForCulture = useMemo(() => {
    const q = cultureSearch.trim().toLowerCase();
    return cultureAntibiotics
      .filter((r) => r.cultureCode === selectedCultureCode)
      .filter((r) => {
        if (!q) return true;
        if (cultureSearchBy === 'abbr') {
          return r.symbol.toLowerCase().includes(q) || r.scientificName.toLowerCase().includes(q);
        }
        return r.scientificName.toLowerCase().includes(q);
      });
  }, [cultureAntibiotics, selectedCultureCode, cultureSearch, cultureSearchBy]);

  const filteredMaster = useMemo(() => {
    const q = masterSearch.trim().toLowerCase();
    if (!q) return masterList;
    return masterList.filter(
      (m) => m.symbol.toLowerCase().includes(q) || m.scientificName.toLowerCase().includes(q)
    );
  }, [masterList, masterSearch]);

  const handleSelectRow = (row: CultureAntibioticRow) => {
    setSelectedRowId(row.id);
    setSymbol(row.symbol || '');
    setScientificName(row.scientificName || '');
    setSensitivityThreshold(row.sensitivityThreshold || '> 18 mm');
    setAllowPregnant(row.allowPregnant);
    setAllowChildren(row.allowChildren);
    setCommercialSlots(pad8Slots(row.commercialNames));
    setNotice(null);
  };

  const handleClearFormForNew = () => {
    setSelectedRowId(null);
    setSymbol('');
    setScientificName('');
    setSensitivityThreshold('> 18 mm');
    setAllowPregnant(true);
    setAllowChildren(true);
    setCommercialSlots(empty8Slots());
    setNotice(null);
  };

  const handlePickFromMaster = (m: AntibioticMasterRow) => {
    const existing = cultureAntibiotics.find(
      (r) =>
        r.cultureCode === selectedCultureCode &&
        r.scientificName.toLowerCase() === m.scientificName.toLowerCase()
    );
    if (existing) {
      handleSelectRow(existing);
      setNotice({ type: 'ok', text: `تم تحديد "${m.scientificName}" الموجود بالفعل في هذه المزرعة` });
      return;
    }
    setSelectedRowId(null);
    setSymbol(m.symbol);
    setScientificName(m.scientificName);
    setSensitivityThreshold('> 18 mm');
    setAllowPregnant(true);
    setAllowChildren(true);
    setCommercialSlots(empty8Slots());
    setNotice({
      type: 'ok',
      text: `جاهز لإضافة "${m.scientificName}" إلى ${selectedCulture?.name || selectedCultureCode}`,
    });
  };

  const handleSaveNewOrUpsert = async (mode: 'create' | 'update') => {
    if (!scientificName.trim()) {
      setNotice({ type: 'err', text: 'يرجى إدخال الاسم العلمي للمضاد الحيوي (Scientific Name)' });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const payload = {
        id: selectedRowId,
        cultureCode: selectedCultureCode,
        cultureName: selectedCulture?.name || `Culture ${selectedCultureCode}`,
        symbol: symbol.trim(),
        scientificName: scientificName.trim(),
        sensitivityThreshold: sensitivityThreshold.trim() || '> 18 mm',
        allowPregnant,
        allowChildren,
        commercialNames: commercialSlots,
      };
      const res = await fetch('/api/antibiotics', {
        method: mode === 'update' && selectedRowId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل الحفظ');
      await onRefreshData();
      setSelectedRowId(data.id);
      setNotice({
        type: 'ok',
        text:
          mode === 'update'
            ? `تم تعديل بيانات "${scientificName}" بنجاح`
            : `تم حفظ وإضافة "${scientificName}" للمزرعة بنجاح`,
      });
    } catch (e: any) {
      setNotice({ type: 'err', text: e.message || 'حدث خطأ أثناء الحفظ' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteRow = async () => {
    if (!selectedRowId) {
      setNotice({ type: 'err', text: 'اختر مضاداً حيوياً من جدول المزرعة أولاً لحذفه' });
      return;
    }
    if (!(await confirm({ title: 'حذف المضاد الحيوي', message: `حذف "${scientificName}" من ${selectedCulture?.name}؟`, confirmLabel: 'حذف', danger: true }))) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/antibiotics?id=${encodeURIComponent(selectedRowId)}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('فشل الحذف');
      await onRefreshData();
      handleClearFormForNew();
      setNotice({ type: 'ok', text: `تم حذف المضاد الحيوي من ${selectedCulture?.name}` });
    } catch (e: any) {
      setNotice({ type: 'err', text: e.message || 'تعذر الحذف' });
    } finally {
      setBusy(false);
    }
  };

  const handleAddMaster = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMasterSym.trim() || !newMasterSci.trim()) return;
    setBusy(true);
    try {
      const res = await fetch('/api/antibiotics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_master',
          symbol: newMasterSym.trim().toUpperCase(),
          scientificName: newMasterSci.trim(),
        }),
      });
      if (!res.ok) throw new Error('فشل إضافة المضاد الدولي');
      await onRefreshData();
      setNewMasterSym('');
      setNewMasterSci('');
      setShowNewMaster(false);
      setNotice({ type: 'ok', text: 'تمت إضافة المضاد الدولي إلى القائمة المرجعية' });
    } catch (e: any) {
      setNotice({ type: 'err', text: e.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header matching RealLab Image 13 — high contrast in both light & dark modes */}
      <div className="rounded-2xl border border-slate-200/80 p-4 sm:p-5 bg-white shadow-vora-card">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[#EEF2FF] border border-[#DCE4FF] flex items-center justify-center shrink-0">
              <Pill className="w-6 h-6 text-[#2953E8]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                نافذة المضادات الحيوية للمزارع <bdi dir="ltr" className="text-slate-500 font-semibold text-sm">(Antibiotics Manager)</bdi>
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                يمكن من هذه النافذة إدخال وتعديل المضادات الحيوية الخاصة بكل مزرعة وتحديد الأسماء التجارية المراد عرضها وهل يصلح للحوامل أو الأطفال أم لا.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3 w-full lg:w-auto shrink-0" dir="ltr">
            <label className="text-xs font-bold text-slate-700 shrink-0">Culture:</label>
            <select
              value={selectedCultureCode}
              onChange={(e) => {
                setSelectedCultureCode(e.target.value);
                handleClearFormForNew();
              }}
              className="w-full sm:w-auto max-w-full min-w-0 min-h-[42px] sm:min-h-[40px] px-3 py-1.5 rounded-xl bg-white text-slate-900 font-bold text-base sm:text-xs border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/30 truncate"
            >
              {cultures.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
            <div className="self-start sm:self-auto px-3 py-1.5 rounded-xl bg-[#EEF2FF] border border-[#DCE4FF] text-[#2953E8] text-xs font-mono font-bold whitespace-nowrap">
              Antibiotics No.: {cultureAntibiotics.filter((r) => r.cultureCode === selectedCultureCode).length}
            </div>
          </div>
        </div>
      </div>

      {notice && (
        <div
          className={`px-4 py-2.5 rounded-xl text-xs font-bold border flex items-center justify-between ${
            notice.type === 'ok'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} className="text-[11px] opacity-70 hover:opacity-100 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Dual Pane Layout matching Image 13: Left International Catalog (95) | Right Culture Catalog (36) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Left Pane: International Antibiotics Master (95) */}
        <div className="xl:col-span-4 glass-panel rounded-2xl border border-slate-200/80 overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200/80 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-slate-800">
                International Antibiotic ({masterList.length})
              </span>
              <button
                type="button"
                onClick={() => setShowNewMaster((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-pill bg-blue-50 text-blue-700 hover:bg-blue-100 text-[11px] font-bold cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>دولي جديد</span>
              </button>
            </div>
            {showNewMaster && (
              <form onSubmit={handleAddMaster} className="flex items-center gap-1.5 bg-white p-2 rounded-xl border border-blue-200">
                <input
                  type="text"
                  placeholder="Symb."
                  value={newMasterSym}
                  onChange={(e) => setNewMasterSym(e.target.value)}
                  className="w-16 px-2 py-1 border rounded text-xs font-mono"
                  dir="ltr"
                />
                <input
                  type="text"
                  placeholder="Scientific Name"
                  value={newMasterSci}
                  onChange={(e) => setNewMasterSci(e.target.value)}
                  className="flex-1 min-w-0 px-2 py-1 border rounded text-xs"
                  dir="ltr"
                />
                <button type="submit" disabled={busy} className="px-2.5 py-1 rounded bg-blue-600 text-white text-[11px] font-bold">
                  إضافة
                </button>
              </form>
            )}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={masterSearch}
                onChange={(e) => setMasterSearch(e.target.value)}
                placeholder="بحث في القائمة الدولية..."
                className="w-full pr-8 pl-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="overflow-y-auto max-h-[380px] divide-y divide-slate-100" dir="ltr">
            <div className="grid grid-cols-12 px-3 py-1.5 bg-slate-100/80 text-[10px] font-extrabold text-slate-600 sticky top-0">
              <div className="col-span-3">Symb.</div>
              <div className="col-span-7">Scientific Name</div>
              <div className="col-span-2 text-center">نقل</div>
            </div>
            {filteredMaster.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => handlePickFromMaster(m)}
                className="w-full grid grid-cols-12 items-center px-3 py-1.5 text-left text-xs hover:bg-blue-50/70 transition cursor-pointer"
              >
                <span className="col-span-3 font-mono font-bold text-blue-700 truncate">{m.symbol}</span>
                <span className="col-span-7 text-slate-800 font-medium truncate">{m.scientificName}</span>
                <span className="col-span-2 text-center text-[10px] font-bold text-blue-600">+</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right Pane: Configured Antibiotics in Active Culture + Bottom Editor */}
        <div className="xl:col-span-8 space-y-4">
          <div className="glass-panel rounded-2xl border border-slate-200/80 overflow-hidden">
            <div className="px-3.5 sm:px-4 py-3 bg-slate-50 border-b border-slate-200/80 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto min-w-0" dir="ltr">
                <select
                  value={cultureSearchBy}
                  onChange={(e) => setCultureSearchBy(e.target.value as 'abbr' | 'scientific')}
                  className="w-full sm:w-auto min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-xl bg-blue-600 text-white text-base sm:text-xs font-bold"
                >
                  <option value="abbr">Antibiotic By Abbr.</option>
                  <option value="scientific">Antibiotic By Scientific</option>
                </select>
                <input
                  type="text"
                  value={cultureSearch}
                  onChange={(e) => setCultureSearch(e.target.value)}
                  placeholder="Search in culture..."
                  className="w-full sm:w-56 min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-base sm:text-xs focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <span className="text-xs font-bold text-slate-600">
                المعروض: <span className="font-mono text-blue-700">{rowsForCulture.length}</span>
              </span>
            </div>

            <div className="overflow-x-auto max-h-[260px] overflow-y-auto" dir="ltr">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 text-[11px] font-bold sticky top-0 z-10 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3 w-20">Symb.</th>
                    <th className="py-2 px-3">Scientific Name</th>
                    <th className="py-2 px-3 w-28">Sensitivity</th>
                    <th className="py-2 px-3 text-center w-20">Pregnant</th>
                    <th className="py-2 px-3 text-center w-20">Children</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rowsForCulture.map((r) => {
                    const isSelected = r.id === selectedRowId;
                    return (
                      <tr
                        key={r.id}
                        onClick={() => handleSelectRow(r)}
                        className={`cursor-pointer transition ${
                          isSelected
                            ? 'bg-slate-900 text-white'
                            : 'hover:bg-blue-50/60 text-slate-800'
                        }`}
                      >
                        <td className={`py-1.5 px-3 font-mono font-bold ${isSelected ? 'text-blue-300' : 'text-blue-700'}`}>
                          {r.symbol || '—'}
                        </td>
                        <td className="py-1.5 px-3 font-medium">{r.scientificName}</td>
                        <td className="py-1.5 px-3 font-mono text-[11px]">{r.sensitivityThreshold}</td>
                        <td className="py-1.5 px-3 text-center">
                          <span
                            className={`inline-flex items-center justify-center w-5 h-5 rounded ${
                              r.allowPregnant
                                ? isSelected
                                  ? 'bg-emerald-500 text-white'
                                  : 'bg-emerald-100 text-emerald-700'
                                : 'bg-rose-100 text-rose-700'
                            } font-bold text-[11px]`}
                          >
                            {r.allowPregnant ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                          </span>
                        </td>
                        <td className="py-1.5 px-3 text-center">
                          <span
                            className={`inline-flex items-center justify-center w-5 h-5 rounded ${
                              r.allowChildren
                                ? isSelected
                                  ? 'bg-emerald-500 text-white'
                                  : 'bg-emerald-100 text-emerald-700'
                                : 'bg-rose-100 text-rose-700'
                            } font-bold text-[11px]`}
                          >
                            {r.allowChildren ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {rowsForCulture.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-400">
                        لا توجد مضادات مطابقة للبحث في هذه المزرعة
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bottom Editor Panel matching Image 13 */}
          <div className="glass-panel rounded-2xl border border-slate-200/80 p-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end" dir="ltr">
              <div className="md:col-span-2">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Symbol</label>
                <input
                  type="text"
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value)}
                  className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold bg-white"
                  placeholder="AZM"
                />
              </div>
              <div className="md:col-span-5">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Scientific Name</label>
                <input
                  type="text"
                  value={scientificName}
                  onChange={(e) => setScientificName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold bg-white"
                  placeholder="Azithromycin"
                />
              </div>
              <div className="md:col-span-3">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Sensitivity</label>
                <input
                  type="text"
                  value={sensitivityThreshold}
                  onChange={(e) => setSensitivityThreshold(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono bg-white"
                  placeholder="> 18 mm"
                />
              </div>
              <div className="md:col-span-2 flex flex-col gap-1.5 py-1">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowPregnant}
                    onChange={(e) => setAllowPregnant(e.target.checked)}
                    className="w-4 h-4 accent-emerald-600 rounded"
                  />
                  <HeartPulse className="w-3.5 h-3.5 text-rose-500" />
                  <span>Pregnant</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowChildren}
                    onChange={(e) => setAllowChildren(e.target.checked)}
                    className="w-4 h-4 accent-emerald-600 rounded"
                  />
                  <Baby className="w-3.5 h-3.5 text-blue-500" />
                  <span>Children</span>
                </label>
              </div>
            </div>

            {/* Commercial Names (8 slots + Print Checkboxes matching Image 13) */}
            <div dir="ltr" className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                <span>Commercial Names &amp; Print Toggle (الأسماء التجارية التي تظهر في التقرير):</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {commercialSlots.map((slot, idx) => (
                  <div key={idx} className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2 py-1">
                    <input
                      type="text"
                      value={slot.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCommercialSlots((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, name: val } : s))
                        );
                      }}
                      placeholder={`Brand #${idx + 1}`}
                      className="flex-1 min-w-0 bg-transparent text-xs font-medium focus:outline-none"
                    />
                    <label
                      title="Print this commercial name on report"
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 cursor-pointer shrink-0"
                    >
                      <input
                        type="checkbox"
                        checked={slot.print}
                        onChange={(e) => {
                          const chk = e.target.checked;
                          setCommercialSlots((prev) =>
                            prev.map((s, i) => (i === idx ? { ...s, print: chk } : s))
                          );
                        }}
                        className="w-3.5 h-3.5 accent-blue-600"
                      />
                      <span>Print</span>
                    </label>
                  </div>
                ))}
              </div>
            </div>

            {/* 4 Action Buttons matching Image 13 */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleClearFormForNew}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>تفريغ / إضافة جديدة</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSaveNewOrUpsert('create')}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{selectedRowId ? 'حفظ (Save)' : 'إضافة وحفظ للمزرعة'}</span>
                </button>
                {selectedRowId && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSaveNewOrUpsert('update')}
                    className="px-5 py-2 rounded-xl bg-lime-600 hover:bg-lime-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>تعديل (Edit)</span>
                  </button>
                )}
              </div>

              {selectedRowId && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDeleteRow}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف من المزرعة</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
