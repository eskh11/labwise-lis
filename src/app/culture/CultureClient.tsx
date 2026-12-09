'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { springBouncy, springSmooth } from '@/components/ui/Motion';
import { Check, FlaskConical, X, Zap } from 'lucide-react';

interface Order {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: string;
  patient: {
    name: string;
    patientCode: string;
    gender: string;
    ageYears?: number | null;
  };
  orderTests: Array<{
    category: {
      code: string;
      name: string;
    };
  }>;
  cultureResults?: Array<{
    id: string;
    specimenType: string;
    organism: string;
    colonyCount?: string | null;
    sensitivitiesJson: string;
    comment?: string | null;
  }>;
}

interface SensitivityItem {
  antibiotic: string;
  result: 'Sensitive' | 'Intermediate' | 'Resistant';
  mic?: string;
  zone?: string;
}

const PRESET_GRAM_NEGATIVE = [
  'Amikacin',
  'Gentamicin',
  'Ciprofloxacin',
  'Levofloxacin',
  'Ceftriaxone',
  'Cefepime',
  'Ceftazidime',
  'Imipenem',
  'Meropenem',
  'Piperacillin / Tazobactam',
  'Trimethoprim / Sulfamethoxazole',
  'Amoxicillin / Clavulanate',
  'Colistin',
  'Nitrofurantoin',
];

const PRESET_GRAM_POSITIVE = [
  'Penicillin G',
  'Ampicillin',
  'Oxacillin / Cefoxitin',
  'Vancomycin',
  'Teicoplanin',
  'Linezolid',
  'Clindamycin',
  'Erythromycin',
  'Ciprofloxacin',
  'Gentamicin',
  'Trimethoprim / Sulfamethoxazole',
  'Daptomycin',
];

const PRESET_URINARY = [
  'Nitrofurantoin',
  'Fosfomycin',
  'Ciprofloxacin',
  'Levofloxacin',
  'Trimethoprim / Sulfamethoxazole',
  'Ceftriaxone',
  'Cefuroxime',
  'Amoxicillin / Clavulanate',
  'Amikacin',
  'Gentamicin',
];

