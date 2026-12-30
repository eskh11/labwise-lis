'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Trash2,
  Link2,
  Shield,
} from 'lucide-react';
import type {
  AnalyzerDeviceDto,
  AnalyzerLogDto,
  AnalyzerRuntimeDto,
  PendingOrderDto,
} from '../analyzerTypes';
import { useFeedback } from '@/components/ui/Feedback';

interface StatusRecordsPanelProps {
  devices: AnalyzerDeviceDto[];
  runtime: Record<string, AnalyzerRuntimeDto>;
  logs: AnalyzerLogDto[];
  orders: PendingOrderDto[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, ok?: boolean) => void;
  onInspectRawLog: (logId: string) => void;
}

export default function StatusRecordsPanel({
  devices,
  runtime,
  logs,
  orders,
  onRefresh,
  onNotify,
  onInspectRawLog,
}: StatusRecordsPanelProps) {
  const { confirm } = useFeedback();
  const [filter, setFilter] = useState<'all' | 'matched' | 'unmatched' | 'error'>('all');
  const [selectedOrderMap, setSelectedOrderMap] = useState<Record<string, string>>({});
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);

  const stats = useMemo(() => {
    const activeListeners = Object.values(runtime).filter(
      (r) => r.state === 'listening' || r.state === 'connected' || r.state === 'watching'
    ).length;
    const matched = logs.filter((l) => l.status === 'matched').length;
    const unmatched = logs.filter((l) => l.status === 'unmatched').length;
    const errors = logs.filter((l) => l.status === 'error').length;
    return { activeListeners, matched, unmatched, errors };
  }, [runtime, logs]);

  const filteredLogs = useMemo(() => {
    if (filter === 'all') return logs;
    return logs.filter((l) => l.status === filter);
  }, [logs, filter]);

  const handleAssignOrder = async (logId: string) => {
    const orderId = selectedOrderMap[logId];
    if (!orderId) {
      onNotify('Select a patient order first.', false);
      return;
    }
    setAssigningId(logId);
    try {
      const res = await fetch(`/api/analyzers/logs/${logId}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to assign log');
      await onRefresh();
      onNotify(`Assigned & saved ${data.savedCount || 0} result(s)`, true);
    } catch (err: any) {
      onNotify(err?.message || 'Assignment failed', false);
    } finally {
      setAssigningId(null);
    }
  };

  const handleClearLogs = async () => {
    if (!(await confirm({ title: 'Clear Logs', message: 'Clear all analyzer logs? (Patient saved results remain untouched.)', confirmLabel: 'Clear', danger: true }))) return;
    setClearing(true);
    try {
      const res = await fetch('/api/analyzers/logs', { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to clear logs');
      await onRefresh();
      onNotify('Analyzer logs cleared.', true);
    } catch (err: any) {
      onNotify(err?.message || 'Failed to clear', false);
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase">Active Listeners</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-sky-700">{stats.activeListeners}</span>
            <span className="text-xs text-slate-500">/ {devices.length} devices</span>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase">Auto-Matched Runs</div>
          <div className="mt-1 text-2xl font-bold text-emerald-700">{stats.matched}</div>
        </div>
        <div
          className={`rounded-xl border p-3.5 shadow-minimal ${
            stats.unmatched > 0 ? 'bg-blue-50/50 border-blue-300' : 'bg-white border-slate-200'
          }`}
        >
          <div className="text-[11px] font-semibold text-slate-600 uppercase">
            Unmatched / Held Inbox
          </div>
          <div
            className={`mt-1 text-2xl font-bold ${
              stats.unmatched > 0 ? 'text-blue-700' : 'text-slate-900'
            }`}
          >
            {stats.unmatched}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase">Parser Errors</div>
          <div
            className={`mt-1 text-2xl font-bold ${
              stats.errors > 0 ? 'text-rose-600' : 'text-slate-900'
            }`}
          >
            {stats.errors}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `All (${logs.length})` },
            { id: 'matched', label: `Matched (${stats.matched})` },
            { id: 'unmatched', label: `Unmatched / Held (${stats.unmatched})` },
            { id: 'error', label: `Errors (${stats.errors})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as typeof filter)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                filter === tab.id
                  ? 'bg-sky-700 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={handleClearLogs}
          disabled={clearing || logs.length === 0}
          className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 flex items-center gap-1 disabled:opacity-50"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>{clearing ? 'Clearing...' : 'Clear Logs'}</span>
        </button>
      </div>

      {/* Log Feed */}
      <div className="space-y-2.5">
        {filteredLogs.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
            No packets recorded for this filter yet.
          </div>
        ) : (
          filteredLogs.map((log) => {
            let parsedSummary: {
              sampleId?: string;
              holdReason?: string;
              mappedCodes?: string[];
              unmappedCodes?: string[];
            } = {};
            try {
              parsedSummary = JSON.parse(log.parsedData || '{}');
            } catch {}

            const isHold =
              Boolean(parsedSummary.holdReason) ||
              Boolean(log.errorMessage?.includes('Strict Barcode')) ||
              Boolean(log.errorMessage?.includes('QC'));

            return (
              <div
                key={log.id}
                className={`bg-white rounded-xl border p-3.5 shadow-minimal space-y-2 ${
                  log.status === 'matched'
                    ? 'border-slate-200'
                    : log.status === 'unmatched'
                    ? 'border-slate-300 bg-slate-50/40'
                    : 'border-rose-300 bg-rose-50/20'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full flex items-center gap-1 border ${
                        log.status === 'matched'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : log.status === 'unmatched'
                          ? 'bg-slate-100 text-slate-800 border-slate-300'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {log.status === 'matched' ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        <AlertCircle className="w-3 h-3" />
                      )}
                      {log.status}
                    </span>
                    {isHold && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1">
                        <Shield className="w-3 h-3" /> Held Safety Guard
                      </span>
                    )}
                    <span className="text-xs font-bold text-slate-800">{log.analyzerName}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 uppercase">
                      {log.protocol}
                    </span>
                    <span className="text-xs font-mono font-bold text-sky-800 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                      ID: {log.sampleBarcode || 'EMPTY'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span>{new Date(log.createdAt).toLocaleString()}</span>
                    <button
                      type="button"
                      onClick={() => onInspectRawLog(log.id)}
                      className="font-semibold text-sky-700 hover:underline"
                    >
                      View Raw
                    </button>
                  </div>
                </div>

                {log.errorMessage && (
                  <div className="text-xs text-rose-700 font-medium">{log.errorMessage}</div>
                )}

                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="font-semibold text-slate-600">
                    Saved Tests: <strong className="text-emerald-700">{log.savedCount}</strong>
                  </span>
                  {parsedSummary.unmappedCodes && parsedSummary.unmappedCodes.length > 0 && (
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-300 font-mono">
                      Unmapped: {parsedSummary.unmappedCodes.join(', ')}
                    </span>
                  )}
                </div>

                {log.status === 'unmatched' && (
                  <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center gap-2">
                    <select
                      value={selectedOrderMap[log.id] || ''}
                      onChange={(e) =>
                        setSelectedOrderMap((prev) => ({ ...prev, [log.id]: e.target.value }))
                      }
                      className="flex-1 min-w-[220px] px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                    >
                      <option value="">Select Patient Order to Assign &amp; Save...</option>
                      {orders.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.orderNumber} — {o.patient.nameAr || o.patient.name} ({o.patient.patientCode})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleAssignOrder(log.id)}
                      disabled={assigningId === log.id || !selectedOrderMap[log.id]}
                      className="ds-btn-primary px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>{assigningId === log.id ? 'Assigning...' : 'Assign & Save'}</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
