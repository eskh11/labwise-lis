'use client';

import React, { useState } from 'react';
import {
  Search,
  Activity,
  Send,
  Usb,
  Plus,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import {
  UNIVERSAL_ANALYZER_CATALOG,
  findCatalogProfileById,
} from '@/lib/analyzerCatalog';
import type {
  AnalyzerDeviceDto,
  DiscoveredEndpointDto,
} from '../analyzerTypes';

interface DiagnosticsPanelProps {
  devices: AnalyzerDeviceDto[];
  comPorts: string[];
  primaryLanIp?: string | null;
  primarySubnetPrefix: string | null;
  autoScanToken: number;
  selectedDeviceId: string | null;
  onRefresh: () => Promise<void>;
  onSelectDevice: (id: string) => void;
  onGoToAdd: () => void;
  onNotify: (msg: string, ok?: boolean) => void;
}

export default function DiagnosticsPanel({
  devices,
  comPorts,
  primaryLanIp,
  primarySubnetPrefix,
  autoScanToken,
  selectedDeviceId,
  onRefresh,
  onSelectDevice,
  onGoToAdd,
  onNotify,
}: DiagnosticsPanelProps) {
  const [targetIp, setTargetIp] = useState('');
  const [scanMode, setScanMode] = useState<'fast' | 'full'>('fast');
  const [scanning, setScanning] = useState(false);
  const [scanReport, setScanReport] = useState<{
    scannedSubnets: string[];
    scannedHosts: number;
    durationMs: number;
    matches: DiscoveredEndpointDto[];
  } | null>(null);

  const [probeHost, setProbeHost] = useState('127.0.0.1');
  const [probePort, setProbePort] = useState(5000);
  const [sendEnq, setSendEnq] = useState(false);
  const [probing, setProbing] = useState(false);
  const [probeResult, setProbeResult] = useState<{
    open: boolean;
    latencyMs: number;
    bannerText?: string;
    error?: string;
    suggestedProfiles: DiscoveredEndpointDto['suggestedProfiles'];
  } | null>(null);

  const [simDeviceId, setSimDeviceId] = useState(selectedDeviceId || devices[0]?.id || '');
  const [simFormat, setSimFormat] = useState('hl7');
  const [simSampleId, setSimSampleId] = useState('2612090001');
  const [simViaTcp, setSimViaTcp] = useState(true);
  const [simRawPayload, setSimRawPayload] = useState('');
  const [simRunning, setSimRunning] = useState(false);
  const [simOutput, setSimOutput] = useState<string | null>(null);
  const [chosenProfileMap, setChosenProfileMap] = useState<Record<string, string>>({});
  const [autoWizardSummary, setAutoWizardSummary] = useState<{
    name: string;
    mode: 'tcp_client' | 'tcp_server';
    ip: string;
    port: number;
    firewallOk: boolean;
    requiresAdmin?: boolean;
  } | null>(null);

  const runLanScan = async (overrideTarget?: string) => {
    setScanning(true);
    try {
      const res = await fetch('/api/analyzers/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'scan',
          targetIp: (overrideTarget ?? targetIp).trim() || undefined,
          mode: scanMode,
          scanSubnet: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Discovery scan failed');
      setScanReport({
        scannedSubnets: data.scannedSubnets || [],
        scannedHosts: data.scannedHosts || 0,
        durationMs: data.durationMs || 0,
        matches: data.matches || [],
      });
      onNotify(
        `Scanned ${data.scannedHosts || 0} host(s) in ${data.durationMs || 0}ms · Found ${
          (data.matches || []).length
        } open port(s)`,
        true
      );
    } catch (err: any) {
      onNotify(err?.message || 'Scan failed', false);
    } finally {
      setScanning(false);
    }
  };

  // Trigger automatic scan when user clicks "Start" on Intelligent Integration banner
  React.useEffect(() => {
    if (autoScanToken > 0) {
      void runLanScan();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoScanToken]);

  const runSingleProbe = async (e: React.FormEvent) => {
    e.preventDefault();
    setProbing(true);
    setProbeResult(null);
    try {
      const res = await fetch('/api/analyzers/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'probe',
          host: probeHost.trim(),
          port: probePort,
          sendEnq,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Probe failed');
      setProbeResult(data.probe);
    } catch (err: any) {
      onNotify(err?.message || 'Probe failed', false);
    } finally {
      setProbing(false);
    }
  };

  const pairDiscoveredEndpoint = async (
    ip: string,
    port: number,
    transportMode: 'tcp_client' | 'tcp_server',
    profileId?: string
  ) => {
    const profile = findCatalogProfileById(profileId);
    const label = profile ? profile.displayName : `LAN Analyzer (${ip})`;
    const code = `${(profile?.id || 'DISCOVERED').toUpperCase().replace(/[^A-Z0-9]+/g, '_')}_${String(
      Date.now()
    ).slice(-4)}`;
    try {
      const res = await fetch('/api/analyzers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profileId: profile?.id || null,
          code,
          name: transportMode === 'tcp_client' ? `${label} @ ${ip}` : `${label} (Server :${port})`,
          maker: profile?.vendor || 'Discovered Instrument',
          department: profile?.department || 'hematology',
          transport: transportMode,
          protocol: profile?.protocol || 'auto',
          host: transportMode === 'tcp_client' ? ip : '0.0.0.0',
          port,
          sampleIdField: profile?.sampleIdField || 'AUTO',
          strictBarcodeOnly: Boolean(profile?.strictBarcodeOnly),
          frameIdleMs: profile?.frameIdleMs || 650,
          codeMappings: profile?.codeMappings || {},
          suppressedCodes: profile?.suppressedCodes || [],
          isEnabled: true,
          autoSave: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to pair device');

      const fwRes = await fetch('/api/analyzers/prepare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'apply_firewall', extraPorts: [port] }),
      }).catch(() => null);
      const fwData = fwRes ? await fwRes.json().catch(() => ({})) : {};

      await onRefresh();
      if (data.device?.id) onSelectDevice(data.device.id);

      setAutoWizardSummary({
        name: label,
        mode: transportMode,
        ip: transportMode === 'tcp_client' ? ip : primaryLanIp || 'THIS_PC_IP',
        port,
        firewallOk: Boolean(fwData?.success),
        requiresAdmin: Boolean(fwData?.requiresAdmin),
      });
      onNotify(`Auto-integrated ${label} (${transportMode === 'tcp_client' ? `${ip}:${port}` : `Port ${port}`})!`, true);
    } catch (err: any) {
      onNotify(err?.message || 'Pair failed', false);
    }
  };

  const runSimulator = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetDevId = simDeviceId || selectedDeviceId || devices[0]?.id;
    if (!targetDevId) return;
    setSimRunning(true);
    setSimOutput(null);
    try {
      const res = await fetch('/api/analyzers/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceId: targetDevId,
          format: simFormat,
          sampleId: simSampleId,
          rawPayload: simRawPayload.trim() || undefined,
          viaTcpLoopback: simViaTcp,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Simulation failed');
      setSimOutput(JSON.stringify(data, null, 2));
      await onRefresh();
      onNotify(
        simViaTcp
          ? `Loopback TCP transmitted cleanly on port ${data.tcpPort}`
          : `Test parsed: ${data.result?.status || 'done'}`,
        true
      );
    } catch (err: any) {
      onNotify(err?.message || 'Simulation error', false);
    } finally {
      setSimRunning(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. Intelligent LAN Auto-Discovery */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-800 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>Intelligent LAN Auto-Discovery (اكتشاف الأجهزة تلقائياً على الشبكة)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Scans {primarySubnetPrefix ? `${primarySubnetPrefix}.0/24` : 'local subnet'} for open analyzer LIS TCP ports and suggests matching instruments.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              placeholder="Optional target IP (blank = whole /24)"
              value={targetIp}
              onChange={(e) => setTargetIp(e.target.value)}
              className="px-3 py-1.5 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg w-56"
            />
            <select
              value={scanMode}
              onChange={(e) => setScanMode(e.target.value as 'fast' | 'full')}
              className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg font-semibold"
            >
              <option value="fast">Fast Scan (~2s)</option>
              <option value="full">Deep 32-Port Scan</option>
            </select>
            <button
              type="button"
              onClick={() => runLanScan()}
              disabled={scanning}
              className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-60"
            >
              <Search className="w-3.5 h-3.5" />
              <span>{scanning ? 'Scanning LAN...' : 'Scan Network Now'}</span>
            </button>
          </div>
        </div>

        {scanReport && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
            <div className="text-xs font-semibold text-slate-600 flex flex-wrap gap-3">
              <span>Subnets: {scanReport.scannedSubnets.join(', ') || 'Local'}</span>
              <span>Hosts probed: {scanReport.scannedHosts}</span>
              <span>Time: {scanReport.durationMs}ms</span>
              <span className="font-bold text-indigo-700">
                Open LIS endpoints found: {scanReport.matches.length}
              </span>
            </div>

            {scanReport.matches.length === 0 ? (
              <div className="text-xs text-slate-500 bg-white rounded-lg p-3 border border-slate-200">
                No open analyzer TCP server ports found right now. Note: Most analyzers (like Sysmex XN-530 or Celltac G) act as TCP Clients that connect TO LabWise TCP Server ports instead — check Step 2 (Add Analyzer) to pick your model!
              </div>
            ) : (
              <div className="space-y-2.5">
                {scanReport.matches.map((m) => {
                  const key = `${m.ip}:${m.port}`;
                  const selectedProfileId =
                    chosenProfileMap[key] ?? (m.suggestedProfiles[0]?.id || '');
                  return (
                    <div
                      key={key}
                      className="bg-white rounded-xl border border-emerald-200 p-3.5 space-y-2.5"
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              {m.ip}:{m.port}
                            </span>
                            <span className="text-[11px] text-slate-500">{m.latencyMs}ms</span>
                          </div>
                          <div className="text-xs text-slate-600 mt-1">
                            Suggested:{' '}
                            {m.suggestedProfiles.length > 0
                              ? m.suggestedProfiles.map((p) => p.displayName).join(' · ')
                              : 'Choose exact instrument model on the right'}
                          </div>
                        </div>

                        <select
                          value={selectedProfileId}
                          onChange={(e) =>
                            setChosenProfileMap((prev) => ({ ...prev, [key]: e.target.value }))
                          }
                          className="px-2.5 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-lg max-w-xs"
                        >
                          <option value="">Generic HL7 / ASTM Instrument</option>
                          {UNIVERSAL_ANALYZER_CATALOG.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.vendor} — {p.displayName} (:{p.defaultTcpPort})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() =>
                            pairDiscoveredEndpoint(m.ip, m.port, 'tcp_client', selectedProfileId)
                          }
                          className="text-xs font-bold px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Auto-Finish as TCP Client (PC Connects to {m.ip}:{m.port})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            pairDiscoveredEndpoint(m.ip, m.port, 'tcp_server', selectedProfileId)
                          }
                          className="text-xs font-bold px-3.5 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white flex items-center gap-1.5"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Auto-Finish as TCP Server (Analyzer Connects to PC :{m.port})</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {autoWizardSummary && (
              <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-xs space-y-1.5">
                <div className="font-extrabold text-emerald-900 text-sm flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>تم التجهيز والتفعيل: {autoWizardSummary.name}</span>
                </div>
                {autoWizardSummary.mode === 'tcp_client' ? (
                  <p className="text-emerald-900">
                    يقوم LabWise الآن بالاتصال التلقائي بـ <code className="font-mono font-bold bg-white px-1.5 py-0.5 rounded">{autoWizardSummary.ip}:{autoWizardSummary.port}</code> — أرسل عينة تجريبية من الجهاز وتابع تبويب <strong>4. Status &amp; Records</strong>.
                  </p>
                ) : (
                  <p className="text-emerald-900">
                    تم فتح الاستماع على هذا الكمبيوتر! <strong>على شاشة جهاز المعمل فقط</strong> اكتب: Host IP = <code className="font-mono font-bold bg-white px-1.5 py-0.5 rounded">{autoWizardSummary.ip}</code> و Port = <code className="font-mono font-bold bg-white px-1.5 py-0.5 rounded">{autoWizardSummary.port}</code> واضغط Save.
                  </p>
                )}
                {autoWizardSummary.requiresAdmin && (
                  <div className="text-[11px] font-mono text-amber-900 bg-amber-50 border border-amber-200 rounded px-2.5 py-1">
                    تنبيه: لفتح البورت في جدار حماية ويندوز، شغّل Allow-Firewall.bat كمسؤول (Run as administrator).
                  </div>
                )}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={onGoToAdd}
                    className="text-xs font-bold underline text-emerald-800"
                  >
                    عرض إعدادات الجهاز وخطواته التفصيلية في 2. Add Analyzer →
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. Single Host:Port Probe + Windows COM Ports */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <form
          onSubmit={runSingleProbe}
          className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3"
        >
          <div className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
            <Activity className="w-4 h-4 text-sky-700" />
            <span>Single Endpoint TCP Connect &amp; ASTM Probe</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              placeholder="Analyzer / Listener IP"
              value={probeHost}
              onChange={(e) => setProbeHost(e.target.value)}
              className="sm:col-span-5 px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
            />
            <input
              type="number"
              placeholder="Port"
              value={probePort}
              onChange={(e) => setProbePort(parseInt(e.target.value || '5000', 10))}
              className="sm:col-span-3 px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
            />
            <button
              type="submit"
              disabled={probing}
              className="sm:col-span-4 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold disabled:opacity-60"
            >
              {probing ? 'Testing...' : 'Test TCP Connect'}
            </button>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={sendEnq}
              onChange={(e) => setSendEnq(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>Send ASTM &lt;ENQ&gt; byte (`0x05`) to test instrument handshake</span>
          </label>

          {probeResult && (
            <div
              className={`rounded-lg border p-3 text-xs ${
                probeResult.open
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              <div className="font-bold flex items-center gap-1.5">
                {probeResult.open ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600" />
                )}
                <span>
                  {probeResult.open
                    ? `Port OPEN (${probeResult.latencyMs}ms)`
                    : `Connection failed: ${probeResult.error}`}
                </span>
              </div>
              {probeResult.bannerText && (
                <div className="mt-1 font-mono text-[11px] bg-white px-2 py-1 rounded border border-emerald-200">
                  Response: {probeResult.bannerText}
                </div>
              )}
            </div>
          )}
        </form>

        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-2.5">
          <div className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
            <Usb className="w-4 h-4 text-sky-700" />
            <span>Detected Serial / RS-232 COM Ports</span>
          </div>
          {comPorts.length === 0 ? (
            <div className="text-xs text-slate-500 bg-slate-50 rounded-lg p-3 border border-slate-200">
              No active Windows COM ports reported right now. Plug in USB-to-RS232 adapter and click Refresh on Step 1.
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {comPorts.map((c) => (
                <span
                  key={c}
                  className="text-xs font-mono font-bold px-3 py-1.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-900"
                >
                  {c}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 3. Loopback & Raw Packet Simulator */}
      <form
        onSubmit={runSimulator}
        className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
              <Send className="w-4 h-4 text-sky-700" />
              <span>Loopback &amp; Raw Packet Simulator (تجربة إرسال حزمة فحص)</span>
            </h4>
            <p className="text-xs text-slate-500">
              Sends a sample or pasted raw packet through real TCP loopback or direct parser engine.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={simViaTcp}
              onChange={(e) => setSimViaTcp(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>Real TCP Socket Loopback</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Target Device</label>
            <select
              value={simDeviceId || selectedDeviceId || devices[0]?.id || ''}
              onChange={(e) => setSimDeviceId(e.target.value)}
              className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
            >
              {devices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} (:{d.port})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Protocol Format</label>
            <select
              value={simFormat}
              onChange={(e) => setSimFormat(e.target.value)}
              className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
            >
              <option value="hl7">HL7 MLLP Sample</option>
              <option value="astm">ASTM E1394 Sample</option>
              <option value="erma_pce210">ERMA PCE-210N Frame</option>
              <option value="auto">Auto (Use Pasted Raw)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Sample Barcode / Seq #
            </label>
            <input
              type="text"
              value={simSampleId}
              onChange={(e) => setSimSampleId(e.target.value)}
              className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={simRunning}
              className="w-full px-4 py-2 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold disabled:opacity-60"
            >
              {simRunning ? 'Sending...' : 'Send Test Packet'}
            </button>
          </div>
        </div>

        <textarea
          rows={3}
          placeholder="Optional: paste raw HL7 / ASTM / Boule XML / VIDAS XML / Printer slip text to test..."
          value={simRawPayload}
          onChange={(e) => setSimRawPayload(e.target.value)}
          className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg"
        />

        {simOutput && (
          <pre className="text-[11px] font-mono bg-slate-900 text-emerald-300 p-3 rounded-lg overflow-x-auto max-h-56">
            {simOutput}
          </pre>
        )}
      </form>
    </div>
  );
}
