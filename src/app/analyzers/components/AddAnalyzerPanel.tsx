'use client';

import React, { useMemo, useState } from 'react';
import {
  Plus,
  Server,
  Usb,
  Folder,
  Power,
  Trash2,
  BookOpen,
  Search,
  Copy,
  Check,
  Shield,
  Sliders,
} from 'lucide-react';
import {
  UNIVERSAL_ANALYZER_CATALOG,
  findCatalogProfileById,
  type AnalyzerProfileTemplate,
} from '@/lib/analyzerCatalog';
import type { AnalyzerDeviceDto, AnalyzerRuntimeDto } from '../analyzerTypes';
import { useFeedback } from '@/components/ui/Feedback';

interface AddAnalyzerPanelProps {
  devices: AnalyzerDeviceDto[];
  runtime: Record<string, AnalyzerRuntimeDto>;
  comPorts: string[];
  primaryLanIp: string | null;
  selectedId: string | null;
  onSelectDevice: (id: string) => void;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, ok?: boolean) => void;
}

const PROTOCOL_OPTIONS = [
  { value: 'auto', label: 'Auto-Detect (All Formats)' },
  { value: 'hl7', label: 'HL7 v2.x / MLLP' },
  { value: 'astm', label: 'ASTM E1381 / E1394' },
  { value: 'sysmex_standard', label: 'Sysmex Standard (D1U / D2U)' },
  { value: 'erma_pce210', label: 'ERMA PCE-210N' },
  { value: 'boule_xml', label: 'Boule / Swelab XML' },
  { value: 'vidas_xml', label: 'bioMérieux VIDAS XML' },
  { value: 'text', label: 'Plain Text / Printer Mirror' },
];

const SAMPLE_ID_OPTIONS = [
  { value: 'AUTO', label: 'AUTO (OBR-3 → OBR-2 → SPM-2 → SAC-3 → PID)' },
  { value: 'OBR-3', label: 'OBR-3 (Filler Specimen / Barcode)' },
  { value: 'OBR-2', label: 'OBR-2 (Placer Sample ID · Mindray / BS)' },
  { value: 'PID-3', label: 'PID-3 (Patient ID / Lab Slip)' },
  { value: 'PID-2', label: 'PID-2 (External Patient ID · Rayto / Erba)' },
  { value: 'SPM-2', label: 'SPM-2 (HL7 2.5 Specimen Container)' },
  { value: 'SAC-3', label: 'SAC-3 (Rack / Carrier Barcode)' },
];

