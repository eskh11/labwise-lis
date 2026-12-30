'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import AntibioticsManagerPanel, {
  AntibioticMasterRow,
  CultureAntibioticRow,
  CulturePresetMeta,
} from '@/components/AntibioticsManagerPanel';
import {
  AlertTriangle,
  Baby,
  Check,
  Edit3,
  FileText,
  FlaskConical,
  HeartPulse,
  Loader2,
  Microscope,
  Pill,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import WheelSelect from '@/components/ui/WheelSelect';
import { useFeedback } from '@/components/ui/Feedback';
import { getPatientAgeDisplayAr, isPatientChild } from '@/lib/ageHelper';
import { isCultureResultVerified, parseOrderReportConfig } from '@/lib/reportAppearance';

type SensitivityLevel = 'H' | 'M' | 'L' | 'R';
type OrganismSlot = 'A' | 'B' | 'C';

interface SensitivityEntry {
  symbol: string;
  antibiotic: string;
  organismSlot: OrganismSlot;
  sensitivityLevel: SensitivityLevel;
  result: string; // e.g. 'Highly Sensitive', 'Moderate', 'Low', 'Resistant'
  zoneMm: string;
  inhibitionThreshold: string;
  commercialNames: string[];
  allowPregnant: boolean;
  allowChildren: boolean;
}

interface PairedMicroItem {
  label: string;
  value: string;
  refRange: string;
  isAbnormal?: boolean;
}

const LEVEL_META: Record<
  SensitivityLevel,
  { label: string; labelAr: string; badgeCls: string; btnCls: string; fullResult: string }
> = {
  H: {
    label: 'Highly For',
    labelAr: 'حساسية عالية (H)',
    badgeCls: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    btnCls: 'bg-emerald-600 text-white border-emerald-700',
    fullResult: 'Highly Sensitive',
  },
  M: {
    label: 'Moderate For',
    labelAr: 'حساسية متوسطة (M)',
    badgeCls: 'bg-sky-100 text-sky-800 border-sky-300',
    btnCls: 'bg-sky-600 text-white border-sky-700',
    fullResult: 'Moderate Sensitive',
  },
  L: {
    label: 'Low For',
    labelAr: 'حساسية ضعيفة (L)',
    badgeCls: 'bg-slate-100 text-slate-800 border-slate-300',
    btnCls: 'bg-slate-800 text-white border-slate-900',
    fullResult: 'Low Sensitive',
  },
  R: {
    label: 'Resistant For',
    labelAr: 'مقاوم (R)',
    badgeCls: 'bg-rose-100 text-rose-800 border-rose-300',
    btnCls: 'bg-rose-600 text-white border-rose-700',
    fullResult: 'Resistant',
  },
};

function levelToFullResult(level: SensitivityLevel): string {
  return LEVEL_META[level]?.fullResult || 'Sensitive';
}

function legacyResultToLevel(res: string, explicitLevel?: string): SensitivityLevel {
  if (explicitLevel === 'H' || explicitLevel === 'M' || explicitLevel === 'L' || explicitLevel === 'R') {
    return explicitLevel;
  }
  const s = String(res || '').toLowerCase();
  if (s.includes('high') || s.includes('sensitive') && !s.includes('low') && !s.includes('mod')) return 'H';
  if (s.includes('mod') || s.includes('inter')) return 'M';
  if (s.includes('low')) return 'L';
  return 'R';
}

const CULTURE_COMMENT_PRESETS: Array<{ label: string; text: string }> = [
  {
    label: '48h @ 37C (Blood & MacConkey)',
    text: 'Was detected when cultivated on blood agar and MacConkey agar for 48 hrs. at 37C.',
  },
  {
    label: 'No growth (Normal flora)',
    text: 'No growth of pathogenic organism, only normal flora.',
  },
  {
    label: '7 Days + 48h @ 37C',
    text: 'Was detected after 7 days and cultivated on blood agar and MacConkey agar for 48 hrs. at 37C.',
  },
  {
    label: 'Staph epidermidis commensal',
    text: '- staph epidermidis may be a skin commensal, clinical correction is recommended.',
  },
  {
    label: 'MDR Gram-negative Combo',
    text: [
      '- Multi drug resistant gram-negative bacteria can be treated by a combination of two or three antibiotic categories.',
      '- The combination of the following is clinically approved for treatment:',
      '  • Polymyxin B or Colistin + Tigecycline',
      '  • Colistin + Meropenem (High dose)',
      '  • Colistin + Aminoglycosides',
    ].join('\n'),
  },
];

function isUrineCultureCode(code?: string | null): boolean {
  return String(code || '').trim() === '100';
}

function isUrineExamAllowedItem(label?: string | null): boolean {
  const norm = String(label || '').toLowerCase().replace(/[^a-z]/g, '');
  return norm === 'puscells' || norm === 'pus' || norm === 'rbcs' || norm === 'rbc';
}

function hasCultureRequest(o: any): boolean {
  return Boolean(
    o?.orderTests?.some(
      (ot: any) =>
        ot.category?.code === 'CULTURE' ||
        /^CULT_/i.test(String(ot.testDefinition?.code || ''))
    ) ||
      (o?.cultureResults && o.cultureResults.length > 0)
  );
}

function computeInitialColonyCount(code: string, saved: any, meta: any): string {
  if (!isUrineCultureCode(code)) return '';
  if (saved && saved.colonyCount !== undefined && saved.colonyCount !== null) {
    return String(saved.colonyCount);
  }
  return meta?.defaultColony || 'More than 10,000 Bacterial/mL';
}

interface CultureSlot {
  key: string;
  orderTestId?: string;
  cultureResultId?: string;
  cultureCode: string;
  label: string;
  isSaved: boolean;
  isOrdered: boolean;
  isExtraDraft?: boolean;
  savedRecord?: any;
}

interface CultureFormSnapshot {
  cultureCode: string;
  specimenType: string;
  organismA: string;
  organismB: string;
  organismC: string;
  cultureCondition: string;
  colonyCount: string;
  comment: string;
  showCommercialNames: boolean;
  pairedMicro: {
    header: string;
    showOnReport: boolean;
    items: PairedMicroItem[];
  };
  sensitivities: SensitivityEntry[];
}

function guessCodeFromSpecimen(specimen?: string | null): string | null {
  const spec = String(specimen || '').toLowerCase();
  if (!spec) return null;
  if (spec.includes('stool')) return '101';
  if (spec.includes('blood')) return '102';
  if (spec.includes('semen')) return '103';
  if (spec.includes('eye')) return '104';
  if (spec.includes('ear')) return '105';
  if (spec.includes('pus') || spec.includes('wound')) return '106';
  if (spec.includes('nasal')) return '107';
  if (spec.includes('throat')) return '108';
  if (spec.includes('sputum')) return '109';
  if (spec.includes('prostat')) return '110';
  if (spec.includes('vaginal')) return '111';
  if (spec.includes('conjunt') || spec.includes('conjunct')) return '112';
  if (spec.includes('gum')) return '113';
  if (spec.includes('synovial')) return '114';
  if (
    spec.includes('fluid') ||
    spec.includes('pleural') ||
    spec.includes('ascit') ||
    spec.includes('periton') ||
    spec.includes('pericard') ||
    spec.includes('csf')
  ) {
    return '118';
  }
  if (spec.includes('breast')) return '115';
  if (spec.includes('cervical')) return '116';
  if (spec.includes('urethral')) return '117';
  if (spec.includes('urine')) return '100';
  return null;
}

function getCultureDisplayName(
  code: string,
  culturesMeta: CulturePresetMeta[],
  fallback?: string | null
): string {
  const matched = culturesMeta.find((c) => c.code === code);
  if (matched?.name) return matched.name;
  if (fallback && String(fallback).trim()) return String(fallback).trim();
  return `Culture ${code}`;
}

function parseSavedSensitivities(raw?: string | null): SensitivityEntry[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((item: any) => ({
        symbol: item.symbol || '',
        antibiotic: item.antibiotic || '',
        organismSlot: (item.organismSlot as OrganismSlot) || 'A',
        sensitivityLevel: legacyResultToLevel(item.result, item.sensitivityLevel),
        result: item.result || 'Highly Sensitive',
        zoneMm: String(item.zoneMm || item.mic || ''),
        inhibitionThreshold: item.inhibitionThreshold || '> 18 mm',
        commercialNames: Array.isArray(item.commercialNames) ? item.commercialNames : [],
        allowPregnant: item.allowPregnant !== false,
        allowChildren: item.allowChildren !== false,
      }));
    }
  } catch {}
  return [];
}

