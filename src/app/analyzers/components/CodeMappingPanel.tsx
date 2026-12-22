'use client';

import React, { useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  Ban,
  Sparkles,
  Check,
} from 'lucide-react';
import type {
  AnalyzerDeviceDto,
  AnalyzerLogDto,
  TestDefinitionOption,
} from '../analyzerTypes';

interface CodeMappingPanelProps {
  devices: AnalyzerDeviceDto[];
  logs: AnalyzerLogDto[];
  testDefinitions: TestDefinitionOption[];
  selectedDeviceId: string | null;
  onSelectDevice: (id: string) => void;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, ok?: boolean) => void;
}

export default function CodeMappingPanel({
  devices,
  logs,
  testDefinitions,
  selectedDeviceId,
  onSelectDevice,
  onRefresh,
  onNotify,
}: CodeMappingPanelProps) {
  const activeDevice = useMemo(
    () => devices.find((d) => d.id === selectedDeviceId) || devices[0] || null,
    [devices, selectedDeviceId]
  );

  const [saving, setSaving] = useState(false);
  const [newWireCode, setNewWireCode] = useState('');
  const [newLisCode, setNewLisCode] = useState('');
  const [newSuppressedCode, setNewSuppressedCode] = useState('');
  const [unmappedChoices, setUnmappedChoices] = useState<Record<string, string>>({});

  // Local map/suppressed overrides while editing selected device
  const [mapDraft, setMapDraft] = useState<{
    deviceId: string;
    mappings: Record<string, string>;
    suppressed: string[];
  } | null>(null);

  const effectiveMappings = useMemo<Record<string, string>>(() => {
    if (!activeDevice) return {};
    if (mapDraft && mapDraft.deviceId === activeDevice.id) return mapDraft.mappings;
    try {
      return JSON.parse(activeDevice.codeMappingsJson || '{}');
    } catch {
      return {};
    }
  }, [activeDevice, mapDraft]);

  const effectiveSuppressed = useMemo<string[]>(() => {
    if (!activeDevice) return [];
    if (mapDraft && mapDraft.deviceId === activeDevice.id) return mapDraft.suppressed;
    try {
      const arr = JSON.parse(activeDevice.suppressedCodesJson || '[]');
      return Array.isArray(arr) ? arr.map((x) => String(x)) : [];
    } catch {
      return [];
    }
  }, [activeDevice, mapDraft]);

  // Discover unmapped instrument codes from recent logs
  const discoveredUnmappedCodes = useMemo(() => {
    const counts = new Map<string, number>();
    const targetLogs = activeDevice
      ? logs.filter((l) => l.deviceId === activeDevice.id || l.analyzerName === activeDevice.name)
      : logs;

    for (const log of targetLogs) {
      try {
        const parsed = JSON.parse(log.parsedData || '{}');
        const arr: string[] = Array.isArray(parsed.unmappedCodes) ? parsed.unmappedCodes : [];
        for (const raw of arr) {
          const clean = String(raw || '').trim();
          if (!clean) continue;
          if (effectiveMappings[clean] || effectiveSuppressed.includes(clean.toUpperCase())) continue;
          counts.set(clean, (counts.get(clean) || 0) + 1);
        }
      } catch {}
    }
    return Array.from(counts.entries()).map(([code, hits]) => ({ code, hits }));
  }, [logs, activeDevice, effectiveMappings, effectiveSuppressed]);

  const updateLocal = (nextMappings: Record<string, string>, nextSuppressed: string[]) => {
    if (!activeDevice) return;
    setMapDraft({
      deviceId: activeDevice.id,
      mappings: nextMappings,
      suppressed: nextSuppressed,
    });
  };

  const persistMappings = async (
    mappingsToSave = effectiveMappings,
    suppressedToSave = effectiveSuppressed
  ) => {
    if (!activeDevice) return;
    setSaving(true);
    try {
      const res = await fetch('/api/analyzers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: activeDevice.id,
          codeMappings: mappingsToSave,
          suppressedCodes: suppressedToSave,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save code mappings');
      setMapDraft(null);
      await onRefresh();
      onNotify(`Saved ${Object.keys(mappingsToSave).length} code mapping(s) for ${activeDevice.name}`, true);
    } catch (err: any) {
      onNotify(err?.message || 'Save failed', false);
    } finally {
      setSaving(false);
    }
  };

  const handleMapUnmapped = async (wireCode: string) => {
    const chosenLis = (unmappedChoices[wireCode] || '').trim().toUpperCase();
    if (!chosenLis) {
      onNotify('Choose a LabWise TestDefinition code first.', false);
      return;
    }
    const nextMap = { ...effectiveMappings, [wireCode]: chosenLis };
    updateLocal(nextMap, effectiveSuppressed);
    await persistMappings(nextMap, effectiveSuppressed);
  };

  const handleSuppressWireCode = async (wireCode: string) => {
    const cleanUpper = wireCode.trim().toUpperCase();
    const nextSup = Array.from(new Set([...effectiveSuppressed, cleanUpper]));
    updateLocal(effectiveMappings, nextSup);
    await persistMappings(effectiveMappings, nextSup);
  };

  const handleAddManualRow = (e: React.FormEvent) => {
    e.preventDefault();
    const wire = newWireCode.trim();
    const lis = newLisCode.trim().toUpperCase();
    if (!wire || !lis) return;
    updateLocal({ ...effectiveMappings, [wire]: lis }, effectiveSuppressed);
    setNewWireCode('');
    setNewLisCode('');
  };

  return (
    <div className="space-y-5">
      {/* Device selector & Save button */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 sm:flex-wrap min-w-0 w-full sm:w-auto">
          <label className="text-xs font-bold text-slate-700 shrink-0">Configured Analyzer:</label>
          <select
            value={activeDevice?.id || ''}
            onChange={(e) => {
              setMapDraft(null);
              onSelectDevice(e.target.value);
            }}
            className="w-full sm:w-auto max-w-full min-w-0 min-h-[40px] sm:min-h-[34px] px-3 py-1.5 text-base sm:text-xs font-bold bg-slate-50 border border-slate-300 rounded-lg truncate"
          >
            {devices.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.protocol.toUpperCase()})
              </option>
            ))}
          </select>
          <span className="text-xs text-slate-500">
            {Object.keys(effectiveMappings).length} active mapping(s) · {testDefinitions.length} LabWise tests loaded
          </span>
        </div>

        <button
          type="button"
          onClick={() => persistMappings()}
          disabled={saving || !activeDevice}
          className="w-full sm:w-auto min-h-[40px] sm:min-h-[34px] px-4 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-60 shrink-0 cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" />
          <span>{saving ? 'Saving...' : 'Save Code Mapping'}</span>
        </button>
      </div>

      {/* Auto-Discovered Unmapped Wire Codes */}
      {discoveredUnmappedCodes.length > 0 && (
        <div className="ds-card border-slate-300 bg-slate-50/70 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-900">
            <Sparkles className="w-4 h-4 text-blue-600" />
            <span>
              Unmapped Instrument Wire Codes Detected ({discoveredUnmappedCodes.length}) — Link or Suppress in 1 Click
            </span>
          </div>
          <div className="space-y-2">
            {discoveredUnmappedCodes.map(({ code, hits }) => (
              <div
                key={code}
                className="bg-white rounded-xl border border-slate-300/80 p-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                    {code}
                  </span>
                  <span className="text-[11px] text-slate-500">seen in {hits} packet(s)</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={unmappedChoices[code] || ''}
                    onChange={(e) =>
                      setUnmappedChoices((prev) => ({ ...prev, [code]: e.target.value }))
                    }
                    className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg max-w-xs"
                  >
                    <option value="">Map to LabWise Test...</option>
                    {testDefinitions.map((td) => (
                      <option key={td.code} value={td.code}>
                        {td.code} — {td.name} {td.unit ? `(${td.unit})` : ''}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleMapUnmapped(code)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                  >
                    Map
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSuppressWireCode(code)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1"
                  >
                    <Ban className="w-3 h-3" />
                    <span>Ignore</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Mapping Table + Suppressed List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
          <h4 className="text-xs sm:text-sm font-bold text-slate-800">
            Instrument Wire Code → LabWise TestDefinition Code
          </h4>

          <form onSubmit={handleAddManualRow} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              placeholder="Analyzer code (e.g. GLU-HK, *327)"
              value={newWireCode}
              onChange={(e) => setNewWireCode(e.target.value)}
              className="sm:col-span-4 px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
            />
            <select
              value={newLisCode}
              onChange={(e) => setNewLisCode(e.target.value)}
              className="sm:col-span-6 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
            >
              <option value="">Select target LabWise test code...</option>
              {testDefinitions.map((td) => (
                <option key={td.code} value={td.code}>
                  {td.code} — {td.name} ({td.categoryCode})
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="sm:col-span-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </form>

          <div className="max-h-96 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100">
            {Object.entries(effectiveMappings).length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No per-device overrides configured. Built-in 290+ universal aliases still resolve standard names automatically!
              </div>
            ) : (
              Object.entries(effectiveMappings).map(([wire, target]) => (
                <div
                  key={wire}
                  className="px-3 py-2 flex items-center justify-between gap-2 hover:bg-slate-50 text-xs"
                >
                  <div className="flex items-center gap-2 font-mono">
                    <span className="font-bold text-slate-800">{wire}</span>
                    <span className="text-slate-400">→</span>
                    <span className="font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                      {target}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = { ...effectiveMappings };
                      delete next[wire];
                      updateLocal(next, effectiveSuppressed);
                    }}
                    className="p-1 text-slate-400 hover:text-rose-600"
                    title="Delete mapping"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-800">
            <Ban className="w-4 h-4 text-rose-600" />
            <span>Suppressed Diagnostic / Noise Codes</span>
          </div>
          <p className="text-[11px] text-slate-500">
            Codes listed here (e.g. analyzer temperatures, histograms, message counters) are cleanly ignored before matching.
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="e.g. TEMP, HIST_W"
              value={newSuppressedCode}
              onChange={(e) => setNewSuppressedCode(e.target.value)}
              className="flex-1 px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
            />
            <button
              type="button"
              onClick={() => {
                const c = newSuppressedCode.trim().toUpperCase();
                if (!c) return;
                updateLocal(effectiveMappings, Array.from(new Set([...effectiveSuppressed, c])));
                setNewSuppressedCode('');
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-bold"
            >
              Suppress
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {effectiveSuppressed.map((code) => (
              <span
                key={code}
                className="text-[11px] font-mono font-bold px-2 py-1 rounded bg-rose-50 text-rose-800 border border-rose-200 flex items-center gap-1"
              >
                <span>{code}</span>
                <button
                  type="button"
                  onClick={() =>
                    updateLocal(
                      effectiveMappings,
                      effectiveSuppressed.filter((c) => c !== code)
                    )
                  }
                  className="hover:text-rose-950"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