export default function AddAnalyzerPanel({
  devices,
  runtime,
  comPorts,
  primaryLanIp,
  selectedId,
  onSelectDevice,
  onRefresh,
  onNotify,
}: AddAnalyzerPanelProps) {
  const { confirm } = useFeedback();
  const activeDevice = useMemo(
    () => devices.find((d) => d.id === selectedId) || devices[0] || null,
    [devices, selectedId]
  );

  const [subView, setSubView] = useState<'catalog' | 'configured'>('catalog');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogDept, setCatalogDept] = useState('all');
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customForm, setCustomForm] = useState({
    name: '',
    maker: 'Custom Instrument',
    department: 'hematology',
    transport: 'tcp_server',
    protocol: 'auto',
    port: 5100,
    host: '0.0.0.0',
  });
  const [copiedAddr, setCopiedAddr] = useState(false);

  // Local editable draft synchronized when switching devices
  const [draftOverride, setDraftOverride] = useState<{
    id: string;
    name: string;
    maker: string;
    transport: string;
    protocol: string;
    host: string;
    port: number;
    serialPort: string;
    baudRate: number;
    dataBits: number;
    parity: string;
    stopBits: number;
    watchDir: string;
    sampleIdField: string;
    strictBarcodeOnly: boolean;
    frameIdleMs: number;
    isEnabled: boolean;
    autoSave: boolean;
  } | null>(null);

  const draft = useMemo(() => {
    if (!activeDevice) return null;
    if (draftOverride && draftOverride.id === activeDevice.id) return draftOverride;
    return {
      id: activeDevice.id,
      name: activeDevice.name,
      maker: activeDevice.maker,
      transport: activeDevice.transport,
      protocol: activeDevice.protocol,
      host: activeDevice.host,
      port: activeDevice.port,
      serialPort: activeDevice.serialPort,
      baudRate: activeDevice.baudRate,
      dataBits: activeDevice.dataBits,
      parity: activeDevice.parity,
      stopBits: activeDevice.stopBits,
      watchDir: activeDevice.watchDir || '',
      sampleIdField: activeDevice.sampleIdField || 'AUTO',
      strictBarcodeOnly: Boolean(activeDevice.strictBarcodeOnly),
      frameIdleMs: Number(activeDevice.frameIdleMs || 650),
      isEnabled: activeDevice.isEnabled,
      autoSave: activeDevice.autoSave,
    };
  }, [activeDevice, draftOverride]);

  const updateDraft = (patch: Partial<NonNullable<typeof draft>>) => {
    if (!draft) return;
    setDraftOverride({ ...draft, ...patch });
  };

  const matchedProfile = useMemo(
    () => (activeDevice ? findCatalogProfileById(activeDevice.profileId) : undefined),
    [activeDevice]
  );

  const departments = useMemo(() => {
    const s = new Set(UNIVERSAL_ANALYZER_CATALOG.map((p) => p.department));
    return ['all', ...Array.from(s)];
  }, []);

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return UNIVERSAL_ANALYZER_CATALOG.filter((p) => {
      if (catalogDept !== 'all' && p.department !== catalogDept) return false;
      if (!q) return true;
      const hay = `${p.vendor} ${p.displayName} ${p.models.join(' ')} ${p.protocol} ${p.category}`.toLowerCase();
      return hay.includes(q);
    });
  }, [catalogSearch, catalogDept]);

  const saveDeviceChanges = async () => {
    if (!draft) return;
    setSavingId(draft.id);
    try {
      const res = await fetch('/api/analyzers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save analyzer settings');
      setDraftOverride(null);
      await onRefresh();
      onNotify(`Saved & synced ${draft.name}`, true);
    } catch (err: any) {
      onNotify(err?.message || 'Save failed', false);
    } finally {
      setSavingId(null);
    }
  };

  const toggleEnabled = async (dev: AnalyzerDeviceDto) => {
    setSavingId(dev.id);
    try {
      const res = await fetch('/api/analyzers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: dev.id, isEnabled: !dev.isEnabled }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Toggle failed');
      setDraftOverride(null);
      await onRefresh();
      onNotify(`${dev.name}: ${!dev.isEnabled ? 'Activated' : 'Stopped'}`, true);
    } catch (err: any) {
      onNotify(err?.message || 'Toggle failed', false);
    } finally {
      setSavingId(null);
    }
  };

  const deleteDevice = async (dev: AnalyzerDeviceDto) => {
    if (!(await confirm({ title: 'Remove Analyzer', message: `Remove "${dev.name}" from LabWise configured analyzers?`, confirmLabel: 'Remove', danger: true }))) return;
    setSavingId(dev.id);
    try {
      const res = await fetch(`/api/analyzers?id=${encodeURIComponent(dev.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');
      setDraftOverride(null);
      await onRefresh();
      onNotify(`Removed ${dev.name}`, true);
    } catch (err: any) {
      onNotify(err?.message || 'Delete failed', false);
    } finally {
      setSavingId(null);
    }
  };

  const pickFreeTcpPort = (preferred: number) => {
    const used = new Set(devices.map((d) => d.port));
    if (!used.has(preferred)) return preferred;
    let candidate = preferred + 1;
    while (used.has(candidate) && candidate < 65000) candidate++;
    return candidate;
  };

  const addFromCatalog = async (profile: AnalyzerProfileTemplate) => {
    const uniqueSuffix = String(Date.now()).slice(-4);
    const codeBase = profile.id.toUpperCase().replace(/[^A-Z0-9]+/g, '_');
    const code = devices.some((d) => d.code === codeBase) ? `${codeBase}_${uniqueSuffix}` : codeBase;
    const assignedPort =
      profile.recommendedTransport === 'tcp_server'
        ? pickFreeTcpPort(profile.defaultTcpPort || 5100)
        : profile.defaultTcpPort || 5100;

    setSavingId(`catalog-${profile.id}`);
    try {
      const res = await fetch('/api/analyzers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profileId: profile.id,
          code,
          name: profile.displayName,
          maker: profile.vendor,
          department: profile.department,
          transport: profile.recommendedTransport,
          protocol: profile.protocol,
          host: profile.recommendedTransport === 'tcp_client' ? '192.168.1.200' : '0.0.0.0',
          port: assignedPort,
          serialPort: comPorts[0] || 'COM1',
          baudRate: profile.serial?.baud || 9600,
          dataBits: profile.serial?.dataBits || 8,
          parity: profile.serial?.parity || 'none',
          stopBits: profile.serial?.stopBits || 1,
          sampleIdField: profile.sampleIdField || 'AUTO',
          strictBarcodeOnly: profile.strictBarcodeOnly,
          frameIdleMs: profile.frameIdleMs || 650,
          isEnabled: true,
          autoSave: true,
          codeMappings: profile.codeMappings || {},
          suppressedCodes: profile.suppressedCodes || [],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not add analyzer');
      await fetch('/api/analyzers/prepare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'apply_firewall', extraPorts: [assignedPort] }),
      }).catch(() => {});
      await onRefresh();
      if (data.device?.id) onSelectDevice(data.device.id);
      setSubView('configured');
      onNotify(
        `Added & started ${profile.displayName} (Port ${assignedPort}, ${profile.protocol.toUpperCase()})`,
        true
      );
    } catch (err: any) {
      onNotify(err?.message || 'Failed to add profile', false);
    } finally {
      setSavingId(null);
    }
  };

  const addCustomDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customForm.name.trim()) return;
    const code = customForm.name
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 20) + '_' + String(Date.now()).slice(-3);

    setSavingId('custom-new');
    try {
      const res = await fetch('/api/analyzers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          name: customForm.name.trim(),
          maker: customForm.maker.trim() || 'Custom',
          department: customForm.department,
          transport: customForm.transport,
          protocol: customForm.protocol,
          host: customForm.host,
          port: customForm.port,
          isEnabled: true,
          autoSave: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create device');
      setShowCustomForm(false);
      setCustomForm({
        name: '',
        maker: 'Custom Instrument',
        department: 'hematology',
        transport: 'tcp_server',
        protocol: 'auto',
        port: 5100,
        host: '0.0.0.0',
      });
      await onRefresh();
      if (data.device?.id) onSelectDevice(data.device.id);
      onNotify(`Added custom analyzer ${customForm.name}`, true);
    } catch (err: any) {
      onNotify(err?.message || 'Failed to create device', false);
    } finally {
      setSavingId(null);
    }
  };

  const getRuntimeDot = (dev: AnalyzerDeviceDto) => {
    const rt = runtime[dev.id];
    if (!dev.isEnabled || rt?.state === 'stopped') return 'bg-slate-300';
    if (rt?.state === 'error') return 'bg-rose-500';
    if (rt?.state === 'connected') return 'bg-emerald-500 animate-pulse';
    if (rt?.state === 'listening' || rt?.state === 'watching') return 'bg-sky-500 animate-pulse';
    return 'bg-blue-400';
  };

  return (
    <div className="space-y-4">
      {/* Top Sub-Navigation so both 88-Profile Catalog & Configured Devices are 1 click away */}
      <div className="bg-white rounded-xl border border-slate-200 p-2 shadow-2xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubView('catalog')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
              subView === 'catalog'
                ? 'bg-sky-700 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>
              All Ready Analyzers Catalog ({UNIVERSAL_ANALYZER_CATALOG.length} Families · 375+ Models)
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('configured')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
              subView === 'configured'
                ? 'bg-sky-700 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            <span>Configured Lab Devices ({devices.length})</span>
          </button>
        </div>
        <div className="text-[11px] text-slate-500 px-2">
          اختر الجهاز من الكتالوج وسيتم ضبط البروتوكول والأكواد وخطوات الربط تلقائياً
        </div>
      </div>

      {subView === 'configured' && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left List */}
        <div className="lg:col-span-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-800">
              Configured Analyzers ({devices.length})
            </h3>
            <button
              type="button"
              onClick={() => setShowCustomForm((v) => !v)}
              className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Custom</span>
            </button>
          </div>

          {showCustomForm && (
            <form
              onSubmit={addCustomDevice}
              className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2"
            >
              <div className="text-xs font-bold text-slate-700">New Custom Analyzer</div>
              <input
                type="text"
                required
                placeholder="Model name (e.g. Rayto RT-7600)"
                value={customForm.name}
                onChange={(e) => setCustomForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Maker"
                  value={customForm.maker}
                  onChange={(e) => setCustomForm((f) => ({ ...f, maker: e.target.value }))}
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                />
                <input
                  type="number"
                  placeholder="Port"
                  value={customForm.port}
                  onChange={(e) =>
                    setCustomForm((f) => ({ ...f, port: parseInt(e.target.value || '5100', 10) }))
                  }
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCustomForm(false)}
                  className="text-xs text-slate-500 px-2 py-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="text-xs font-bold bg-sky-600 text-white px-3 py-1 rounded-lg"
                >
                  Create &amp; Listen
                </button>
              </div>
            </form>
          )}

          <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
            {devices.map((dev) => {
              const rt = runtime[dev.id];
              const isSelected = activeDevice?.id === dev.id;
              return (
                <div
                  key={dev.id}
                  onClick={() => {
                    setDraftOverride(null);
                    onSelectDevice(dev.id);
                  }}
                  className={`cursor-pointer rounded-xl border p-3 transition-[background-color,border-color,color,box-shadow,transform] ${
                    isSelected
                      ? 'bg-sky-50/70 border-sky-400 shadow-sm'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${getRuntimeDot(dev)}`} />
                        <span className="text-xs sm:text-sm font-bold text-slate-800 truncate">
                          {dev.name}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {dev.maker} · {dev.protocol.toUpperCase()} ·{' '}
                        {dev.transport === 'serial'
                          ? dev.serialPort
                          : dev.transport === 'folder'
                          ? 'Folder'
                          : `Port ${dev.port}`}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleEnabled(dev);
                      }}
                      title={dev.isEnabled ? 'Stop listener' : 'Enable listener'}
                      className={`p-1.5 rounded-lg border text-xs shrink-0 ${
                        dev.isEnabled
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-slate-100 border-slate-200 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1.5 truncate">
                    {rt?.detail || dev.lastStatus || 'Standby'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Detail Editor + Setup Instructions */}
        <div className="lg:col-span-8">
          {draft && activeDevice ? (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-base font-bold text-slate-800">{draft.name}</h4>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 uppercase">
                      {activeDevice.code}
                    </span>
                    {matchedProfile && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-sky-100 text-sky-800">
                        Catalog Profile: {matchedProfile.id}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {runtime[activeDevice.id]?.detail || activeDevice.lastStatus || 'Configure transport & matching rules'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => deleteDevice(activeDevice)}
                    className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                  <button
                    type="button"
                    onClick={saveDeviceChanges}
                    disabled={savingId === activeDevice.id}
                    className="text-xs font-bold px-4 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white shadow-sm disabled:opacity-60"
                  >
                    {savingId === activeDevice.id ? 'Saving...' : 'Save & Restart Listener'}
                  </button>
                </div>
              </div>

              {/* Point Instrument Helper Box */}
              {draft.transport === 'tcp_server' && (
                <div className="rounded-lg bg-sky-50 border border-sky-200 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="text-sky-900">
                    <span className="font-bold">On the Analyzer Screen:</span> Set Host / Server IP ={' '}
                    <span className="font-mono font-bold bg-white px-1.5 py-0.5 rounded border border-sky-200">
                      {primaryLanIp || 'THIS_PC_IP'}
                    </span>{' '}
                    and Port ={' '}
                    <span className="font-mono font-bold bg-white px-1.5 py-0.5 rounded border border-sky-200">
                      {draft.port}
                    </span>
                  </div>
                  {primaryLanIp && (
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(`${primaryLanIp}:${draft.port}`).catch(() => {});
                        setCopiedAddr(true);
                        setTimeout(() => setCopiedAddr(false), 1600);
                      }}
                      className="text-[11px] font-bold px-2.5 py-1 rounded bg-white border border-sky-300 text-sky-800 flex items-center gap-1"
                    >
                      {copiedAddr ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedAddr ? 'Copied!' : `Copy ${primaryLanIp}:${draft.port}`}</span>
                    </button>
                  )}
                </div>
              )}

              {/* Transport Mode Selector */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'tcp_server', label: 'TCP Server', sub: 'PC Listens', icon: Server },
                  { id: 'tcp_client', label: 'TCP Client', sub: 'PC Connects Out', icon: Server },
                  { id: 'serial', label: 'RS-232 COM', sub: 'Serial Cable', icon: Usb },
                  { id: 'folder', label: 'Drop Folder', sub: 'File / XML Watch', icon: Folder },
                ].map((t) => {
                  const Icon = t.icon;
                  const active = draft.transport === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => updateDraft({ transport: t.id })}
                      className={`p-2.5 rounded-xl border text-left transition-[background-color,border-color,color,box-shadow,transform] ${
                        active
                          ? 'bg-sky-700 border-sky-700 text-white shadow-sm'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        <Icon className="w-3.5 h-3.5" />
                        <span>{t.label}</span>
                      </div>
                      <div className={`text-[11px] mt-0.5 ${active ? 'text-sky-100' : 'text-slate-500'}`}>
                        {t.sub}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Fields Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Analyzer Name
                  </label>
                  <input
                    type="text"
                    value={draft.name}
                    onChange={(e) => updateDraft({ name: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Communication Protocol
                  </label>
                  <select
                    value={draft.protocol}
                    onChange={(e) => updateDraft({ protocol: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                  >
                    {PROTOCOL_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    HL7 / ASTM Sample ID Segment
                  </label>
                  <select
                    value={draft.sampleIdField}
                    onChange={(e) => updateDraft({ sampleIdField: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                  >
                    {SAMPLE_ID_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>

                {(draft.transport === 'tcp_server' || draft.transport === 'tcp_client') && (
                  <>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        {draft.transport === 'tcp_client' ? 'Analyzer Remote IP' : 'Bind IP (0.0.0.0 = All NICs)'}
                      </label>
                      <input
                        type="text"
                        value={draft.host}
                        onChange={(e) => updateDraft({ host: e.target.value })}
                        className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        TCP / UDP Port
                      </label>
                      <input
                        type="number"
                        value={draft.port}
                        onChange={(e) => updateDraft({ port: parseInt(e.target.value || '5000', 10) })}
                        className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                  </>
                )}

                {draft.transport === 'serial' && (
                  <>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Windows COM Port
                      </label>
                      <input
                        type="text"
                        list="labwise-com-ports"
                        value={draft.serialPort}
                        onChange={(e) => updateDraft({ serialPort: e.target.value })}
                        className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                      />
                      <datalist id="labwise-com-ports">
                        {comPorts.map((c) => (
                          <option key={c} value={c} />
                        ))}
                      </datalist>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Baud Rate / Parity
                      </label>
                      <div className="flex gap-1.5">
                        <select
                          value={draft.baudRate}
                          onChange={(e) => updateDraft({ baudRate: parseInt(e.target.value, 10) })}
                          className="w-2/3 px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                        >
                          {[2400, 4800, 9600, 19200, 38400, 57600, 115200].map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                        <select
                          value={draft.parity}
                          onChange={(e) => updateDraft({ parity: e.target.value })}
                          className="w-1/3 px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                        >
                          <option value="none">None</option>
                          <option value="even">Even</option>
                          <option value="odd">Odd</option>
                        </select>
                      </div>
                    </div>
                  </>
                )}

                {draft.transport === 'folder' && (
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Watch Directory (exports .txt / .hl7 / .astm / .xml / .csv)
                    </label>
                    <input
                      type="text"
                      placeholder="C:\\AnalyzerExport"
                      value={draft.watchDir}
                      onChange={(e) => updateDraft({ watchDir: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Stream Flush Timeout (ms)
                  </label>
                  <input
                    type="number"
                    min={250}
                    max={10000}
                    value={draft.frameIdleMs}
                    onChange={(e) =>
                      updateDraft({ frameIdleMs: parseInt(e.target.value || '650', 10) })
                    }
                    className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              {/* Matching & Safety Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.autoSave}
                    onChange={(e) => updateDraft({ autoSave: e.target.checked })}
                    className="mt-0.5 rounded border-slate-300 text-sky-600"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-800">Auto-Save Results to Order</div>
                    <div className="text-[11px] text-slate-500">
                      Automatically writes matched runs into patient test results
                    </div>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.strictBarcodeOnly}
                    onChange={(e) => updateDraft({ strictBarcodeOnly: e.target.checked })}
                    className="mt-0.5 rounded border-slate-300 text-sky-600"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-800 flex items-center gap-1">
                      <Shield className="w-3.5 h-3.5 text-blue-600" />
                      <span>Strict Barcode Mode (No Daily Seq # Fallback)</span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Holds results in Unmatched Inbox unless exact barcode / order number matches
                    </div>
                  </div>
                </label>
              </div>

              {/* Bilingual Setup Guide shown prominently */}
              {matchedProfile && matchedProfile.setupSteps.length > 0 && (
                <div className="rounded-xl border border-slate-300 bg-slate-50/70 p-3.5 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                    <BookOpen className="w-4 h-4 text-blue-600" />
                    <span>
                      Instrument Setup Instructions ({matchedProfile.displayName})
                    </span>
                  </div>
                  <ol className="space-y-1.5 text-xs">
                    {matchedProfile.setupSteps.map((step, i) => (
                      <li key={i} className="bg-white rounded-lg px-3 py-2 border border-slate-200">
                        <div className="font-semibold text-slate-900">
                          {i + 1}. {step.en}
                        </div>
                        <div className="text-slate-600 mt-0.5 text-[11px]" dir="rtl">
                          {step.ar}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              Select an analyzer on the left or switch to All Ready Analyzers Catalog above.
            </div>
          )}
        </div>
      </div>
      )}

      {/* 88-Profile Universal Analyzer Catalog */}
      {subView === 'catalog' && (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-sky-700" />
              <h3 className="text-sm sm:text-base font-bold text-slate-800">
                Universal Instrument Catalog ({UNIVERSAL_ANALYZER_CATALOG.length} Ready Profiles · 375+ Models)
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Search any analyzer model (Mindray, Sysmex, Roche Cobas, Beckman, Nihon Kohden, bioMérieux VIDAS, Boule, Erba, Rayto...) and click Add to auto-configure protocol, ports &amp; code mappings.
            </p>
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search brand or model (e.g. BC-5300)..."
              value={catalogSearch}
              onChange={(e) => setCatalogSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        {/* Department filter pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {departments.map((dept) => (
            <button
              key={dept}
              type="button"
              onClick={() => setCatalogDept(dept)}
              className={`px-3 py-1 rounded-full text-xs font-bold capitalize whitespace-nowrap transition-colors ${
                catalogDept === dept
                  ? 'bg-sky-700 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {dept === 'all' ? `All (${UNIVERSAL_ANALYZER_CATALOG.length})` : dept.replace('_', ' ')}
            </button>
          ))}
        </div>

        {/* Profile Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[540px] overflow-y-auto pr-1">
          {filteredCatalog.map((profile) => (
            <div
              key={profile.id}
              className="rounded-xl border border-slate-200 hover:border-sky-300 bg-slate-50/40 p-3 flex flex-col justify-between gap-2.5 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
                      {profile.vendor} · {profile.department}
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-slate-800 mt-0.5">
                      {profile.displayName}
                    </div>
                  </div>
                  <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 shrink-0">
                    {profile.protocol.toUpperCase()}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                  Models: {profile.models.join(', ')}
                </div>
                {profile.setupSteps?.[0] && (
                  <div className="text-[11px] text-blue-800 bg-blue-50/80 border border-blue-100 rounded px-2 py-1 mt-1.5 line-clamp-2">
                    Setup: {profile.setupSteps[0].en}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                <span className="text-[11px] font-mono text-slate-500">
                  {profile.recommendedTransport === 'serial'
                    ? `COM ${profile.serial?.baud}`
                    : profile.recommendedTransport === 'folder'
                    ? 'Folder / XML'
                    : `TCP :${profile.defaultTcpPort}`}
                  {' · '}ID: {profile.sampleIdField}
                </span>
                <button
                  type="button"
                  onClick={() => addFromCatalog(profile)}
                  disabled={savingId === `catalog-${profile.id}`}
                  className="text-xs font-bold px-3 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white flex items-center gap-1 disabled:opacity-60"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{savingId === `catalog-${profile.id}` ? 'Setting up...' : 'Add & Configure'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
      )}
    </div>
  );
}