export default function CultureClient({ initialOrders }: { initialOrders: Order[] }) {
  const [orders] = useState<Order[]>(initialOrders);
  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    initialOrders[0]?.id || ''
  );

  const selectedOrder = orders.find((o) => o.id === selectedOrderId);
  const existingResult = selectedOrder?.cultureResults?.[0];

  // Form states
  const [specimenType, setSpecimenType] = useState<string>(
    existingResult?.specimenType || 'Urine (Midstream)'
  );
  const [growthStatus, setGrowthStatus] = useState<string>('growth'); // 'growth' | 'no_growth'
  const [organism, setOrganism] = useState<string>(
    existingResult?.organism || 'Escherichia coli'
  );
  const [colonyCount, setColonyCount] = useState<string>(
    existingResult?.colonyCount || '> 10^5 CFU/mL (Significant Bacteriuria)'
  );
  const [gramStain, setGramStain] = useState<string>(
    'Gram-Negative Bacilli (Enterobacteriaceae)'
  );
  const [comment, setComment] = useState<string>(
    existingResult?.comment || ''
  );

  const parseSensitivities = (): SensitivityItem[] => {
    if (existingResult?.sensitivitiesJson) {
      try {
        return JSON.parse(existingResult.sensitivitiesJson);
      } catch (e) {
        return [];
      }
    }
    return PRESET_URINARY.map((ab) => ({
      antibiotic: ab,
      result: 'Sensitive',
      mic: '',
      zone: '',
    }));
  };

  const [sensitivities, setSensitivities] = useState<SensitivityItem[]>(parseSensitivities());
  const [customAntibiotic, setCustomAntibiotic] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // When order selection changes
  const handleSelectOrder = (orderId: string) => {
    setSelectedOrderId(orderId);
    const order = orders.find((o) => o.id === orderId);
    const res = order?.cultureResults?.[0];
    if (res) {
      setSpecimenType(res.specimenType);
      setOrganism(res.organism);
      setColonyCount(res.colonyCount || '');
      setComment(res.comment || '');
      try {
        setSensitivities(JSON.parse(res.sensitivitiesJson));
      } catch (e) {
        setSensitivities([]);
      }
    } else {
      setSpecimenType('Urine (Midstream)');
      setOrganism('Escherichia coli');
      setColonyCount('> 10^5 CFU/mL (Significant Bacteriuria)');
      setComment('');
      setSensitivities(
        PRESET_URINARY.map((ab) => ({
          antibiotic: ab,
          result: 'Sensitive',
          mic: '',
          zone: '',
        }))
      );
    }
    setSaveSuccess(false);
  };

  // Load Presets
  const applyPreset = (presetList: string[]) => {
    setSensitivities(
      presetList.map((ab) => ({
        antibiotic: ab,
        result: 'Sensitive',
        mic: '',
        zone: '',
      }))
    );
  };

  // Update sensitivity item
  const updateSensitivity = (index: number, field: keyof SensitivityItem, value: any) => {
    const updated = [...sensitivities];
    updated[index] = { ...updated[index], [field]: value };
    setSensitivities(updated);
  };

  // Add custom antibiotic
  const handleAddCustomAntibiotic = () => {
    if (!customAntibiotic.trim()) return;
    setSensitivities([
      ...sensitivities,
      {
        antibiotic: customAntibiotic.trim(),
        result: 'Sensitive',
        mic: '',
        zone: '',
      },
    ]);
    setCustomAntibiotic('');
  };

  // Remove antibiotic
  const handleRemoveAntibiotic = (index: number) => {
    setSensitivities(sensitivities.filter((_, i) => i !== index));
  };

  // Generate automated comment
  const generateDoctorComment = () => {
    if (growthStatus === 'no_growth') {
      setComment('No pathogenic bacterial or fungal growth after 48 hours of aerobic incubation at 37°C.');
      return;
    }
    const sensitiveList = sensitivities
      .filter((s) => s.result === 'Sensitive')
      .map((s) => s.antibiotic)
      .slice(0, 4)
      .join(', ');
    const resistantList = sensitivities
      .filter((s) => s.result === 'Resistant')
      .map((s) => s.antibiotic)
      .slice(0, 3)
      .join(', ');

    let autoText = `Specimen yielded significant pure growth of ${organism} (${colonyCount}). `;
    if (sensitiveList) autoText += `Susceptible to: ${sensitiveList}. `;
    if (resistantList) autoText += `Resistant to: ${resistantList}. `;
    autoText += 'Treatment should be correlated clinically with patient renal function and allergy profile.';
    setComment(autoText);
  };

  // Save culture result
  const handleSave = async () => {
    if (!selectedOrderId) return;
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      const finalOrganism = growthStatus === 'no_growth' ? 'No Growth (Sterile)' : organism;
      const res = await fetch('/api/culture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: selectedOrderId,
          specimenType,
          organism: finalOrganism,
          colonyCount: growthStatus === 'no_growth' ? 'No growth after 48h' : colonyCount,
          sensitivitiesJson: growthStatus === 'no_growth' ? [] : sensitivities,
          comment: comment || (growthStatus === 'no_growth' ? 'No pathogenic bacterial growth' : null),
        }),
      });

      if (res.ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 4000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5 sm:space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 shrink-0 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
            <FlaskConical className="w-5 h-5" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              Microbiology & Culture Antibiogram
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              قسم الميكروبيولوجي والمزارع والحساسية للمضادات الحيوية
            </p>
          </div>
        </div>

        {selectedOrder && (
          <motion.div
            whileHover={{ scale: 1.03, y: -1 }}
            whileTap={{ scale: 0.96 }}
            transition={springBouncy}
            className="flex items-center gap-2 w-full md:w-auto shrink-0"
          >
            <Link
              href={`/reports/${selectedOrder.id}`}
              target="_blank"
              className="w-full md:w-auto min-h-[44px] sm:min-h-[38px] px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-sm font-medium shadow flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              View Report (معاينة التقرير)
            </Link>
          </motion.div>
        )}
      </div>

      {/* Main Grid: Orders on left, Antibiogram form on right */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 sm:gap-6">
        {/* Left Column: Order Selector */}
        <div className="lg:col-span-1 bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center justify-between gap-2">
            <span>Orders Queue</span>
            <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono whitespace-nowrap shrink-0">
              {orders.length}
            </span>
          </h2>

          <div className="space-y-2 max-h-[320px] lg:max-h-[680px] overflow-y-auto pr-1">
            {orders.map((o) => {
              const isSelected = o.id === selectedOrderId;
              const hasCulture = o.orderTests.some((ot) => ot.category.code === 'CULTURE');
              const hasResult = (o.cultureResults && o.cultureResults.length > 0);

              return (
                <motion.div
                  key={o.id}
                  whileHover={{ x: 2 }}
                  whileTap={{ scale: 0.98 }}
                  transition={springBouncy}
                  onClick={() => handleSelectOrder(o.id)}
                  className={`p-3 rounded-lg border text-xs cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-teal-50 border-teal-500 shadow-sm ring-1 ring-teal-400'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-mono font-bold text-slate-900">
                    <span className="truncate">{o.orderNumber}</span>
                    {hasResult ? (
                      <span className="bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded text-[10px] whitespace-nowrap shrink-0">
                        Result Ready
                      </span>
                    ) : hasCulture ? (
                      <span className="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded text-[10px] whitespace-nowrap shrink-0">
                        Culture Test
                      </span>
                    ) : (
                      <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded text-[10px] whitespace-nowrap shrink-0">
                        Order
                      </span>
                    )}
                  </div>
                  <div className="font-semibold text-slate-800 mt-1 truncate">
                    {o.patient.name}
                  </div>
                  <div className="text-slate-400 mt-0.5 flex items-center justify-between gap-2">
                    <span>{o.patient.patientCode}</span>
                    <span>{o.patient.gender}, {o.patient.ageYears}y</span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Antibiogram Builder */}
        <div className="lg:col-span-3 space-y-6 min-w-0">
          {selectedOrder ? (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-6">
              {/* Patient Banner */}
              <div className="bg-slate-50 p-3.5 sm:p-4 rounded-xl border border-slate-100 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
                <div className="min-w-0">
                  <div className="text-xs text-slate-400">PATIENT</div>
                  <div className="text-base sm:text-lg font-bold text-slate-900 break-words">{selectedOrder.patient.name}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Code: <strong className="font-mono">{selectedOrder.patient.patientCode}</strong> • {selectedOrder.patient.gender} • {selectedOrder.patient.ageYears} Years
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <div className="text-xs text-slate-400">ORDER NO.</div>
                  <div className="text-base font-bold font-mono text-teal-700">{selectedOrder.orderNumber}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {new Date(selectedOrder.createdAt).toLocaleDateString('en-GB', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </div>
                </div>
              </div>

              {/* Step 1: Specimen & Growth Assessment */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide border-b border-slate-100 pb-2">
                  1. Specimen & Bacterial Growth Assessment (العينة والنمو البكتيري)
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Specimen Type (نوع العينة) *
                    </label>
                    <select
                      value={specimenType}
                      onChange={(e) => setSpecimenType(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    >
                      <option value="Urine (Midstream)">Urine (Midstream Clean Catch) - بول</option>
                      <option value="Urine (Catheterized)">Urine (Catheterized) - بول قسطرة</option>
                      <option value="Blood Culture">Blood Culture - مزرعة دم</option>
                      <option value="Pus / Wound Swab">Pus / Wound Swab - صديد وجروح</option>
                      <option value="Sputum">Sputum - بصاق</option>
                      <option value="Stool Culture">Stool Culture - مزرعة براز</option>
                      <option value="Throat Swab">Throat Swab - مسحة حلق</option>
                      <option value="Ear Swab">Ear Swab - مسحة أذن</option>
                      <option value="Eye Swab">Eye Swab - مسحة عين</option>
                      <option value="High Vaginal Swab (HVS)">High Vaginal Swab (HVS)</option>
                      <option value="Urethral Discharge">Urethral Discharge</option>
                      <option value="Cerebrospinal Fluid (CSF)">Cerebrospinal Fluid (CSF) - سائل نخاعي</option>
                      <option value="Pleural Fluid">Pleural Fluid - سائل بلوري</option>
                      <option value="Semen Culture">Semen Culture - مزرعة سائل منوي</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Growth Status (حالة المزرعة) *
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setGrowthStatus('growth')}
                        className={`min-h-[44px] py-2 px-3 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                          growthStatus === 'growth'
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-800 ring-2 ring-emerald-300'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span className="inline-flex items-center justify-center gap-1.5">
                          <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
                          <span>Significant Growth (نمو بكتيري)</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setGrowthStatus('no_growth');
                          setOrganism('No Pathogenic Growth');
                          setColonyCount('No growth after 48h');
                        }}
                        className={`min-h-[44px] py-2 px-3 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                          growthStatus === 'no_growth'
                            ? 'bg-blue-50 border-blue-500 text-blue-800 ring-2 ring-blue-300'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span className="inline-flex items-center justify-center gap-1.5">
                          <X className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                          <span>No Growth / Sterile (عقيم)</span>
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                {growthStatus === 'growth' && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm pt-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Colony Count (العد البكتيري)
                      </label>
                      <select
                        value={colonyCount}
                        onChange={(e) => setColonyCount(e.target.value)}
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                      >
                        <option value="> 10^5 CFU/mL (Significant Bacteriuria)">&gt; 10^5 CFU/mL (Significant)</option>
                        <option value="10^4 - 10^5 CFU/mL (Probable Infection)">10^4 - 10^5 CFU/mL</option>
                        <option value="< 10^3 CFU/mL (Not Significant)">&lt; 10^3 CFU/mL (Insignificant)</option>
                        <option value="Heavy Pure Growth (+++)">Heavy Pure Growth (+++)</option>
                        <option value="Moderate Growth (++)">Moderate Growth (++)</option>
                        <option value="Scanty Growth (+)">Scanty Growth (+)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Direct Smear / Gram Stain (صبغة جرام)
                      </label>
                      <input
                        type="text"
                        value={gramStain}
                        onChange={(e) => setGramStain(e.target.value)}
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                        placeholder="e.g. Gram-Negative Bacilli"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Isolated Organism (الميكروب المعزول) *
                      </label>
                      <input
                        type="text"
                        list="organisms-list"
                        value={organism}
                        onChange={(e) => setOrganism(e.target.value)}
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none font-semibold text-teal-800"
                        placeholder="Select or type organism..."
                      />
                      <datalist id="organisms-list">
                        <option value="Escherichia coli" />
                        <option value="Klebsiella pneumoniae" />
                        <option value="Pseudomonas aeruginosa" />
                        <option value="Proteus mirabilis" />
                        <option value="Proteus vulgaris" />
                        <option value="Enterobacter cloacae" />
                        <option value="Staphylococcus aureus (MSSA)" />
                        <option value="Staphylococcus aureus (MRSA)" />
                        <option value="Staphylococcus epidermidis (CoNS)" />
                        <option value="Enterococcus faecalis" />
                        <option value="Acinetobacter baumannii" />
                        <option value="Streptococcus agalactiae (Group B)" />
                        <option value="Streptococcus pneumoniae" />
                        <option value="Candida albicans" />
                        <option value="Salmonella enterica" />
                      </datalist>
                    </div>
                  </div>
                )}
              </div>

              {/* Step 2: Antibiogram Grid */}
              {growthStatus === 'growth' && (
                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                        2. Antibiotic Susceptibility Testing (حساسية المضادات الحيوية)
                      </h3>
                      <p className="text-xs text-slate-500">
                        Disk diffusion zone (mm) &amp; Minimal Inhibitory Concentration (MIC)
                      </p>
                    </div>

                    {/* Preset buttons */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-slate-400">Load Template:</span>
                      <button
                        type="button"
                        onClick={() => applyPreset(PRESET_URINARY)}
                        className="min-h-[36px] px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-medium transition whitespace-nowrap cursor-pointer"
                      >
                        Urinary Panel
                      </button>
                      <button
                        type="button"
                        onClick={() => applyPreset(PRESET_GRAM_NEGATIVE)}
                        className="min-h-[36px] px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-medium transition whitespace-nowrap cursor-pointer"
                      >
                        Gram Negative
                      </button>
                      <button
                        type="button"
                        onClick={() => applyPreset(PRESET_GRAM_POSITIVE)}
                        className="min-h-[36px] px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-medium transition whitespace-nowrap cursor-pointer"
                      >
                        Gram Positive
                      </button>
                    </div>
                  </div>

                  {/* Mobile Antibiogram Cards (< md) */}
                  <div className="md:hidden space-y-2.5">
                    {sensitivities.map((item, idx) => (
                      <div key={`mob-${idx}`} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sm text-slate-900">{item.antibiotic}</span>
                          <button
                            type="button"
                            aria-label={`Remove ${item.antibiotic}`}
                            onClick={() => handleRemoveAntibiotic(idx)}
                            className="w-9 h-9 rounded-full bg-white border border-slate-200 text-slate-400 hover:text-red-600 flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <X className="w-4 h-4" strokeWidth={2.2} />
                          </button>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5">
                          {(
                            [
                              { value: 'Sensitive' as const, label: 'S (Sensitive)', activeCls: 'bg-emerald-600 text-white border-emerald-600' },
                              { value: 'Intermediate' as const, label: 'I (Interm.)', activeCls: 'bg-amber-500 text-white border-amber-500' },
                              { value: 'Resistant' as const, label: 'R (Resistant)', activeCls: 'bg-red-600 text-white border-red-600' },
                            ]
                          ).map((opt) => {
                            const active = item.result === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => updateSensitivity(idx, 'result', opt.value)}
                                className={`min-h-[40px] px-2 py-1.5 rounded-lg text-[11px] font-bold border transition whitespace-nowrap cursor-pointer ${
                                  active ? opt.activeCls : 'bg-white text-slate-600 border-slate-200'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Zone (mm)</label>
                            <input
                              type="text"
                              value={item.zone || ''}
                              onChange={(e) => updateSensitivity(idx, 'zone', e.target.value)}
                              placeholder="e.g. 24"
                              className="w-full min-h-[40px] px-2.5 py-1.5 text-sm border rounded-lg bg-white focus:ring-1 focus:ring-teal-500"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">MIC (µg/mL)</label>
                            <input
                              type="text"
                              value={item.mic || ''}
                              onChange={(e) => updateSensitivity(idx, 'mic', e.target.value)}
                              placeholder="<= 2"
                              className="w-full min-h-[40px] px-2.5 py-1.5 text-sm border rounded-lg bg-white focus:ring-1 focus:ring-teal-500"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Antibiogram Table (md+) */}
                  <div className="hidden md:block border border-slate-200 rounded-xl overflow-x-auto">
                    <table className="w-full min-w-[660px] text-left text-sm">
                      <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase border-b border-slate-200">
                        <tr>
                          <th className="px-4 py-3">Antimicrobial Agent</th>
                          <th className="px-4 py-3 text-center whitespace-nowrap">Interpretation (S / I / R)</th>
                          <th className="px-4 py-3 whitespace-nowrap">Zone (mm)</th>
                          <th className="px-4 py-3 whitespace-nowrap">MIC (µg/mL)</th>
                          <th className="px-4 py-3 text-right whitespace-nowrap">Remove</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {sensitivities.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/70 transition">
                            {/* Antibiotic Name */}
                            <td className="px-4 py-2.5 font-medium text-slate-900">
                              {item.antibiotic}
                            </td>

                            {/* S / I / R Selector */}
                            <td className="px-4 py-2.5 text-center whitespace-nowrap">
                              <LayoutGroup id={`culture-sir-${idx}`}>
                                <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 gap-0.5">
                                  {(
                                    [
                                      {
                                        value: 'Sensitive' as const,
                                        label: 'S (Sensitive)',
                                        activeBg: 'bg-emerald-600',
                                        inactiveHover: 'hover:text-emerald-700',
                                      },
                                      {
                                        value: 'Intermediate' as const,
                                        label: 'I (Intermediate)',
                                        activeBg: 'bg-amber-500',
                                        inactiveHover: 'hover:text-amber-700',
                                      },
                                      {
                                        value: 'Resistant' as const,
                                        label: 'R (Resistant)',
                                        activeBg: 'bg-red-600',
                                        inactiveHover: 'hover:text-red-700',
                                      },
                                    ]
                                  ).map((opt) => {
                                    const active = item.result === opt.value;
                                    return (
                                      <motion.button
                                        key={opt.value}
                                        type="button"
                                        whileTap={{ scale: 0.94 }}
                                        transition={springBouncy}
                                        onClick={() => updateSensitivity(idx, 'result', opt.value)}
                                        className={`relative px-3 py-1 rounded text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                                          active
                                            ? 'text-white keep-white'
                                            : `text-slate-500 ${opt.inactiveHover}`
                                        }`}
                                      >
                                        {active && (
                                          <motion.span
                                            layoutId={`culture-sir-pill-${idx}`}
                                            transition={springBouncy}
                                            className={`absolute inset-0 rounded shadow-sm ${opt.activeBg}`}
                                          />
                                        )}
                                        <span className="relative z-10">{opt.label}</span>
                                      </motion.button>
                                    );
                                  })}
                                </div>
                              </LayoutGroup>
                            </td>

                            {/* Zone */}
                            <td className="px-4 py-2.5">
                              <input
                                type="text"
                                value={item.zone || ''}
                                onChange={(e) => updateSensitivity(idx, 'zone', e.target.value)}
                                placeholder="e.g. 24"
                                className="w-20 px-2 py-1 text-xs border rounded focus:ring-1 focus:ring-teal-500"
                              />
                            </td>

                            {/* MIC */}
                            <td className="px-4 py-2.5">
                              <input
                                type="text"
                                value={item.mic || ''}
                                onChange={(e) => updateSensitivity(idx, 'mic', e.target.value)}
                                placeholder="<= 2"
                                className="w-24 px-2 py-1 text-xs border rounded focus:ring-1 focus:ring-teal-500"
                              />
                            </td>

                            {/* Delete */}
                            <td className="px-4 py-2.5 text-right">
                              <button
                                type="button"
                                aria-label={`Remove ${item.antibiotic}`}
                                onClick={() => handleRemoveAntibiotic(idx)}
                                className="w-8 h-8 rounded-full hover:bg-red-50 text-slate-400 hover:text-red-600 transition inline-flex items-center justify-center cursor-pointer"
                              >
                                <X className="w-4 h-4" strokeWidth={2.2} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Add Custom Antibiotic */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2">
                    <input
                      type="text"
                      placeholder="Add another antibiotic (e.g. Doxycycline)..."
                      value={customAntibiotic}
                      onChange={(e) => setCustomAntibiotic(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomAntibiotic();
                        }
                      }}
                      className="w-full sm:w-72 min-h-[44px] sm:min-h-[38px] px-3 py-1.5 border rounded-lg text-base sm:text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomAntibiotic}
                      className="min-h-[44px] sm:min-h-[38px] px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition whitespace-nowrap cursor-pointer"
                    >
                      + Add Antibiotic
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3: Medical Comment & Clinical Interpretation */}
              <div className="space-y-2 pt-4 border-t border-slate-100">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                    3. Pathologist Comment & Clinical Interpretation (التعليق الطبي)
                  </h3>
                  <button
                    type="button"
                    onClick={generateDoctorComment}
                    className="min-h-[36px] px-2.5 py-1 rounded-lg bg-teal-50 text-xs text-teal-700 hover:bg-teal-100 font-semibold whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Zap className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                    <span>Auto-Generate Comment</span>
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Enter medical interpretation or notes for the treating physician..."
                  className="w-full p-3 border rounded-lg text-base sm:text-sm text-slate-800 focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-6 border-t border-slate-100">
                <AnimatePresence mode="wait">
                  {saveSuccess ? (
                    <motion.div
                      key="save-ok"
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -8 }}
                      transition={springSmooth}
                      className="flex items-center gap-2 text-emerald-600 font-semibold text-sm"
                    >
                      <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                      </svg>
                      Culture &amp; Antibiogram saved successfully!
                    </motion.div>
                  ) : (
                    <div key="save-hint" className="text-xs text-slate-400">
                      Results will automatically appear on the patient&apos;s medical report.
                    </div>
                  )}
                </AnimatePresence>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <motion.button
                    type="button"
                    disabled={isSaving}
                    whileHover={{ scale: 1.02, y: -1 }}
                    whileTap={{ scale: 0.96 }}
                    transition={springBouncy}
                    onClick={handleSave}
                    className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white rounded-lg font-bold text-sm shadow transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    {isSaving ? 'Saving...' : 'Save Culture & Antibiogram'}
                  </motion.button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400">
              Select an order from the list on the left to enter culture results.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