function buildOrderCultureSlots(
  ord: any,
  culturesMeta: CulturePresetMeta[],
  extraDrafts: Array<{ key: string; cultureCode: string }> = [],
  preferredInitialCode?: string | null
): CultureSlot[] {
  if (!ord) return [];

  const namedTests = (ord.orderTests || [])
    .filter((ot: any) => /^CULT_1\d{2}$/i.test(String(ot.testDefinition?.code || '')))
    .slice()
    .sort((a: any, b: any) => {
      const sa = a.testDefinition?.sortOrder ?? 999;
      const sb = b.testDefinition?.sortOrder ?? 999;
      if (sa !== sb) return sa - sb;
      return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
    });

  const savedList = Array.isArray(ord.cultureResults)
    ? ord.cultureResults
        .slice()
        .sort((a: any, b: any) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')))
    : [];

  const usedSavedIds = new Set<string>();
  const matchedByOrderTestId = new Map<string, any>();

  // Pass 1: exact cultureCode match (1-to-1 so duplicate ordered codes pair properly)
  for (const ot of namedTests) {
    const code = String(ot.testDefinition.code).replace(/^CULT_/i, '');
    const hit = savedList.find(
      (s: any) => !usedSavedIds.has(s.id) && String(s.cultureCode || '').trim() === code
    );
    if (hit) {
      usedSavedIds.add(hit.id);
      matchedByOrderTestId.set(ot.id, hit);
    }
  }

  // Pass 2: match legacy saved records missing cultureCode
  for (const ot of namedTests) {
    if (matchedByOrderTestId.has(ot.id)) continue;
    const hit = savedList.find(
      (s: any) => !usedSavedIds.has(s.id) && !String(s.cultureCode || '').trim()
    );
    if (hit) {
      usedSavedIds.add(hit.id);
      matchedByOrderTestId.set(ot.id, hit);
    }
  }

  // Pass 3: single ordered test + single remaining saved record (user changed type on a 1-culture order)
  const unmatchedNamed = namedTests.filter((ot: any) => !matchedByOrderTestId.has(ot.id));
  const unmatchedSaved = savedList.filter((s: any) => !usedSavedIds.has(s.id));
  if (namedTests.length === 1 && unmatchedNamed.length === 1 && unmatchedSaved.length === 1) {
    usedSavedIds.add(unmatchedSaved[0].id);
    matchedByOrderTestId.set(unmatchedNamed[0].id, unmatchedSaved[0]);
  }

  const slots: CultureSlot[] = namedTests.map((ot: any) => {
    const codeFromTest = String(ot.testDefinition.code).replace(/^CULT_/i, '');
    const saved = matchedByOrderTestId.get(ot.id) || null;
    const effectiveCode = saved?.cultureCode ? String(saved.cultureCode) : codeFromTest;
    return {
      key: `ordered-${ot.id}`,
      orderTestId: ot.id,
      cultureResultId: saved?.id,
      cultureCode: effectiveCode,
      label: getCultureDisplayName(effectiveCode, culturesMeta, saved?.cultureName || ot.testDefinition?.name),
      isSaved: Boolean(saved),
      isOrdered: true,
      savedRecord: saved || undefined,
    };
  });

  // Remaining saved CultureResult records not tied to a named OrderTest
  for (const s of savedList) {
    if (usedSavedIds.has(s.id)) continue;
    const effectiveCode =
      (s.cultureCode && String(s.cultureCode).trim()) ||
      guessCodeFromSpecimen(s.specimenType) ||
      '100';
    slots.push({
      key: `saved-${s.id}`,
      cultureResultId: s.id,
      cultureCode: effectiveCode,
      label: getCultureDisplayName(effectiveCode, culturesMeta, s.cultureName || s.specimenType),
      isSaved: true,
      isOrdered: false,
      savedRecord: s,
    });
  }

  // Generic CULTURE order with no named CULT_1xx test and no saved results yet
  if (slots.length === 0) {
    const hasStoolTest = ord?.orderTests?.some((ot: any) => ot.category?.code === 'STOOL');
    const fallbackCode =
      (preferredInitialCode && String(preferredInitialCode).trim()) ||
      (hasStoolTest ? '101' : '100');
    slots.push({
      key: 'default-0',
      cultureCode: fallbackCode,
      label: getCultureDisplayName(fallbackCode, culturesMeta),
      isSaved: false,
      isOrdered: true,
    });
  }

  for (const draft of extraDrafts) {
    slots.push({
      key: draft.key,
      cultureCode: draft.cultureCode,
      label: getCultureDisplayName(draft.cultureCode, culturesMeta),
      isSaved: false,
      isOrdered: false,
      isExtraDraft: true,
    });
  }

  return slots;
}

function getSlotDisplayLabels(slots: CultureSlot[]): Record<string, string> {
  const counts = new Map<string, number>();
  for (const slot of slots) {
    const base = slot.label.trim().toLowerCase();
    counts.set(base, (counts.get(base) || 0) + 1);
  }
  const seen = new Map<string, number>();
  const out: Record<string, string> = {};
  for (const slot of slots) {
    const base = slot.label.trim().toLowerCase();
    if ((counts.get(base) || 0) > 1) {
      const idx = (seen.get(base) || 0) + 1;
      seen.set(base, idx);
      const spec = slot.savedRecord?.specimenType ? String(slot.savedRecord.specimenType).trim() : '';
      out[slot.key] = spec ? `${slot.label} (${spec})` : `${slot.label} #${idx}`;
    } else {
      out[slot.key] = slot.label;
    }
  }
  return out;
}

function serializeCultureSnapshot(snap: CultureFormSnapshot): string {
  return JSON.stringify({
    cultureCode: snap.cultureCode,
    specimenType: snap.specimenType,
    organismA: snap.organismA,
    organismB: snap.organismB,
    organismC: snap.organismC,
    cultureCondition: snap.cultureCondition,
    colonyCount: snap.colonyCount,
    comment: snap.comment,
    showCommercialNames: snap.showCommercialNames,
    pairedMicro: snap.pairedMicro,
    sensitivities: snap.sensitivities,
  });
}

function WheelComboField({
  value,
  options,
  onChange,
  allowEmpty = false,
  emptyLabel = '— بدون / فارغ —',
  placeholder,
  selectClassName = 'w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold bg-white text-slate-900',
  inputClassName = 'w-full px-3 py-2 border border-blue-400 rounded-xl text-xs font-semibold bg-white text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-[#2953E8]/25',
}: {
  value: string;
  options: string[];
  onChange: (val: string) => void;
  allowEmpty?: boolean;
  emptyLabel?: string;
  placeholder?: string;
  selectClassName?: string;
  inputClassName?: string;
}) {
  const [customMode, setCustomMode] = useState(false);

  const uniqueOptions = useMemo(() => {
    const clean = Array.from(new Set(options.map((o) => String(o).trim()).filter(Boolean)));
    const mapped = clean.map((o) => ({ value: o, label: o }));
    return allowEmpty ? [{ value: '', label: emptyLabel }, ...mapped] : mapped;
  }, [options, allowEmpty, emptyLabel]);

  if (customMode) {
    return (
      <div className="flex items-center gap-1" dir="ltr">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder || 'Type custom value...'}
          className={`flex-1 min-w-0 ${inputClassName}`}
          autoFocus
        />
        <button
          type="button"
          onClick={() => setCustomMode(false)}
          title="العودة للقائمة (اسكرول بالماوس)"
          className="px-2 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1" dir="ltr">
      <WheelSelect
        wrapperClassName="flex-1 min-w-0"
        value={value}
        options={uniqueOptions}
        onChangeValue={onChange}
        className={selectClassName}
      />
      <button
        type="button"
        onClick={() => setCustomMode(true)}
        title="كتابة نص مخصص يدوياً"
        className="px-2 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-800 shrink-0 cursor-pointer"
      >
        <Edit3 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export default function CultureClient({
  initialOrders,
  culturesMeta,
  initialMaster,
  initialCultureAntibiotics,
  initialOrderId,
  initialCultureCode,
  cultureCategory,
  initialTab = 'entry',
}: {
  initialOrders: any[];
  culturesMeta: CulturePresetMeta[];
  initialMaster: AntibioticMasterRow[];
  initialCultureAntibiotics: CultureAntibioticRow[];
  initialOrderId?: string | null;
  initialCultureCode?: string | null;
  cultureCategory?: { id: string; tests: Array<{ id: string; code: string; name: string; price?: number }> } | null;
  initialTab?: 'entry' | 'antibiotics';
}) {
  const { confirm } = useFeedback();
  const [activeTab, setActiveTab] = useState<'entry' | 'antibiotics'>(initialTab);
  const [orders, setOrders] = useState<any[]>(initialOrders || []);
  const [customCommentPresets, setCustomCommentPresets] = useState<
    Array<{ id: string; label: string; text: string }>
  >([]);
  const [showAddCommentPreset, setShowAddCommentPreset] = useState(false);
  const [newCommentLabel, setNewCommentLabel] = useState('');
  const [newCommentText, setNewCommentText] = useState('');
  const [savingCommentPreset, setSavingCommentPreset] = useState(false);
  const [masterList, setMasterList] = useState<AntibioticMasterRow[]>(initialMaster || []);
  const [cultureAntibiotics, setCultureAntibiotics] = useState<CultureAntibioticRow[]>(
    initialCultureAntibiotics || []
  );

  // Registered Patient Picker Mode (allows choosing ANY patient in the system to start a Culture)
  const [sidebarMode, setSidebarMode] = useState<'orders' | 'patients'>('orders');
  const [patientQuery, setPatientQuery] = useState('');
  const [patientResults, setPatientResults] = useState<any[]>([]);
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [creatingOrderForPatientId, setCreatingOrderForPatientId] = useState<string | null>(null);
  const [newCultureCodeForPatient, setNewCultureCodeForPatient] = useState(
    initialCultureCode || '100'
  );

  // Order Selection
  const defaultOrder = useMemo(() => {
    if (initialOrderId) {
      const found = orders.find((o) => o.id === initialOrderId);
      if (found) return found;
    }
    const withCulture = orders.find((o) => hasCultureRequest(o));
    return withCulture || orders[0] || null;
  }, [orders, initialOrderId]);

  const [selectedOrderId, setSelectedOrderId] = useState<string>(defaultOrder?.id || '');
  const [orderSearch, setOrderSearch] = useState('');

  useEffect(() => {
    if (sidebarMode !== 'patients') return;
    const timer = setTimeout(async () => {
      setLoadingPatients(true);
      try {
        const res = await fetch(`/api/patients?search=${encodeURIComponent(patientQuery.trim())}`);
        if (res.ok) {
          const rows = await res.json();
          setPatientResults(Array.isArray(rows) ? rows : []);
        }
      } catch {
        // ignore network hiccup
      } finally {
        setLoadingPatients(false);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [sidebarMode, patientQuery]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );

  // Load saved custom culture comment presets from database
  useEffect(() => {
    let cancelled = false;
    fetch('/api/culture?presets=1', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && Array.isArray(data?.presets)) {
          setCustomCommentPresets(data.presets);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const syncGenerationRef = useRef(0);

  // Always sync all saved CultureResult rows for the active order so returning from print/report never drops the 2nd culture
  useEffect(() => {
    if (!selectedOrderId) return;
    const controller = new AbortController();
    const requestGen = ++syncGenerationRef.current;
    fetch(`/api/culture?orderId=${encodeURIComponent(selectedOrderId)}&all=1&compact=1`, {
      cache: 'no-store',
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((rows) => {
        if (controller.signal.aborted || requestGen !== syncGenerationRef.current || !Array.isArray(rows)) {
          return;
        }
        setOrders((prev) =>
          prev.map((o) => {
            if (o.id !== selectedOrderId) return o;
            const prevSig = (o.cultureResults || [])
              .map((c: any) => `${c.id}:${c.reportOptionsJson || ''}:${c.specimenType || ''}:${c.organism || ''}`)
              .join(',');
            const nextSig = rows
              .map((c: any) => `${c.id}:${c.reportOptionsJson || ''}:${c.specimenType || ''}:${c.organism || ''}`)
              .join(',');
            if (prevSig === nextSig && (o.cultureResults || []).length === rows.length) {
              return o;
            }
            return { ...o, cultureResults: rows };
          })
        );
      })
      .catch(() => {});
    return () => {
      controller.abort();
    };
  }, [selectedOrderId]);

  // Patient Safety Flags
  const [isPregnantPatient, setIsPregnantPatient] = useState(false);
  const isChildPatient = isPatientChild(selectedOrder?.patient, 14);

  // Multi-culture slots & draft preservation (so switching between cultures never loses unsaved edits)
  const [extraDraftsByOrderId, setExtraDraftsByOrderId] = useState<
    Record<string, Array<{ key: string; cultureCode: string }>>
  >({});
  const [draftsBySlotKey, setDraftsBySlotKey] = useState<Record<string, CultureFormSnapshot>>({});

  const buildPairedMicroDefaults = (code: string, saved?: any): {
    header: string;
    showOnReport: boolean;
    items: PairedMicroItem[];
  } => {
    const isUrine = isUrineCultureCode(code);
    if (saved?.pairedMicroJson) {
      try {
        const parsed = JSON.parse(saved.pairedMicroJson);
        if (parsed && Array.isArray(parsed.items)) {
          if (isUrine) {
            const filtered = parsed.items.filter((it: PairedMicroItem) =>
              isUrineExamAllowedItem(it?.label)
            );
            if (filtered.length > 0) {
              return { ...parsed, items: filtered };
            }
          } else {
            return parsed;
          }
        }
      } catch {}
    }
    const meta = culturesMeta.find((c) => c.code === code) || culturesMeta[0];
    const sourceItems = isUrine
      ? (meta?.microItems || []).filter((mi) => isUrineExamAllowedItem(mi.label))
      : (meta?.microItems || []).slice(0, 8);
    return {
      header: meta?.microTitle || 'Microscopic Examination:',
      showOnReport: code === '100' || code === '101',
      items: sourceItems.map((mi) => ({
        label: mi.label,
        value: mi.label === 'Reaction' ? 'Acidic / pH 6' : mi.label.includes('Cells') ? 'Absent' : 'Absent',
        refRange: mi.refRange || '',
        isAbnormal: false,
      })),
    };
  };

  const buildSnapshotForSlot = (slot?: CultureSlot | null): CultureFormSnapshot => {
    const saved = slot?.savedRecord || null;
    const code = slot?.cultureCode || '100';
    const meta = culturesMeta.find((c) => c.code === code) || culturesMeta[0];
    let showBrands = true;
    try {
      const opts = saved?.reportOptionsJson ? JSON.parse(saved.reportOptionsJson) : {};
      showBrands = opts.showCommercialNames !== false;
    } catch {
      showBrands = true;
    }
    return {
      cultureCode: code,
      specimenType: saved?.specimenType || meta?.defaultSample || meta?.samples?.[0] || '',
      organismA:
        saved?.organism ||
        meta?.defaultOrganism ||
        'Gram Negative bacilli (E. coli)',
      organismB: saved?.organismB || '',
      organismC: saved?.organismC || '',
      cultureCondition:
        saved?.cultureCondition || meta?.defaultCondition || 'On nutrient agar for 48 hours aerobically',
      colonyCount: computeInitialColonyCount(code, saved, meta),
      comment: saved?.comment || '',
      showCommercialNames: showBrands,
      pairedMicro: buildPairedMicroDefaults(code, saved),
      sensitivities: parseSavedSensitivities(saved?.sensitivitiesJson),
    };
  };

  const pickPreferredSlot = (slots: CultureSlot[], explicitCode?: string | null): CultureSlot | null => {
    if (slots.length === 0) return null;
    if (explicitCode) {
      const clean = String(explicitCode).trim();
      const unsavedMatch = slots.find((s) => s.cultureCode === clean && !s.isSaved);
      if (unsavedMatch) return unsavedMatch;
      const anyMatch = slots.find((s) => s.cultureCode === clean);
      if (anyMatch) return anyMatch;
    }
    const firstUnsaved = slots.find((s) => !s.isSaved);
    return firstUnsaved || slots[0];
  };

  const initialSlots = buildOrderCultureSlots(
    defaultOrder,
    culturesMeta,
    [],
    defaultOrder?.id === initialOrderId ? initialCultureCode : null
  );
  const initialSlot = pickPreferredSlot(
    initialSlots,
    defaultOrder?.id === initialOrderId ? initialCultureCode : null
  );
  const initialSnapshot = buildSnapshotForSlot(initialSlot);

  const [activeSlotKey, setActiveSlotKey] = useState<string>(initialSlot?.key || 'default-0');
  const [activeCultureResultId, setActiveCultureResultId] = useState<string | null>(
    initialSlot?.cultureResultId || null
  );

  const [cultureCode, setCultureCode] = useState(initialSnapshot.cultureCode);
  const [specimenType, setSpecimenType] = useState(initialSnapshot.specimenType);
  const [organismA, setOrganismA] = useState(initialSnapshot.organismA);
  const [organismB, setOrganismB] = useState(initialSnapshot.organismB);
  const [organismC, setOrganismC] = useState(initialSnapshot.organismC);
  const [cultureCondition, setCultureCondition] = useState(initialSnapshot.cultureCondition);
  const [colonyCount, setColonyCount] = useState(initialSnapshot.colonyCount);
  const [comment, setComment] = useState(initialSnapshot.comment);
  const [showCommercialNames, setShowCommercialNames] = useState<boolean>(
    initialSnapshot.showCommercialNames
  );
  const [pairedMicro, setPairedMicro] = useState(initialSnapshot.pairedMicro);
  const [sensitivities, setSensitivities] = useState<SensitivityEntry[]>(
    initialSnapshot.sensitivities
  );

  // RealLab Active Tool Controls (frmCulture)
  const [activeOrgSlot, setActiveOrgSlot] = useState<OrganismSlot>('A');
  const [activeLevel, setActiveLevel] = useState<SensitivityLevel>('H');
  const [abxSearchBy, setAbxSearchBy] = useState<'abbr' | 'scientific'>('scientific');
  const [abxSearch, setAbxSearch] = useState('');
  const [abxSourceFilter, setAbxSourceFilter] = useState<'all' | 'culture'>('all');
  const [customAbxName, setCustomAbxName] = useState('');
  const [customAbxBrand, setCustomAbxBrand] = useState('');
  const [saving, setSaving] = useState(false);
  const [verifyingCulture, setVerifyingCulture] = useState(false);
  const [deletingSlotKey, setDeletingSlotKey] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const selectedOrderSlots = useMemo(
    () =>
      buildOrderCultureSlots(
        selectedOrder,
        culturesMeta,
        selectedOrder ? extraDraftsByOrderId[selectedOrder.id] || [] : [],
        selectedOrder?.id === initialOrderId ? initialCultureCode : null
      ),
    [selectedOrder, culturesMeta, extraDraftsByOrderId, initialOrderId, initialCultureCode]
  );

  const selectedOrderSlotLabels = useMemo(
    () => getSlotDisplayLabels(selectedOrderSlots),
    [selectedOrderSlots]
  );

  const activeSlot = useMemo(
    () => selectedOrderSlots.find((s) => s.key === activeSlotKey) || selectedOrderSlots[0] || null,
    [selectedOrderSlots, activeSlotKey]
  );

  const isActiveCultureVerified = useMemo(
    () => isCultureResultVerified(activeSlot?.savedRecord),
    [activeSlot]
  );

  const currentSnapshot = useMemo<CultureFormSnapshot>(
    () => ({
      cultureCode,
      specimenType,
      organismA,
      organismB,
      organismC,
      cultureCondition,
      colonyCount,
      comment,
      showCommercialNames,
      pairedMicro,
      sensitivities,
    }),
    [
      cultureCode,
      specimenType,
      organismA,
      organismB,
      organismC,
      cultureCondition,
      colonyCount,
      comment,
      showCommercialNames,
      pairedMicro,
      sensitivities,
    ]
  );

  const isActiveSlotDirty = useMemo(() => {
    if (!selectedOrder || !activeSlot) return false;
    const baseSnap = buildSnapshotForSlot(activeSlot);
    return serializeCultureSnapshot(currentSnapshot) !== serializeCultureSnapshot(baseSnap);
  }, [selectedOrder, activeSlot, currentSnapshot, culturesMeta]);

  const activeCultureMeta = useMemo(
    () => culturesMeta.find((c) => c.code === cultureCode) || culturesMeta[0],
    [culturesMeta, cultureCode]
  );

  const applySnapshotToForm = (snap: CultureFormSnapshot) => {
    setCultureCode(snap.cultureCode);
    setSpecimenType(snap.specimenType);
    setOrganismA(snap.organismA);
    setOrganismB(snap.organismB);
    setOrganismC(snap.organismC);
    setCultureCondition(snap.cultureCondition);
    setColonyCount(snap.colonyCount);
    setComment(snap.comment);
    setShowCommercialNames(snap.showCommercialNames);
    setPairedMicro(snap.pairedMicro);
    setSensitivities(snap.sensitivities);
    setActiveOrgSlot('A');
  };

  const stashCurrentDraftIfDirty = () => {
    if (!selectedOrder || !activeSlot) return;
    const fullKey = `${selectedOrder.id}::${activeSlot.key}`;
    const baseSerialized = serializeCultureSnapshot(buildSnapshotForSlot(activeSlot));
    const currentSerialized = serializeCultureSnapshot(currentSnapshot);
    setDraftsBySlotKey((prev) => {
      if (currentSerialized === baseSerialized) {
        if (!(fullKey in prev)) return prev;
        const next = { ...prev };
        delete next[fullKey];
        return next;
      }
      return { ...prev, [fullKey]: currentSnapshot };
    });
  };

  const refreshAntibioticsData = async () => {
    const res = await fetch('/api/antibiotics');
    if (res.ok) {
      const data = await res.json();
      setMasterList(data.master || []);
      setCultureAntibiotics(data.cultureAntibiotics || []);
    }
  };

  const switchToCultureSlot = (targetSlot: CultureSlot) => {
    if (!selectedOrder || targetSlot.key === activeSlot?.key) return;
    stashCurrentDraftIfDirty();
    setSaveMessage(null);
    const fullKey = `${selectedOrder.id}::${targetSlot.key}`;
    const draft = draftsBySlotKey[fullKey];
    setActiveSlotKey(targetSlot.key);
    setActiveCultureResultId(targetSlot.cultureResultId || null);
    applySnapshotToForm(draft || buildSnapshotForSlot(targetSlot));
  };

  const handleAddExtraCulture = () => {
    if (!selectedOrder) return;
    stashCurrentDraftIfDirty();
    setSaveMessage(null);
    const usedCodes = new Set(selectedOrderSlots.map((s) => s.cultureCode));
    const suggested =
      culturesMeta.find((c) => !usedCodes.has(c.code))?.code ||
      (usedCodes.has('100') ? '102' : '100');
    const newKey = `draft-${Date.now()}`;
    const newDraft = { key: newKey, cultureCode: suggested };
    setExtraDraftsByOrderId((prev) => ({
      ...prev,
      [selectedOrder.id]: [...(prev[selectedOrder.id] || []), newDraft],
    }));
    const newSlot: CultureSlot = {
      key: newKey,
      cultureCode: suggested,
      label: getCultureDisplayName(suggested, culturesMeta),
      isSaved: false,
      isOrdered: false,
      isExtraDraft: true,
    };
    setActiveSlotKey(newKey);
    setActiveCultureResultId(null);
    applySnapshotToForm(buildSnapshotForSlot(newSlot));
  };

  const handleRemoveExtraDraft = (draftKey: string) => {
    if (!selectedOrder) return;
    const remainingDrafts = (extraDraftsByOrderId[selectedOrder.id] || []).filter(
      (d) => d.key !== draftKey
    );
    setExtraDraftsByOrderId((prev) => ({
      ...prev,
      [selectedOrder.id]: remainingDrafts,
    }));
    const fullKey = `${selectedOrder.id}::${draftKey}`;
    setDraftsBySlotKey((prev) => {
      if (!(fullKey in prev)) return prev;
      const next = { ...prev };
      delete next[fullKey];
      return next;
    });
    if (activeSlot?.key === draftKey) {
      const remainingSlots = buildOrderCultureSlots(selectedOrder, culturesMeta, remainingDrafts);
      const nextSlot = remainingSlots[0];
      if (nextSlot) {
        const nextDraft = draftsBySlotKey[`${selectedOrder.id}::${nextSlot.key}`];
        setActiveSlotKey(nextSlot.key);
        setActiveCultureResultId(nextSlot.cultureResultId || null);
        applySnapshotToForm(nextDraft || buildSnapshotForSlot(nextSlot));
      }
    }
  };

  const loadOrderIntoForm = (ord: any, explicitCode?: string) => {
    if (selectedOrder && ord.id !== selectedOrder.id) {
      stashCurrentDraftIfDirty();
    }
    setSelectedOrderId(ord.id);
    setSaveMessage(null);
    const ordDrafts = extraDraftsByOrderId[ord.id] || [];
    const slots = buildOrderCultureSlots(ord, culturesMeta, ordDrafts, explicitCode);
    const chosenSlot = pickPreferredSlot(slots, explicitCode);
    if (chosenSlot) {
      const draft = draftsBySlotKey[`${ord.id}::${chosenSlot.key}`];
      setActiveSlotKey(chosenSlot.key);
      setActiveCultureResultId(chosenSlot.cultureResultId || null);
      applySnapshotToForm(draft || buildSnapshotForSlot(chosenSlot));
    }
  };

  const handleCultureTypeChange = (newCode: string) => {
    setCultureCode(newCode);
    if (selectedOrder && activeSlot?.isExtraDraft) {
      setExtraDraftsByOrderId((prev) => ({
        ...prev,
        [selectedOrder.id]: (prev[selectedOrder.id] || []).map((d) =>
          d.key === activeSlot.key ? { ...d, cultureCode: newCode } : d
        ),
      }));
    }
    const meta = culturesMeta.find((c) => c.code === newCode);
    if (meta) {
      setSpecimenType(meta.defaultSample || meta.samples?.[0] || '');
      if (meta.defaultOrganism) setOrganismA(meta.defaultOrganism);
      if (meta.defaultCondition) setCultureCondition(meta.defaultCondition);
      setColonyCount(
        isUrineCultureCode(newCode) ? meta.defaultColony || 'More than 10,000 Bacterial/mL' : ''
      );
      setPairedMicro(buildPairedMicroDefaults(newCode, null));
    } else if (!isUrineCultureCode(newCode)) {
      setColonyCount('');
    }
  };

  const handleImportPairedMicroFromOrder = () => {
    if (!selectedOrder?.testResults || selectedOrder.testResults.length === 0) {
      setSaveMessage({ type: 'err', text: 'لا توجد نتائج بول أو براز مسجلة في هذا الطلب لجلبها' });
      return;
    }
    const isStool = cultureCode === '101';
    const targetCat = isStool ? 'STOOL' : 'URINE';
    const matchingResults = selectedOrder.testResults.filter(
      (r: any) => r.testDefinition?.category?.code === targetCat
    );
    if (matchingResults.length === 0) {
      setSaveMessage({
        type: 'err',
        text: `لا توجد نتائج مسجلة لقسم ${isStool ? 'Stool' : 'Urine'} في هذا الطلب`,
      });
      return;
    }
    const labelMap: Record<string, string[]> = {
      Reaction: ['U_PH'],
      'Pus Cells': ['U_PUS', 'S_PUS'],
      'R.B.Cs': ['U_RBC', 'S_RBC'],
      RBCs: ['S_RBC', 'U_RBC'],
      WBCs: ['S_PUS', 'U_PUS'],
      'Epithelial Cells': ['U_EPI'],
      Crystal: ['U_CRYS'],
      Fungi: ['U_FUNGI'],
      Bacteria: ['U_BACT'],
      Others: ['U_OTHER'],
      Color: ['S_COL', 'U_COL'],
      Consistency: ['S_CONS'],
      Mucus: ['S_MUC', 'U_MUCUS'],
    };
    const nextItems = pairedMicro.items.map((item) => {
      const codes = labelMap[item.label] || [];
      const hit = matchingResults.find((r: any) => codes.includes(r.testDefinition?.code));
      if (!hit) return item;
      return {
        ...item,
        value: hit.resultValue,
        isAbnormal: hit.flag && hit.flag !== 'normal',
      };
    });
    setPairedMicro((prev) => ({ ...prev, showOnReport: true, items: nextItems }));
    setSaveMessage({ type: 'ok', text: `تم استيراد بيانات الفحص المجهري من قسم ${targetCat} بنجاح` });
  };

  const startCultureOrderForPatient = async (patient: any) => {
    if (!patient?.id || !cultureCategory?.id) {
      setSaveMessage({ type: 'err', text: 'تعذر إنشاء طلب مزرعة — تأكد من تعريف قسم المزارع' });
      return;
    }
    setCreatingOrderForPatientId(patient.id);
    setSaveMessage(null);
    try {
      const targetTestCode = `CULT_${newCultureCodeForPatient}`;
      const matchedTest =
        cultureCategory.tests.find((t) => t.code.toUpperCase() === targetTestCode) ||
        cultureCategory.tests.find((t) => /^CULT_1\d{2}$/i.test(t.code));

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientId: patient.id,
          items: [
            {
              categoryId: cultureCategory.id,
              testDefinitionId: matchedTest?.id || null,
              price: matchedTest?.price || 180,
            },
          ],
          priority: 'routine',
          notes: `Culture order created from Microbiology module (${newCultureCodeForPatient})`,
        }),
      });
      const created = await res.json();
      if (!res.ok) throw new Error(created?.error || 'تعذر إنشاء الطلب');
      const fullCreated = { ...created, testResults: [], cultureResults: [] };
      setOrders((prev) => [fullCreated, ...prev]);
      setSidebarMode('orders');
      loadOrderIntoForm(fullCreated, newCultureCodeForPatient);
      setSaveMessage({
        type: 'ok',
        text: `تم إنشاء طلب مزرعة جديد (${fullCreated.orderNumber}) للمريض ${patient.nameAr || patient.name} — اختر المضادات المزروعة يدوياً الآن.`,
      });
    } catch (err: any) {
      setSaveMessage({ type: 'err', text: err?.message || 'فشل إنشاء طلب المزرعة' });
    } finally {
      setCreatingOrderForPatientId(null);
    }
  };

  // Merge current-culture configured antibiotics + ALL distinct antibiotics across all cultures + full AntibioticMaster (95+)
  const unifiedAntibiotics = useMemo(() => {
    const bySciName = new Map<string, CultureAntibioticRow & { isCulturePreset?: boolean }>();

    for (const row of cultureAntibiotics) {
      if (row.cultureCode !== cultureCode) continue;
      const key = row.scientificName.trim().toLowerCase();
      if (!key) continue;
      bySciName.set(key, { ...row, isCulturePreset: true });
    }

    for (const row of cultureAntibiotics) {
      const key = row.scientificName.trim().toLowerCase();
      if (!key || bySciName.has(key)) continue;
      bySciName.set(key, { ...row, isCulturePreset: false });
    }

    for (const m of masterList) {
      const key = m.scientificName.trim().toLowerCase();
      if (!key || bySciName.has(key)) continue;
      bySciName.set(key, {
        id: `master-${m.id}`,
        cultureCode,
        cultureName: activeCultureMeta?.name || '',
        antiNum: 999,
        symbol: m.symbol || '',
        scientificName: m.scientificName,
        sensitivityThreshold: '',
        unit: '',
        allowPregnant: true,
        allowChildren: true,
        commercialNames: [],
        isCulturePreset: false,
      });
    }

    return Array.from(bySciName.values()).sort((a, b) => {
      if (a.isCulturePreset !== b.isCulturePreset) return a.isCulturePreset ? -1 : 1;
      return a.scientificName.localeCompare(b.scientificName);
    });
  }, [cultureAntibiotics, masterList, cultureCode, activeCultureMeta]);

  const configuredAntibiotics = useMemo(() => {
    const q = abxSearch.trim().toLowerCase();
    return unifiedAntibiotics
      .filter((r) => (abxSourceFilter === 'culture' ? Boolean(r.isCulturePreset) : true))
      .filter((r) => {
        if (!q) return true;
        if (abxSearchBy === 'abbr') {
          return r.symbol.toLowerCase().includes(q) || r.scientificName.toLowerCase().includes(q);
        }
        const brandMatch = (r.commercialNames || []).some((c) =>
          (c.name || '').toLowerCase().includes(q)
        );
        return (
          r.scientificName.toLowerCase().includes(q) ||
          r.symbol.toLowerCase().includes(q) ||
          brandMatch
        );
      });
  }, [unifiedAntibiotics, abxSourceFilter, abxSearch, abxSearchBy]);

  const handleAddCustomAntibiotic = (lvl?: SensitivityLevel) => {
    const sci = customAbxName.trim();
    if (!sci) return;
    const brands = customAbxBrand
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name) => ({ name, print: true }));
    assignAntibiotic(
      {
        id: `custom-${Date.now()}`,
        cultureCode,
        cultureName: activeCultureMeta?.name || '',
        antiNum: 999,
        symbol: sci.slice(0, 4).toUpperCase(),
        scientificName: sci,
        sensitivityThreshold: '',
        unit: '',
        allowPregnant: true,
        allowChildren: true,
        commercialNames: brands,
      },
      lvl || activeLevel
    );
    setCustomAbxName('');
    setCustomAbxBrand('');
  };

  const assignAntibiotic = (abx: CultureAntibioticRow, forceLevel?: SensitivityLevel) => {
    const level = forceLevel || activeLevel;
    const printableBrands = (abx.commercialNames || [])
      .filter((c) => c.print && c.name)
      .map((c) => c.name);
    const defaultBrands =
      printableBrands.length > 0
        ? printableBrands
        : (abx.commercialNames || []).filter((c) => c.name).slice(0, 3).map((c) => c.name);

    setSensitivities((prev) => {
      const idx = prev.findIndex(
        (s) =>
          s.organismSlot === activeOrgSlot &&
          s.antibiotic.toLowerCase() === abx.scientificName.toLowerCase()
      );
      const nextEntry: SensitivityEntry = {
        symbol: abx.symbol,
        antibiotic: abx.scientificName,
        organismSlot: activeOrgSlot,
        sensitivityLevel: level,
        result: levelToFullResult(level),
        zoneMm: idx >= 0 && prev[idx].zoneMm ? prev[idx].zoneMm : '',
        inhibitionThreshold: abx.sensitivityThreshold || '',
        commercialNames: idx >= 0 && prev[idx].commercialNames.length > 0 ? prev[idx].commercialNames : defaultBrands,
        allowPregnant: abx.allowPregnant,
        allowChildren: abx.allowChildren,
      };
      if (idx >= 0) {
        return prev.map((item, i) => (i === idx ? nextEntry : item));
      }
      return [...prev, nextEntry];
    });
  };

  const removeSensitivity = (orgSlot: OrganismSlot, scientificName: string) => {
    setSensitivities((prev) =>
      prev.filter(
        (s) => !(s.organismSlot === orgSlot && s.antibiotic.toLowerCase() === scientificName.toLowerCase())
      )
    );
  };

  const handleSaveCulture = async (options?: { silentSuccess?: boolean }): Promise<any | null> => {
    if (!selectedOrder) return null;
    setSaving(true);
    if (!options?.silentSuccess) setSaveMessage(null);
    try {
      const targetCultureResultId = activeCultureResultId || activeSlot?.cultureResultId || null;
      const savedSlotKeyBefore = activeSlot?.key || activeSlotKey;
      const wasExtraDraft = Boolean(activeSlot?.isExtraDraft);
      const cultureLabel =
        activeCultureMeta?.name || `Culture ${cultureCode}`;

      const payload = {
        cultureResultId: targetCultureResultId || undefined,
        createNew: !targetCultureResultId,
        orderId: selectedOrder.id,
        cultureCode,
        cultureName: cultureLabel,
        specimenType,
        organism: organismA,
        organismB,
        organismC,
        cultureCondition,
        colonyCount: isUrineCultureCode(cultureCode) ? colonyCount : '',
        sensitivitiesJson: sensitivities,
        pairedMicroJson: isUrineCultureCode(cultureCode)
          ? {
              ...pairedMicro,
              items: (pairedMicro.items || []).filter((it) => isUrineExamAllowedItem(it.label)),
            }
          : pairedMicro,
        reportOptionsJson: { showCommercialNames },
        comment,
      };
      const res = await fetch('/api/culture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل الحفظ');

      const { verificationReset, ...savedRecord } = data;
      const prevList = Array.isArray(selectedOrder.cultureResults)
        ? selectedOrder.cultureResults
        : [];
      const exists = prevList.some((c: any) => c.id === savedRecord.id);
      const nextCultureResults = exists
        ? prevList.map((c: any) => (c.id === savedRecord.id ? savedRecord : c))
        : [...prevList, savedRecord];

      const nextExtraDrafts = wasExtraDraft
        ? (extraDraftsByOrderId[selectedOrder.id] || []).filter((d) => d.key !== savedSlotKeyBefore)
        : extraDraftsByOrderId[selectedOrder.id] || [];
      const nextOrderSnapshot = { ...selectedOrder, cultureResults: nextCultureResults };
      const nextSlots = buildOrderCultureSlots(nextOrderSnapshot, culturesMeta, nextExtraDrafts);
      const orderedSlots = nextSlots.filter((s) => s.isOrdered);
      const allOrderedSaved =
        orderedSlots.length === 0 || orderedSlots.every((s) => s.isSaved);
      const allCulturesVerified =
        nextCultureResults.length > 0 &&
        nextCultureResults.every((c: any) => isCultureResultVerified(c));
      const nextStatus = ['delivered', 'cancelled'].includes(selectedOrder.status)
        ? selectedOrder.status
        : selectedOrder.status === 'verified' && !allCulturesVerified
        ? allOrderedSaved
          ? 'completed'
          : 'in_progress'
        : selectedOrder.status === 'verified'
        ? 'verified'
        : allOrderedSaved
        ? 'completed'
        : 'in_progress';
      const parsedOrderConfig = parseOrderReportConfig(selectedOrder.reportConfigJson);
      const nextOrderReportConfigJson = JSON.stringify({
        ...parsedOrderConfig,
        cultureVerified: allCulturesVerified,
      });

      syncGenerationRef.current += 1;
      setOrders((prev) =>
        prev.map((o) =>
          o.id === selectedOrder.id
            ? {
                ...o,
                status: nextStatus,
                reportConfigJson: nextOrderReportConfigJson,
                cultureResults: nextCultureResults,
              }
            : o
        )
      );

      if (wasExtraDraft) {
        setExtraDraftsByOrderId((prev) => ({
          ...prev,
          [selectedOrder.id]: nextExtraDrafts,
        }));
      }

      const fullKey = `${selectedOrder.id}::${savedSlotKeyBefore}`;
      setDraftsBySlotKey((prev) => {
        if (!(fullKey in prev)) return prev;
        const next = { ...prev };
        delete next[fullKey];
        return next;
      });

      const matchedSlot = nextSlots.find((s) => s.cultureResultId === savedRecord.id);
      setActiveCultureResultId(savedRecord.id);
      if (matchedSlot) {
        setActiveSlotKey(matchedSlot.key);
      }

      if (!options?.silentSuccess) {
        const savedCount = nextSlots.filter((s) => s.isSaved).length;
        const progressText =
          nextSlots.length > 1 ? ` (${savedCount}/${nextSlots.length} مسجلة في الطلب)` : '';
        setSaveMessage({
          type: 'ok',
          text: verificationReset
            ? `تم حفظ تعديلات ${cultureLabel}${progressText} — تم إلغاء Verified مؤقتاً حتى تعيد اعتماد النتيجة قبل الطباعة`
            : `تم حفظ نتيجة ${cultureLabel} والحساسية والأسماء التجارية بنجاح${progressText}`,
        });
      }
      return savedRecord;
    } catch (e: any) {
      setSaveMessage({ type: 'err', text: e.message || 'حدث خطأ أثناء الحفظ' });
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVerifyCulture = async () => {
    if (!selectedOrder || verifyingCulture || saving) return;
    const targetIsCurrentlyVerified = isCultureResultVerified(activeSlot?.savedRecord);
    const nextVerified = !targetIsCurrentlyVerified;
    setVerifyingCulture(true);
    setSaveMessage(null);
    try {
      let targetCultureResultId =
        activeCultureResultId || activeSlot?.cultureResultId || null;

      if (nextVerified && (!targetCultureResultId || isActiveSlotDirty)) {
        const savedRecord = await handleSaveCulture({ silentSuccess: true });
        if (!savedRecord?.id) return;
        targetCultureResultId = savedRecord.id;
      }

      if (!targetCultureResultId) {
        setSaveMessage({
          type: 'err',
          text: 'احفظ نتيجة المزرعة أولاً قبل اعتمادها Verified',
        });
        return;
      }

      const res = await fetch('/api/results/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: selectedOrder.id,
          cultureResultId: targetCultureResultId,
          verified: nextVerified,
          includeCulture: true,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          payload?.error || 'تعذر تحديث حالة Verified (تأكد من تسجيل الدخول بصلاحية طبيب أو فني)'
        );
      }

      const updatedList = Array.isArray(payload?.updatedCultureResults)
        ? payload.updatedCultureResults
        : [];
      const updatedMap = new Map<string, string>(
        updatedList.map((u: any) => [String(u.id), String(u.reportOptionsJson)])
      );
      if (!updatedMap.has(targetCultureResultId)) {
        throw new Error('لم يتم استلام حالة Verify المحدّثة من الخادم — حاول مرة أخرى');
      }

      syncGenerationRef.current += 1;
      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== selectedOrder.id) return o;
          const parsedCfg = parseOrderReportConfig(o.reportConfigJson);
          return {
            ...o,
            status: payload?.orderStatus || o.status,
            reportConfigJson: JSON.stringify({
              ...parsedCfg,
              cultureVerified: Boolean(payload?.cultureVerified),
            }),
            cultureResults: (o.cultureResults || []).map((c: any) =>
              updatedMap.has(c.id)
                ? { ...c, reportOptionsJson: updatedMap.get(c.id) }
                : c
            ),
          };
        })
      );

      const cultureLabel =
        selectedOrderSlotLabels[activeSlot?.key || ''] ||
        activeCultureMeta?.name ||
        'المزرعة';
      setSaveMessage({
        type: 'ok',
        text: nextVerified
          ? `تم اعتماد Verified لمزرعة ${cultureLabel} — ستظهر الآن في المعاينة والطباعة والتقرير`
          : `تم إلغاء Verified لمزرعة ${cultureLabel} — لن تظهر في المعاينة أو الطباعة حتى يتم اعتمادها`,
      });
    } catch (e: any) {
      setSaveMessage({
        type: 'err',
        text: e?.message || 'حدث خطأ أثناء تحديث حالة Verified',
      });
    } finally {
      setVerifyingCulture(false);
    }
  };

  const handleRemoveCultureSlot = async (slot: CultureSlot) => {
    if (!selectedOrder || deletingSlotKey) return;
    if (slot.isExtraDraft) {
      handleRemoveExtraDraft(slot.key);
      return;
    }
    if (!slot.cultureResultId && !slot.orderTestId) {
      setSaveMessage({
        type: 'err',
        text: 'لا يوجد سجل محفوظ أو مزرعة مضافة لحذفها من قاعدة البيانات',
      });
      return;
    }
    const label = selectedOrderSlotLabels[slot.key] || slot.label;
    const confirmed = await confirm({
      title: 'إلغاء وحذف المزرعة',
      message: `هل أنت متأكد من إلغاء وحذف «${label}»${slot.isSaved ? ' ونتيجتها المحفوظة' : ''} من هذا الطلب؟`,
      confirmLabel: 'نعم، احذف المزرعة',
      cancelLabel: 'تراجع',
      danger: true,
    });
    if (!confirmed) return;

    setDeletingSlotKey(slot.key);
    setSaveMessage(null);
    try {
      const params = new URLSearchParams({ orderId: selectedOrder.id });
      if (slot.cultureResultId) params.set('cultureResultId', slot.cultureResultId);
      if (slot.orderTestId) params.set('orderTestId', slot.orderTestId);

      const res = await fetch(`/api/culture?${params.toString()}`, {
        method: 'DELETE',
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload?.error || 'تعذر حذف المزرعة');
      }

      const nextCultureResults = Array.isArray(payload?.cultureResults)
        ? payload.cultureResults
        : (selectedOrder.cultureResults || []).filter(
            (c: any) => c.id !== slot.cultureResultId
          );
      const nextOrderTests = Array.isArray(payload?.orderTests)
        ? payload.orderTests
        : (selectedOrder.orderTests || []).filter(
            (ot: any) => ot.id !== slot.orderTestId
          );

      const parsedCfg = parseOrderReportConfig(selectedOrder.reportConfigJson);
      const updatedOrder = {
        ...selectedOrder,
        status: payload?.orderStatus || selectedOrder.status,
        totalAmount:
          typeof payload?.totalAmount === 'number'
            ? payload.totalAmount
            : selectedOrder.totalAmount,
        reportConfigJson: JSON.stringify({
          ...parsedCfg,
          cultureVerified: Boolean(payload?.cultureVerified),
        }),
        cultureResults: nextCultureResults,
        orderTests: nextOrderTests,
      };

      syncGenerationRef.current += 1;
      setOrders((prev) =>
        prev.map((o) => (o.id === selectedOrder.id ? updatedOrder : o))
      );

      const fullKey = `${selectedOrder.id}::${slot.key}`;
      setDraftsBySlotKey((prev) => {
        if (!(fullKey in prev)) return prev;
        const next = { ...prev };
        delete next[fullKey];
        return next;
      });

      const remainingDrafts = extraDraftsByOrderId[selectedOrder.id] || [];
      const nextSlots = buildOrderCultureSlots(
        updatedOrder,
        culturesMeta,
        remainingDrafts
      );
      if (activeSlot?.key === slot.key && nextSlots.length > 0) {
        const nextSlot = nextSlots[0];
        const nextDraft = draftsBySlotKey[`${selectedOrder.id}::${nextSlot.key}`];
        setActiveSlotKey(nextSlot.key);
        setActiveCultureResultId(nextSlot.cultureResultId || null);
        applySnapshotToForm(nextDraft || buildSnapshotForSlot(nextSlot));
      }

      setSaveMessage({
        type: 'ok',
        text: `تم إلغاء وحذف «${label}» من الطلب بنجاح`,
      });
    } catch (e: any) {
      setSaveMessage({
        type: 'err',
        text: e?.message || 'حدث خطأ أثناء حذف المزرعة',
      });
    } finally {
      setDeletingSlotKey(null);
    }
  };

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (!hasCultureRequest(o)) return false;
      if (!q) return true;
      return (
        String(o.orderNumber || '').toLowerCase().includes(q) ||
        String(o.patient?.nameAr || '').toLowerCase().includes(q) ||
        String(o.patient?.name || '').toLowerCase().includes(q) ||
        String(o.patient?.patientCode || '').toLowerCase().includes(q) ||
        String(o.patient?.patientNumber || '').toLowerCase().includes(q) ||
        String(o.patient?.phone || '').toLowerCase().includes(q) ||
        String(o.patient?.insuranceNumber || '').toLowerCase().includes(q)
      );
    });
  }, [orders, orderSearch]);

  const currentSlotSensitivities = useMemo(
    () => sensitivities.filter((s) => s.organismSlot === activeOrgSlot),
    [sensitivities, activeOrgSlot]
  );

  const groupedByLevel = useMemo(() => {
    const groups: Record<SensitivityLevel, SensitivityEntry[]> = { H: [], M: [], L: [], R: [] };
    for (const s of currentSlotSensitivities) {
      groups[s.sensitivityLevel]?.push(s);
    }
    return groups;
  }, [currentSlotSensitivities]);

  return (
    <div className="space-y-4">
      {/* Top Bar + Mode Switcher */}
      <div className="bg-white rounded-[20px] border border-[#F0F0F0] shadow-vora-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-[#0F0F0F] flex items-center gap-2">
            <FlaskConical className="w-6 h-6 text-[#2953E8] shrink-0" />
            <span>الميكروبيولوجي والمزارع والمضادات الحيوية</span>
          </h1>
          <p className="text-xs text-[#858585] mt-0.5">
            نظام المزارع الـ 18 الكامل: اختر المريض ثم حدد المضادات المزروعة يدوياً من كافة قاعدة المضادات والأسماء التجارية وتنبيهات الأمان.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-full bg-[#F4F4F4] self-start">
          <button
            type="button"
            onClick={() => setActiveTab('entry')}
            className={`min-h-[40px] px-3.5 sm:px-4 py-2 rounded-full text-xs font-semibold transition inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'entry'
                ? 'bg-white text-[#2953E8] shadow-vora-sm'
                : 'text-[#656565] hover:text-[#0F0F0F]'
            }`}
          >
            <Microscope className="w-4 h-4" />
            <span>إدخال نتائج المزارع</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('antibiotics')}
            className={`min-h-[40px] px-3.5 sm:px-4 py-2 rounded-full text-xs font-semibold transition inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'antibiotics'
                ? 'bg-[#2953E8] text-white shadow-brand-blue'
                : 'text-[#656565] hover:text-[#0F0F0F]'
            }`}
          >
            <Pill className="w-4 h-4" />
            <span>نافذة المضادات الحيوية ({cultureAntibiotics.length})</span>
          </button>
        </div>
      </div>

      {activeTab === 'antibiotics' ? (
        <AntibioticsManagerPanel
          cultures={culturesMeta}
          masterList={masterList}
          cultureAntibiotics={cultureAntibiotics}
          initialCultureCode={cultureCode}
          onRefreshData={refreshAntibioticsData}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Orders / Registered Patients Sidebar */}
          <div className="lg:col-span-3 glass-panel rounded-2xl border border-slate-200/80 p-3 space-y-3 h-fit">
            {/* Clean Switch: Orders vs Any Registered Patient */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/80">
              <button
                type="button"
                onClick={() => setSidebarMode('orders')}
                className={`min-h-[38px] sm:min-h-[32px] py-1.5 px-2 rounded-lg text-[11px] font-extrabold transition cursor-pointer inline-flex items-center justify-center gap-1 ${
                  sidebarMode === 'orders'
                    ? 'bg-white text-blue-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5 shrink-0" />
                <span>الطلبات ({filteredOrders.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setSidebarMode('patients')}
                className={`min-h-[38px] sm:min-h-[32px] py-1.5 px-2 rounded-lg text-[11px] font-extrabold transition cursor-pointer inline-flex items-center justify-center gap-1 ${
                  sidebarMode === 'patients'
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span>مريض مسجل</span>
              </button>
            </div>

            {sidebarMode === 'orders' ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-700">
                    طلبات المزارع المطلوبة
                  </span>
                  <span className="px-2 py-0.5 rounded-pill bg-blue-50 text-blue-700 border border-blue-200 font-mono text-[11px] font-bold">
                    {filteredOrders.length}
                  </span>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    dir="rtl"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="بحث باسم المريض أو رقم الطلب..."
                    className="w-full min-h-[40px] sm:min-h-[34px] pr-9 pl-3 py-1.5 bg-white border border-slate-200 rounded-xl text-base sm:text-xs"
                  />
                </div>

                <div className="space-y-1.5 max-h-[540px] overflow-y-auto pr-0.5">
                  {filteredOrders.length === 0 && (
                    <div className="py-8 px-3 text-center border border-dashed border-slate-200 rounded-xl space-y-2">
                      <p className="text-xs text-slate-500 font-semibold">
                        لا توجد طلبات مزارع مطابقة حالياً
                      </p>
                      <button
                        type="button"
                        onClick={() => setSidebarMode('patients')}
                        className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>اختر مريضاً مسجلاً لعمل مزرعة</span>
                      </button>
                    </div>
                  )}
                  {filteredOrders.map((ord) => {
                    const isSelected = ord.id === selectedOrderId;
                    const ordSlots = buildOrderCultureSlots(ord, culturesMeta);
                    const savedCount = ordSlots.filter((s) => s.isSaved).length;
                    const totalCount = ordSlots.length;
                    const hasSavedCulture = savedCount > 0;
                    const cultureNames = (ord.orderTests || [])
                      .filter((ot: any) => ot.category?.code === 'CULTURE')
                      .map((ot: any) => ot.testDefinition?.name || 'Culture')
                      .join(' • ');
                    const hasCultureOrder = Boolean(cultureNames);
                    return (
                      <button
                        key={ord.id}
                        type="button"
                        onClick={() => loadOrderIntoForm(ord)}
                        className={`w-full text-right p-3 rounded-[16px] border transition cursor-pointer ${
                          isSelected
                            ? 'bg-[#EEF2FF] border-[#2953E8]'
                            : 'bg-white border-[#F0F0F0] hover:bg-[#F8F9FC]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[11px]">
                          <span className="font-mono font-bold text-blue-700" dir="ltr">
                            {ord.orderNumber}
                          </span>
                          {totalCount > 1 ? (
                            savedCount >= totalCount ? (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold text-[11px] inline-flex items-center gap-0.5">
                                <Check className="w-2.5 h-2.5" />
                                <span>{savedCount}/{totalCount} مسجلة</span>
                              </span>
                            ) : savedCount > 0 ? (
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200 font-bold text-[11px]">
                                {savedCount}/{totalCount} مسجلة
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-bold text-[11px]">
                                {totalCount} مزارع مطلوبة
                              </span>
                            )
                          ) : hasSavedCulture ? (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold text-[11px] inline-flex items-center gap-0.5">
                              <Check className="w-2.5 h-2.5" />
                              <span>مسجلة</span>
                            </span>
                          ) : hasCultureOrder ? (
                            <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-bold text-[11px]">
                              مطلوب مزرعة
                            </span>
                          ) : null}
                        </div>
                        <div className="font-bold text-xs text-slate-900 mt-1 truncate">
                          {ord.patient?.nameAr || ord.patient?.name}
                        </div>
                        {cultureNames && (
                          <div className="text-[11px] font-semibold text-blue-700 truncate mt-0.5" dir="ltr">
                            {cultureNames}
                          </div>
                        )}
                        <div className="text-[11px] text-slate-500 flex items-center justify-between mt-0.5">
                          <span>
                            {ord.patient?.gender === 'female' ? 'أنثى' : 'ذكر'} •{' '}
                            {getPatientAgeDisplayAr(ord.patient, true)}
                          </span>
                          <span dir="ltr">{ord.patient?.patientCode}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <div className="text-[11px] font-bold text-slate-700">
                    اختر نوع المزرعة ثم ابحث عن أي مريض مسجل في السيستم:
                  </div>
                  <WheelSelect
                    value={newCultureCodeForPatient}
                    options={culturesMeta.map((c) => ({
                      value: c.code,
                      label: `${c.code} — ${c.name}`,
                    }))}
                    onChangeValue={setNewCultureCodeForPatient}
                    dir="ltr"
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-[11px] font-bold text-slate-800"
                  />
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={patientQuery}
                      onChange={(e) => setPatientQuery(e.target.value)}
                      placeholder="اسم المريض، الكود، الهاتف، أو الرقم التأميني..."
                      className="w-full pr-8 pl-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1.5 max-h-[500px] overflow-y-auto pr-0.5">
                  {loadingPatients && (
                    <div className="py-6 text-center text-xs text-slate-500 flex items-center justify-center gap-1.5">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>جاري البحث في المرضى...</span>
                    </div>
                  )}
                  {!loadingPatients && patientResults.length === 0 && (
                    <div className="py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                      لا يوجد مرضى مطابقون — جرب جزءاً آخر من الاسم أو كود المريض
                    </div>
                  )}
                  {!loadingPatients &&
                    patientResults.map((p) => {
                      const existingOrd = orders.find((o) => o.patientId === p.id);
                      const isCreating = creatingOrderForPatientId === p.id;
                      return (
                        <div
                          key={p.id}
                          className="p-2.5 rounded-xl border border-slate-200/80 bg-white space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-bold text-xs text-slate-900 truncate">
                                {p.nameAr || p.name}
                              </div>
                              <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                                <span className="font-mono" dir="ltr">{p.patientCode}</span>
                                <span>
                                  • {p.gender === 'female' ? 'أنثى' : 'ذكر'} {getPatientAgeDisplayAr(p, true)}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              disabled={isCreating}
                              onClick={() => startCultureOrderForPatient(p)}
                              className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              {isCreating ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <UserPlus className="w-3 h-3" />
                              )}
                              <span>بدء طلب مزرعة جديد</span>
                            </button>
                            {existingOrd && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSidebarMode('orders');
                                  loadOrderIntoForm(existingOrd, newCultureCodeForPatient);
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold cursor-pointer"
                                title={`فتح الطلب ${existingOrd.orderNumber}`}
                              >
                                آخر طلب
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </>
            )}
          </div>

          {/* Main Culture Entry Workspace (RealLab frmCulture) */}
          <div className="lg:col-span-9 space-y-4">
            {!selectedOrder ? (
              <div className="glass-panel rounded-2xl p-10 text-center text-slate-500 text-sm">
                اختر مريضاً من القائمة لبدء إدخال نتيجة المزرعة.
              </div>
            ) : (
              <>
                {/* Patient Banner (Row 1) + Aligned Culture Switcher & Actions Bar (Row 2) */}
                <div className="glass-panel rounded-2xl border border-slate-200/80 p-4 space-y-3">
                  {/* Row 1: Patient Identity & Progress */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="font-extrabold text-base text-slate-900">
                        {selectedOrder.patient?.nameAr || selectedOrder.patient?.name}
                      </span>
                      <span
                        className="px-2 py-0.5 rounded-pill bg-slate-100 text-slate-700 font-mono text-xs font-bold"
                        dir="ltr"
                      >
                        {selectedOrder.orderNumber}
                      </span>
                      {isChildPatient && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-pill bg-blue-100 text-blue-800 text-[11px] font-bold">
                          <Baby className="w-3.5 h-3.5" />
                          <span>
                            مريض طفل ({getPatientAgeDisplayAr(selectedOrder.patient)}) — فحص أمان الأطفال مفعّل
                          </span>
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                      {(selectedOrder.patient?.department || selectedOrder.patient?.insuranceNumber) && (
                        <span>
                          {selectedOrder.patient?.department ? `القسم: ${selectedOrder.patient.department}` : ''}
                          {selectedOrder.patient?.department && selectedOrder.patient?.insuranceNumber ? ' • ' : ''}
                          {selectedOrder.patient?.insuranceNumber ? `تأمين: ${selectedOrder.patient.insuranceNumber}` : ''}
                        </span>
                      )}
                      <span className="text-[11px] font-bold text-slate-700">
                        المسجلة: {selectedOrderSlots.filter((s) => s.isSaved).length}/{selectedOrderSlots.length}
                        {' • '}
                        <span className={selectedOrderSlots.some((s) => s.isSaved && isCultureResultVerified(s.savedRecord)) ? 'text-emerald-700' : 'text-amber-700'}>
                          Verified: {selectedOrderSlots.filter((s) => s.isSaved && isCultureResultVerified(s.savedRecord)).length}/{selectedOrderSlots.length}
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Row 2: Culture Switcher + Add Culture + Pregnant + Verified + Preview/Print (Single Aligned Row) */}
                  <div className="flex flex-wrap xl:flex-nowrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
                    {/* Culture Switcher Tabs & Add Another */}
                    <div
                      className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1"
                      role="tablist"
                      aria-label="المزارع المطلوبة للمريض"
                    >
                      {selectedOrderSlots.map((slot) => {
                        const isCurrent = slot.key === activeSlot?.key;
                        const hasDraft = isCurrent
                          ? isActiveSlotDirty
                          : Boolean(draftsBySlotKey[`${selectedOrder.id}::${slot.key}`]);
                        const isVerified = slot.isSaved && isCultureResultVerified(slot.savedRecord);
                        const displayLabel = selectedOrderSlotLabels[slot.key] || slot.label;
                        const canDelete = Boolean(
                          slot.isExtraDraft || slot.cultureResultId || slot.orderTestId
                        );
                        const isDeleting = deletingSlotKey === slot.key;

                        return (
                          <div
                            key={slot.key}
                            className={`inline-flex items-stretch h-9 rounded-full border overflow-hidden transition-colors ${
                              isCurrent
                                ? 'bg-[#2953E8] text-white border-[#2953E8] shadow-sm'
                                : isVerified
                                ? 'bg-emerald-50 text-emerald-900 border-emerald-300 hover:bg-emerald-100/70'
                                : slot.isSaved
                                ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100/70'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50 hover:text-blue-700'
                            }`}
                          >
                            <button
                              type="button"
                              role="tab"
                              aria-selected={isCurrent}
                              onClick={() => switchToCultureSlot(slot)}
                              title={
                                hasDraft
                                  ? `${displayLabel} — تعديلات غير محفوظة`
                                  : isVerified
                                  ? `${displayLabel} — معتمدة (Verified) وتظهر في الطباعة`
                                  : slot.isSaved
                                  ? `${displayLabel} — محفوظة لكن غير Verified (لن تظهر في الطباعة)`
                                  : `${displayLabel} — لم تُسجل بعد`
                              }
                              className={`inline-flex items-center gap-1.5 h-full pr-3 ${
                                canDelete ? 'pl-2' : 'pl-3'
                              } text-[11px] font-bold cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2953E8]/50`}
                            >
                              {hasDraft ? (
                                <span
                                  className="w-2 h-2 rounded-full bg-amber-400 shrink-0"
                                  title="تعديلات غير محفوظة"
                                />
                              ) : isVerified ? (
                                <ShieldCheck
                                  className={`w-3.5 h-3.5 shrink-0 ${
                                    isCurrent ? 'text-emerald-200' : 'text-emerald-600'
                                  }`}
                                />
                              ) : slot.isSaved ? (
                                <Check
                                  className={`w-3.5 h-3.5 shrink-0 ${
                                    isCurrent ? 'text-amber-200' : 'text-amber-700'
                                  }`}
                                />
                              ) : (
                                <span
                                  className={`w-2 h-2 rounded-full shrink-0 border ${
                                    isCurrent ? 'border-white/80' : 'border-slate-400'
                                  }`}
                                />
                              )}
                              <span dir="ltr" className="whitespace-nowrap">
                                {displayLabel}
                              </span>
                            </button>
                            {canDelete && (
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveCultureSlot(slot);
                                }}
                                aria-label={`إلغاء ${displayLabel}`}
                                title={
                                  slot.isExtraDraft
                                    ? 'إلغاء مسودة المزرعة الإضافية'
                                    : `إلغاء وحذف ${displayLabel}`
                                }
                                className={`inline-flex items-center justify-center w-8 h-full shrink-0 border-r transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-rose-500/60 ${
                                  isCurrent
                                    ? 'border-white/25 text-white/85 hover:text-white hover:bg-rose-500/80'
                                    : 'border-slate-200/80 text-slate-500 hover:text-rose-700 hover:bg-rose-100'
                                }`}
                              >
                                {isDeleting ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <X className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                        );
                      })}

                      <button
                        type="button"
                        onClick={handleAddExtraCulture}
                        title="إضافة مزرعة أخرى لنفس الطلب دون مسح المزرعة الحالية"
                        className="inline-flex items-center gap-1 h-9 px-3 rounded-full text-[11px] font-bold bg-slate-100 border border-slate-200 text-[#2953E8] hover:bg-blue-50 hover:border-blue-200 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2953E8]/40"
                      >
                        <Plus className="w-3.5 h-3.5 shrink-0" />
                        <span>مزرعة أخرى</span>
                      </button>
                    </div>

                    {/* Right-aligned Safety Toggle + Verified + Preview/Print (exact same height & baseline) */}
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                      <label
                        title="مريضة حامل (فحص أمان الحمل)"
                        className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                          isPregnantPatient
                            ? 'bg-rose-50 border-rose-300 text-rose-800'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isPregnantPatient}
                          onChange={(e) => setIsPregnantPatient(e.target.checked)}
                          className="accent-rose-600"
                        />
                        <HeartPulse className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        <span>مريضة حامل</span>
                      </label>

                      <button
                        type="button"
                        disabled={verifyingCulture || saving}
                        onClick={handleToggleVerifyCulture}
                        title={
                          isActiveCultureVerified
                            ? 'المزرعة معتمدة (Verified) وتظهر في المعاينة والطباعة — اضغط لإلغاء الاعتماد'
                            : 'اضغط لاعتماد المزرعة (Verified) حتى تظهر في المعاينة والطباعة والتقرير'
                        }
                        className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${
                          isActiveCultureVerified
                            ? 'bg-emerald-600 hover:bg-emerald-700 border-emerald-700 text-white shadow-sm'
                            : 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-900'
                        }`}
                      >
                        {verifyingCulture ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        ) : (
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span dir="ltr">{isActiveCultureVerified ? 'Verified ✓' : 'Verify'}</span>
                      </button>

                      <Link
                        href={`/reports/${selectedOrder.id}?from=culture`}
                        prefetch={false}
                        title="معاينة / طباعة التقرير (لا تظهر المزرعة إلا بعد تفعيل Verified)"
                        className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/40"
                      >
                        <Printer className="w-3.5 h-3.5 shrink-0" />
                        <span>معاينة / طباعة</span>
                      </Link>
                    </div>
                  </div>
                </div>

                {saveMessage && (
                  <div
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold border flex items-center justify-between ${
                      saveMessage.type === 'ok'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-rose-50 text-rose-800 border-rose-200'
                    }`}
                  >
                    <span>{saveMessage.text}</span>
                    <button type="button" onClick={() => setSaveMessage(null)} className="cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Culture Type & Organism / Condition / Colony Card (RealLab frmCulture Header) */}
                {/* Culture Form Top: Type, Sample, Colony Count (Urine Only), Organisms A/B/C (RealLab Scroll Selects) */}
                <div className="glass-panel rounded-2xl border border-slate-200/80 p-4 space-y-3" dir="ltr">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Culture Type (100 - 118):
                      </label>
                      <WheelSelect
                        value={cultureCode}
                        options={culturesMeta.map((c) => ({
                          value: c.code,
                          label: `${c.code} — ${c.name}`,
                        }))}
                        onChangeValue={handleCultureTypeChange}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold bg-blue-50/40 text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Sample:</label>
                      <WheelComboField
                        value={specimenType}
                        options={activeCultureMeta?.samples || []}
                        onChange={setSpecimenType}
                        placeholder="Type specimen..."
                      />
                    </div>

                    {isUrineCultureCode(cultureCode) && (
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Colony Count:</label>
                        <WheelComboField
                          value={colonyCount}
                          options={Array.from(
                            new Set([
                              'More than 100,000 Bacterial/mL',
                              'More than 10,000 Bacterial/mL',
                              'Less than 10,000 Bacterial/mL',
                              ...(activeCultureMeta?.colonyCounts || []),
                            ])
                          )}
                          onChange={setColonyCount}
                          allowEmpty
                          emptyLabel="— بدون / فارغ (لا يُطبع في التقرير) —"
                          placeholder="Custom colony count..."
                        />
                      </div>
                    )}

                    <div className={isUrineCultureCode(cultureCode) ? 'md:col-span-2 lg:col-span-3' : ''}>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Culture Condition:</label>
                      <WheelComboField
                        value={cultureCondition}
                        options={activeCultureMeta?.conditions || []}
                        onChange={setCultureCondition}
                        placeholder="Type culture condition..."
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Organism A:</label>
                      <WheelComboField
                        value={organismA}
                        options={activeCultureMeta?.organisms || []}
                        onChange={setOrganismA}
                        selectClassName="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold bg-white text-slate-900"
                        placeholder="Type organism A..."
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Organism B (Optional):</label>
                      <WheelComboField
                        value={organismB}
                        options={activeCultureMeta?.organisms || []}
                        onChange={setOrganismB}
                        allowEmpty
                        emptyLabel="— بدون (Single organism) —"
                        placeholder="Leave empty if single organism"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Organism C (Optional):</label>
                      <WheelComboField
                        value={organismC}
                        options={activeCultureMeta?.organisms || []}
                        onChange={setOrganismC}
                        allowEmpty
                        emptyLabel="— بدون (No 3rd organism) —"
                        placeholder="Optional third isolate"
                      />
                    </div>
                  </div>
                </div>

                {/* Paired Microscopic Examination (Urine / Stool / Direct Film above Culture matching Image 11) */}
                <div className="glass-panel rounded-2xl border border-slate-200/80 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pairedMicro.showOnReport}
                        onChange={(e) =>
                          setPairedMicro((prev) => ({ ...prev, showOnReport: e.target.checked }))
                        }
                        className="w-4 h-4 accent-blue-600"
                      />
                      <span>إظهار الفحص المجهري المرافق أعلى التقرير ({pairedMicro.header})</span>
                    </label>
                    <button
                      type="button"
                      onClick={handleImportPairedMicroFromOrder}
                      className="px-3 py-1 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>جلب تلقائي من نتيجة البول/البراز بالطلب</span>
                    </button>
                  </div>

                  {pairedMicro.showOnReport && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5" dir="ltr">
                      {pairedMicro.items.map((item, idx) => {
                        const metaOptions =
                          activeCultureMeta?.microItems?.find((m) => m.label === item.label)?.options || [];
                        return (
                          <div key={idx} className="p-2 rounded-xl border border-slate-200/80 bg-white space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-bold text-slate-700">{item.label}</span>
                              <label className="inline-flex items-center gap-1 text-[11px] text-slate-500 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={Boolean(item.isAbnormal)}
                                  onChange={(e) => {
                                    const chk = e.target.checked;
                                    setPairedMicro((prev) => ({
                                      ...prev,
                                      items: prev.items.map((it, i) =>
                                        i === idx ? { ...it, isAbnormal: chk } : it
                                      ),
                                    }));
                                  }}
                                  className="accent-slate-700"
                                />
                                <span>Shade</span>
                              </label>
                            </div>
                            {metaOptions.length > 0 ? (
                              <WheelComboField
                                value={item.value}
                                options={metaOptions}
                                allowEmpty
                                emptyLabel="— فارغ —"
                                selectClassName="w-full px-2 py-1 border border-slate-200 rounded-lg text-xs font-medium bg-white text-slate-900"
                                inputClassName="w-full px-2 py-1 border border-blue-400 rounded-lg text-xs font-medium bg-white text-slate-900 outline-none"
                                onChange={(val) => {
                                  setPairedMicro((prev) => ({
                                    ...prev,
                                    items: prev.items.map((it, i) => (i === idx ? { ...it, value: val } : it)),
                                  }));
                                }}
                              />
                            ) : (
                              <input
                                type="text"
                                value={item.value}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setPairedMicro((prev) => ({
                                    ...prev,
                                    items: prev.items.map((it, i) => (i === idx ? { ...it, value: val } : it)),
                                  }));
                                }}
                                className="w-full px-2 py-1 border border-slate-200 rounded-lg text-xs font-medium"
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* RealLab Sensitivity Builder (4 Toggle Modes + Search + Pregnancy/Child Safety + Commercial Brands) */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                  {/* Left Picker: Culture Configured Antibiotics (36 items) */}
                  <div className="xl:col-span-5 glass-panel rounded-2xl border border-slate-200/80 overflow-hidden flex flex-col">
                    <div className="p-3 bg-slate-50 border-b border-slate-200/80 space-y-2.5" dir="ltr">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-slate-800">
                          Assign To:
                        </span>
                        <div className="inline-flex rounded-lg bg-white border border-slate-200 p-0.5">
                          {(['A', 'B', 'C'] as OrganismSlot[]).map((slot) => (
                            <button
                              key={slot}
                              type="button"
                              onClick={() => setActiveOrgSlot(slot)}
                              className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                                activeOrgSlot === slot
                                  ? 'bg-slate-900 text-white'
                                  : 'text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              Org {slot}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* RealLab 4 Sensitivity Toggles */}
                      <div className="grid grid-cols-2 gap-1.5">
                        {(['H', 'M', 'L', 'R'] as SensitivityLevel[]).map((lvl) => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => setActiveLevel(lvl)}
                            className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                              activeLevel === lvl
                                ? LEVEL_META[lvl].btnCls + ' shadow-sm'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {LEVEL_META[lvl].label}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setAbxSourceFilter('all')}
                          className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-extrabold border cursor-pointer transition ${
                            abxSourceFilter === 'all'
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          All Lab Antibiotics ({unifiedAntibiotics.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setAbxSourceFilter('culture')}
                          className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-extrabold border cursor-pointer transition ${
                            abxSourceFilter === 'culture'
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          Culture Preset
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <select
                          value={abxSearchBy}
                          onChange={(e) => setAbxSearchBy(e.target.value as 'abbr' | 'scientific')}
                          className="px-2 py-1.5 rounded-lg bg-blue-600 text-white text-[11px] font-bold"
                        >
                          <option value="scientific">All Fields</option>
                          <option value="abbr">By Abbr.</option>
                        </select>
                        <input
                          type="text"
                          value={abxSearch}
                          onChange={(e) => setAbxSearch(e.target.value)}
                          placeholder="Search name, abbr., or brand..."
                          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                        />
                      </div>

                      {/* Quick manual custom antibiotic add */}
                      <div className="flex items-center gap-1.5 pt-1 border-t border-slate-200/70">
                        <input
                          type="text"
                          value={customAbxName}
                          onChange={(e) => setCustomAbxName(e.target.value)}
                          placeholder="Add custom antibiotic..."
                          className="flex-1 min-w-0 px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px]"
                        />
                        <input
                          type="text"
                          value={customAbxBrand}
                          onChange={(e) => setCustomAbxBrand(e.target.value)}
                          placeholder="Brand (opt)"
                          className="w-24 px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px]"
                        />
                        <button
                          type="button"
                          disabled={!customAbxName.trim()}
                          onClick={() => handleAddCustomAntibiotic()}
                          className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add</span>
                        </button>
                      </div>
                    </div>

                    <div className="overflow-y-auto max-h-[420px] divide-y divide-slate-100" dir="ltr">
                      {configuredAntibiotics.map((abx) => {
                        const existing = currentSlotSensitivities.find(
                          (s) => s.antibiotic.toLowerCase() === abx.scientificName.toLowerCase()
                        );
                        const pregWarn = isPregnantPatient && !abx.allowPregnant;
                        const childWarn = isChildPatient && !abx.allowChildren;
                        const previewBrand = (abx.commercialNames || [])
                          .filter((c) => c.name)
                          .slice(0, 2)
                          .map((c) => c.name)
                          .join(', ');
                        return (
                          <div
                            key={abx.id}
                            onClick={() => assignAntibiotic(abx)}
                            className={`px-3 py-2 flex items-center justify-between gap-2 cursor-pointer transition ${
                              existing
                                ? 'bg-blue-50/70'
                                : pregWarn || childWarn
                                ? 'bg-rose-50/40 hover:bg-rose-50'
                                : 'hover:bg-slate-50'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                {abx.symbol && (
                                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-blue-700 font-mono text-[11px] font-bold">
                                    {abx.symbol}
                                  </span>
                                )}
                                <span className="text-xs font-bold text-slate-900 truncate">
                                  {abx.scientificName}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5 truncate">
                                {previewBrand && <span className="truncate">{previewBrand}</span>}
                                {!abx.allowPregnant && (
                                  <span className="text-rose-600 font-bold inline-flex items-center gap-0.5">
                                    <X className="w-2.5 h-2.5" />
                                    <span>Pregnant</span>
                                  </span>
                                )}
                                {!abx.allowChildren && (
                                  <span className="text-slate-700 font-bold inline-flex items-center gap-0.5">
                                    <X className="w-2.5 h-2.5" />
                                    <span>Child</span>
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                              {(['H', 'M', 'L', 'R'] as SensitivityLevel[]).map((lvl) => {
                                const isActiveHere = existing?.sensitivityLevel === lvl;
                                return (
                                  <button
                                    key={lvl}
                                    type="button"
                                    onClick={() => assignAntibiotic(abx, lvl)}
                                    className={`w-6 h-6 rounded text-[11px] font-extrabold border cursor-pointer ${
                                      isActiveHere
                                        ? LEVEL_META[lvl].btnCls
                                        : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-100'
                                    }`}
                                  >
                                    {lvl}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Right Panel: Selected Antibiogram & Report Options (matching Image 11) */}
                  <div className="xl:col-span-7 glass-panel rounded-2xl border border-slate-200/80 p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                      <div className="text-xs font-extrabold text-slate-900">
                        الجدول المختار لـ Organism {activeOrgSlot} ({currentSlotSensitivities.length})
                      </div>
                      <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={showCommercialNames}
                          onChange={(e) => setShowCommercialNames(e.target.checked)}
                          className="accent-blue-600"
                        />
                        <span>إظهار الأسماء التجارية (Commercial Names) بالتقرير</span>
                      </label>
                    </div>

                    <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1" dir="ltr">
                      {(['H', 'M', 'L', 'R'] as SensitivityLevel[]).map((lvl) => {
                        const list = groupedByLevel[lvl];
                        if (list.length === 0) return null;
                        return (
                          <div key={lvl} className="rounded-xl border border-slate-200 overflow-hidden">
                            <div className="px-3 py-1.5 bg-slate-100 text-xs font-extrabold text-slate-800 flex items-center justify-between">
                              <span>
                                ▲ {LEVEL_META[lvl].label} (Organism {activeOrgSlot}) — {list.length}
                              </span>
                            </div>
                            <div className="divide-y divide-slate-100 bg-white">
                              {list.map((entry, idx) => {
                                const hasPregWarn = isPregnantPatient && !entry.allowPregnant;
                                const hasChildWarn = isChildPatient && !entry.allowChildren;
                                return (
                                  <div key={entry.antibiotic} className="p-2.5 flex flex-wrap items-center gap-2 text-xs">
                                    <span className="w-5 text-slate-400 font-mono text-[11px]">{idx + 1}</span>
                                    <div className="min-w-[160px] flex-1">
                                      <div className="font-bold text-slate-900 flex items-center gap-1.5">
                                        <span>{entry.antibiotic}</span>
                                        {(hasPregWarn || hasChildWarn) && (
                                          <span
                                            title="تحذير: غير مناسب للحامل أو الطفل"
                                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[11px] font-bold"
                                          >
                                            <AlertTriangle className="w-3 h-3" />
                                            <span>{hasPregWarn ? 'حامل!' : 'طفل!'}</span>
                                          </span>
                                        )}
                                      </div>
                                    </div>

                                    <input
                                      type="text"
                                      value={entry.commercialNames.join(', ')}
                                      onChange={(e) => {
                                        const arr = e.target.value
                                          .split(',')
                                          .map((x) => x.trim())
                                          .filter(Boolean);
                                        setSensitivities((prev) =>
                                          prev.map((s) =>
                                            s.organismSlot === activeOrgSlot &&
                                            s.antibiotic === entry.antibiotic
                                              ? { ...s, commercialNames: arr }
                                              : s
                                          )
                                        );
                                      }}
                                      placeholder="Commercial names..."
                                      className="flex-1 min-w-[180px] px-2 py-1 border border-slate-200 rounded-lg text-[11px]"
                                    />

                                    <button
                                      type="button"
                                      onClick={() => removeSensitivity(activeOrgSlot, entry.antibiotic)}
                                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}

                      {currentSlotSensitivities.length === 0 && (
                        <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                          لم تُضف مضادات بعد — اختر المستوى (H/M/L/R) ثم ابحث واضغط على المضادات التي قمت بزراعتها فقط لإضافتها يدوياً.
                        </div>
                      )}
                    </div>

                    <div className="space-y-2 pt-2 border-t border-slate-100">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="block text-xs font-bold text-slate-700">
                          ملاحظات المزرعة (Culture Comment):
                        </label>
                        {comment.trim() && (
                          <button
                            type="button"
                            onClick={() => setComment('')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-600 text-[11px] font-bold cursor-pointer transition"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>مسح الملاحظة</span>
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1.5" dir="ltr">
                        {CULTURE_COMMENT_PRESETS.map((preset) => {
                          const isIncluded = comment.includes(preset.text);
                          return (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => {
                                setComment((prev) => {
                                  const cur = prev.trim();
                                  if (!cur) return preset.text;
                                  if (cur.includes(preset.text)) return prev;
                                  return `${cur}\n${preset.text}`;
                                });
                              }}
                              title={preset.text}
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition ${
                                isIncluded
                                  ? 'bg-blue-600 text-white border-blue-700'
                                  : 'bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-800 border-slate-200 hover:border-blue-300'
                              }`}
                            >
                              {isIncluded ? (
                                <Check className="w-3 h-3 shrink-0" />
                              ) : (
                                <Plus className="w-3 h-3 shrink-0" />
                              )}
                              <span>{preset.label}</span>
                            </button>
                          );
                        })}

                        {customCommentPresets.map((preset) => {
                          const isIncluded = comment.includes(preset.text);
                          return (
                            <div key={preset.id} className="inline-flex items-center">
                              <button
                                type="button"
                                onClick={() => {
                                  setComment((prev) => {
                                    const cur = prev.trim();
                                    if (!cur) return preset.text;
                                    if (cur.includes(preset.text)) return prev;
                                    return `${cur}\n${preset.text}`;
                                  });
                                }}
                                title={preset.text}
                                className={`px-2.5 py-1 rounded-l-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition ${
                                  isIncluded
                                    ? 'bg-blue-600 text-white border-blue-700'
                                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200 hover:border-emerald-300'
                                }`}
                              >
                                {isIncluded ? (
                                  <Check className="w-3 h-3 shrink-0" />
                                ) : (
                                  <Plus className="w-3 h-3 shrink-0" />
                                )}
                                <span>{preset.label}</span>
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await fetch('/api/culture', {
                                    method: 'PATCH',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ action: 'delete', id: preset.id }),
                                  });
                                  if (res.ok) {
                                    const data = await res.json();
                                    if (Array.isArray(data?.presets)) {
                                      setCustomCommentPresets(data.presets);
                                    }
                                  }
                                }}
                                title="حذف الكومنت المحفوظ"
                                className="px-1.5 py-1 rounded-r-lg border border-l-0 border-emerald-200 bg-emerald-50 hover:bg-rose-50 text-emerald-700 hover:text-rose-600 text-[11px] cursor-pointer transition"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          );
                        })}

                        <button
                          type="button"
                          onClick={() => {
                            setShowAddCommentPreset((v) => !v);
                            if (!newCommentText && comment.trim()) {
                              setNewCommentText(comment.trim());
                            }
                          }}
                          className="px-2.5 py-1 rounded-lg border border-dashed border-blue-300 bg-blue-50/70 hover:bg-blue-100 text-blue-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition"
                        >
                          <Plus className="w-3 h-3 shrink-0" />
                          <span>إضافة كومنت محفوظ</span>
                        </button>
                      </div>

                      {showAddCommentPreset && (
                        <div className="p-3 rounded-xl border border-blue-200 bg-blue-50/40 space-y-2" dir="rtl">
                          <div className="text-[11px] font-bold text-blue-900">
                            حفظ كومنت جديد ليظهر دائماً مع الاختيارات الجاهزة:
                          </div>
                          <input
                            type="text"
                            dir="auto"
                            value={newCommentLabel}
                            onChange={(e) => setNewCommentLabel(e.target.value)}
                            placeholder="اسم مختصر للزر (اختياري)..."
                            className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                          />
                          <textarea
                            rows={2}
                            dir="ltr"
                            value={newCommentText}
                            onChange={(e) => setNewCommentText(e.target.value)}
                            placeholder="اكتب نص الكومنت الذي تريد حفظه..."
                            className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setShowAddCommentPreset(false);
                                setNewCommentLabel('');
                                setNewCommentText('');
                              }}
                              className="px-3 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 text-[11px] font-bold cursor-pointer"
                            >
                              إلغاء
                            </button>
                            <button
                              type="button"
                              disabled={savingCommentPreset || !newCommentText.trim()}
                              onClick={async () => {
                                const text = newCommentText.trim();
                                if (!text) return;
                                setSavingCommentPreset(true);
                                try {
                                  const res = await fetch('/api/culture', {
                                    method: 'PATCH',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({
                                      action: 'add',
                                      label: newCommentLabel.trim(),
                                      text,
                                    }),
                                  });
                                  const data = await res.json();
                                  if (!res.ok) throw new Error(data?.error || 'فشل حفظ الكومنت');
                                  if (Array.isArray(data?.presets)) {
                                    setCustomCommentPresets(data.presets);
                                  }
                                  setComment((prev) => {
                                    const cur = prev.trim();
                                    if (!cur) return text;
                                    if (cur.includes(text)) return prev;
                                    return `${cur}\n${text}`;
                                  });
                                  setShowAddCommentPreset(false);
                                  setNewCommentLabel('');
                                  setNewCommentText('');
                                  setSaveMessage({
                                    type: 'ok',
                                    text: 'تم حفظ الكومنت وإضافته مع الكومنتات الجاهزة بنجاح',
                                  });
                                } catch (err: any) {
                                  setSaveMessage({
                                    type: 'err',
                                    text: err?.message || 'حدث خطأ أثناء حفظ الكومنت',
                                  });
                                } finally {
                                  setSavingCommentPreset(false);
                                }
                              }}
                              className="px-3.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-[11px] font-bold cursor-pointer"
                            >
                              {savingCommentPreset ? 'جاري الحفظ...' : 'حفظ الكومنت'}
                            </button>
                          </div>
                        </div>
                      )}

                      <textarea
                        rows={4}
                        dir="ltr"
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white font-medium leading-relaxed"
                        placeholder="اختر تعليقاً جاهزاً من الأعلى أو اكتب ملاحظتك هنا..."
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSaveCulture()}
                        className="px-6 py-2.5 rounded-xl brand-blue-pill text-white font-bold text-xs shadow-brand-blue inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <Check className="w-4 h-4" />
                        <span>
                          {saving
                            ? 'جاري الحفظ...'
                            : selectedOrderSlots.length > 1
                            ? `حفظ نتيجة ${selectedOrderSlotLabels[activeSlot?.key || ''] || activeCultureMeta?.name || 'المزرعة'}`
                            : 'حفظ نتيجة المزرعة والحساسية'}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
