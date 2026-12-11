'use client';

import React, { useMemo, useState } from 'react';
import { Copy, Check, FileCode2 } from 'lucide-react';
import type { AnalyzerLogDto } from '../analyzerTypes';

interface RawPacketsPanelProps {
  logs: AnalyzerLogDto[];
  focusedLogId: string | null;
  onSelectLog: (id: string) => void;
}

function formatControlBytes(raw: string): string {
  return (raw || '').replace(/[\x00-\x1f\x7f]/g, (ch) => {
    const code = ch.charCodeAt(0);
    if (code === 0x0b) return '<VT>';
    if (code === 0x1c) return '<FS>';
    if (code === 0x02) return '<STX>';
    if (code === 0x03) return '<ETX>';
    if (code === 0x04) return '<EOT>';
    if (code === 0x05) return '<ENQ>';
    if (code === 0x06) return '<ACK>';
    if (code === 0x15) return '<NAK>';
    if (code === 0x17) return '<ETB>';
    if (code === 0x0d) return '<CR>\n';
    if (code === 0x0a) return '<LF>';
    return `<0x${code.toString(16).padStart(2, '0')}>`;
  });
}

export default function RawPacketsPanel({
  logs,
  focusedLogId,
  onSelectLog,
}: RawPacketsPanelProps) {
  const [deviceFilter, setDeviceFilter] = useState('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const analyzerNames = useMemo(
    () => Array.from(new Set(logs.map((l) => l.analyzerName))),
    [logs]
  );

  const filtered = useMemo(() => {
    if (deviceFilter === 'all') return logs;
    return logs.filter((l) => l.analyzerName === deviceFilter);
  }, [logs, deviceFilter]);

  const activeLog = useMemo(
    () => filtered.find((l) => l.id === focusedLogId) || filtered[0] || null,
    [filtered, focusedLogId]
  );

  let parsedPreview: {
    sampleId?: string;
    observations?: Array<{ code: string; value: string; unit?: string }>;
  } = {};
  if (activeLog) {
    try {
      parsedPreview = JSON.parse(activeLog.parsedData || '{}');
    } catch {}
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-sm p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <FileCode2 className="w-4 h-4 text-sky-700" />
            <span>Packet Log ({filtered.length})</span>
          </div>
          <select
            value={deviceFilter}
            onChange={(e) => setDeviceFilter(e.target.value)}
            className="text-[11px] px-2 py-1 rounded border border-slate-300 bg-slate-50"
          >
            <option value="all">All Devices</option>
            {analyzerNames.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5 max-h-[500px] overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-500">No raw packets captured yet.</div>
          ) : (
            filtered.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => onSelectLog(l.id)}
                className={`w-full text-left p-2.5 rounded-lg border transition-colors ${
                  activeLog?.id === l.id
                    ? 'bg-sky-50 border-sky-400'
                    : 'bg-slate-50/50 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-slate-800 truncate">{l.analyzerName}</span>
                  <span className="text-[10px] font-mono px-1.5 rounded bg-white border border-slate-200">
                    {l.status}
                  </span>
                </div>
                <div className="text-[11px] font-mono text-slate-600 mt-0.5 truncate">
                  {l.sampleBarcode || 'No ID'} · {l.protocol.toUpperCase()}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  {new Date(l.createdAt).toLocaleTimeString()}
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      <div className="lg:col-span-8">
        {activeLog ? (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
              <div>
                <h4 className="text-sm font-bold text-slate-800">
                  {activeLog.analyzerName} · {activeLog.protocol.toUpperCase()} Frame
                </h4>
                <div className="text-xs text-slate-500">
                  Sample ID: <span className="font-mono font-bold">{activeLog.sampleBarcode || 'EMPTY'}</span> · Bytes:{' '}
                  {activeLog.rawData.length}
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(activeLog.rawData).catch(() => {});
                  setCopiedId(activeLog.id);
                  setTimeout(() => setCopiedId(null), 1600);
                }}
                className="text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 flex items-center gap-1.5"
              >
                {copiedId === activeLog.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Copied Raw</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Raw Frame</span>
                  </>
                )}
              </button>
            </div>

            <pre className="text-xs font-mono bg-slate-900 text-sky-200 p-3.5 rounded-xl overflow-x-auto max-h-72 whitespace-pre-wrap break-all">
              {formatControlBytes(activeLog.rawData)}
            </pre>

            {parsedPreview.observations && parsedPreview.observations.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-slate-700">
                  Extracted Observations ({parsedPreview.observations.length})
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto">
                  {parsedPreview.observations.map((obs, idx) => (
                    <div
                      key={`${obs.code}-${idx}`}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                    >
                      <div className="font-mono font-bold text-slate-700">{obs.code}</div>
                      <div className="font-bold text-sky-800">
                        {obs.value} <span className="text-[10px] text-slate-500">{obs.unit || ''}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-xs text-slate-500">
            Select a packet on the left to inspect its frame structure and extracted observations.
          </div>
        )}
      </div>
    </div>
  );
}
