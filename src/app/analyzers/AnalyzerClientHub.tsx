'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export interface AnalyzerDeviceDTO {
  id: string;
  code: string;
  name: string;
  maker: string;
  department: string;
  transport: string;
  protocol: string;
  host: string;
  port: number;
  serialPort: string;
  baudRate: number;
  dataBits: number;
  parity: string;
  stopBits: number;
  watchDir: string | null;
  isEnabled: boolean;
  autoSave: boolean;
  codeMappingsJson: string;
  lastStatus: string | null;
  lastSeenAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AnalyzerRuntimeDTO {
  deviceId: string;
  transport: string;
  state: 'stopped' | 'listening' | 'connecting' | 'connected' | 'watching' | 'error';
  detail: string;
  activeClients: number;
  lastError?: string;
}

export interface AnalyzerLogDTO {
  id: string;
  deviceId: string | null;
  analyzerName: string;
  protocol: string | null;
  sampleBarcode: string | null;
  matchedOrderId: string | null;
  savedCount: number;
  status: string;
  rawData: string;
  parsedData: string | null;
  errorMessage: string | null;
  createdAt: string;
}

export interface AnalyzerOrderOption {
  id: string;
  orderNumber: string;
  status: string;
  patient: {
    id: string;
    name: string;
    nameAr: string | null;
    patientCode: string;
  };
}

interface AnalyzerClientHubProps {
  initialDevices: AnalyzerDeviceDTO[];
  initialRuntime: Record<string, AnalyzerRuntimeDTO>;
  initialLogs: AnalyzerLogDTO[];
  initialComPorts: string[];
  initialOrders: AnalyzerOrderOption[];
}

interface ConfigDraft {
  id: string;
  name: string;
  maker: string;
  department: string;
  transport: 'tcp_server' | 'tcp_client' | 'serial' | 'folder';
  protocol: 'auto' | 'hl7' | 'astm' | 'erma_pce210' | 'sysmex_standard' | 'text';
  host: string;
  port: string;
  serialPort: string;
  baudRate: string;
  dataBits: string;
  parity: 'none' | 'even' | 'odd';
  stopBits: string;
  watchDir: string;
  isEnabled: boolean;
  autoSave: boolean;
}

interface TestValuesState {
  WBC: string;
  RBC: string;
  HGB: string;
  HCT: string;
  PLT: string;
  'LY%': string;
  'MO%': string;
  'GR%': string;
}

const DEFAULT_TEST_VALUES: TestValuesState = {
  WBC: '7.4',
  RBC: '4.82',
  HGB: '13.8',
  HCT: '41.5',
  PLT: '245',
  'LY%': '31.5',
  'MO%': '7.2',
  'GR%': '61.3',
};

function parseMappingsSafe(jsonStr: string): Record<string, string> {
  try {
    const parsed = JSON.parse(jsonStr || '{}');
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed;
    }
    return {};
  } catch {
    return {};
  }
}

function parseLogParamsSafe(jsonStr: string | null): {
  matchedOrderNumber?: string;
  patientName?: string;
  items: Array<{ code: string; value: string; unit?: string }>;
} {
  if (!jsonStr) return { items: [] };
  try {
    const parsed = JSON.parse(jsonStr);
    const list = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.observations)
      ? parsed.observations
      : [];
    return {
      matchedOrderNumber: parsed?.matchedOrderNumber,
      patientName: parsed?.patientName,
      items: list.slice(0, 14).map((item: any) => ({
        code: String(item.targetCode || item.rawCode || item.code || ''),
        value: String(item.value ?? ''),
        unit: item.unit ? String(item.unit) : undefined,
      })),
    };
  } catch {
    return { items: [] };
  }
}

function makeDraftFromDevice(dev: AnalyzerDeviceDTO): ConfigDraft {
  return {
    id: dev.id,
    name: dev.name,
    maker: dev.maker,
    department: dev.department,
    transport: (dev.transport as ConfigDraft['transport']) || 'tcp_server',
    protocol: (dev.protocol as ConfigDraft['protocol']) || 'auto',
    host: dev.host || '0.0.0.0',
    port: String(dev.port || 5800),
    serialPort: dev.serialPort || 'COM1',
    baudRate: String(dev.baudRate || 115200),
    dataBits: String(dev.dataBits || 8),
    parity: (dev.parity as ConfigDraft['parity']) || 'none',
    stopBits: String(dev.stopBits || 1),
    watchDir: dev.watchDir || '',
    isEnabled: dev.isEnabled,
    autoSave: dev.autoSave,
  };
}

function getStateAppearance(rt?: AnalyzerRuntimeDTO, isEnabled?: boolean) {
  if (!rt || rt.state === 'stopped' || !isEnabled) {
    return {
      dot: 'bg-slate-400',
      badge: 'bg-slate-100 text-slate-700 border-slate-200',
      label: 'Standby',
    };
  }
  switch (rt.state) {
    case 'listening':
      return {
        dot: 'bg-emerald-500 animate-pulse',
        badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        label: 'Listening',
      };
    case 'connected':
      return {
        dot: 'bg-emerald-500',
        badge: 'bg-emerald-100 text-emerald-900 border-emerald-300',
        label: 'Connected',
      };
    case 'watching':
      return {
        dot: 'bg-sky-500 animate-pulse',
        badge: 'bg-sky-50 text-sky-800 border-sky-200',
        label: 'Watching',
      };
    case 'connecting':
      return {
        dot: 'bg-amber-500 animate-pulse',
        badge: 'bg-amber-50 text-amber-800 border-amber-200',
        label: 'Connecting',
      };
    case 'error':
      return {
        dot: 'bg-rose-500',
        badge: 'bg-rose-50 text-rose-800 border-rose-200',
        label: 'Error',
      };
    default:
      return {
        dot: 'bg-slate-400',
        badge: 'bg-slate-100 text-slate-700 border-slate-200',
        label: 'Standby',
      };
  }
}

export default function AnalyzerClientHub({
  initialDevices,
  initialRuntime,
  initialLogs,
  initialComPorts,
  initialOrders,
}: AnalyzerClientHubProps) {
  const router = useRouter();

  const [devices, setDevices] = useState<AnalyzerDeviceDTO[]>(initialDevices);
  const [runtime, setRuntime] = useState<Record<string, AnalyzerRuntimeDTO>>(initialRuntime);
  const [logs, setLogs] = useState<AnalyzerLogDTO[]>(initialLogs);
  const [comPorts, setComPorts] = useState<string[]>(initialComPorts);
  const [orders, setOrders] = useState<AnalyzerOrderOption[]>(initialOrders);

  const defaultSelectedId = useMemo(() => {
    const erma = initialDevices.find((d) => d.code === 'ERMA_PCE_210N');
    return erma?.id || initialDevices[0]?.id || '';
  }, [initialDevices]);

  const [selectedId, setSelectedId] = useState<string>(defaultSelectedId);
  const selectedDevice = useMemo(
    () => devices.find((d) => d.id === selectedId) || devices[0] || null,
    [devices, selectedId]
  );

  const [draft, setDraft] = useState<ConfigDraft | null>(
    selectedDevice ? makeDraftFromDevice(selectedDevice) : null
  );
  const [mappings, setMappings] = useState<Record<string, string>>(
    selectedDevice ? parseMappingsSafe(selectedDevice.codeMappingsJson) : {}
  );
  const [newMapKey, setNewMapKey] = useState('');
  const [newMapTarget, setNewMapTarget] = useState('');
  const [showMappings, setShowMappings] = useState(false);

  // Feedback & busy states
  const [savingConfig, setSavingConfig] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [configNotice, setConfigNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Add new analyzer modal/drawer
  const [showAddForm, setShowAddForm] = useState(false);
  const [newDev, setNewDev] = useState({
    code: '',
    name: '',
    maker: '',
    department: 'hematology',
    transport: 'tcp_server',
    protocol: 'auto',
    port: '5900',
    serialPort: 'COM3',
    baudRate: '9600',
  });
  const [addingDev, setAddingDev] = useState(false);

  // Loopback / Raw Packet Tester state
  const [testerMode, setTesterMode] = useState<'loopback' | 'raw'>('loopback');
  const [testFormat, setTestFormat] = useState<'hl7' | 'astm' | 'erma_pce210'>('hl7');
  const [selectedOrderTarget, setSelectedOrderTarget] = useState<string>(
    initialOrders[0]?.orderNumber || '__CUSTOM__'
  );
  const [customSampleId, setCustomSampleId] = useState<string>('SN-122');
  const [testValues, setTestValues] = useState<TestValuesState>(DEFAULT_TEST_VALUES);
  const [rawInputText, setRawInputText] = useState<string>(
    'SAMPLE: SN-122\nWBC: 7.4\nRBC: 4.82\nHGB: 13.8\nHCT: 41.5\nPLT: 245\nLY%: 31.5\nMO%: 7.2\nGR%: 61.3'
  );
  const [testingPacket, setTestingPacket] = useState(false);
  const [testResponse, setTestResponse] = useState<{
    ok: boolean;
    summary: string;
    ackReceived?: string;
    packetPreview?: string;
    matchedOrderId?: string | null;
    logStatus?: string;
  } | null>(null);

  // Log filtering & polling & assignment
  const [logFilter, setLogFilter] = useState<'all' | 'matched' | 'unmatched' | 'error'>('all');
  const [autoPoll, setAutoPoll] = useState(true);
  const [assignSelections, setAssignSelections] = useState<Record<string, string>>({});
  const [assigningLogId, setAssigningLogId] = useState<string | null>(null);
  const [clearingLogs, setClearingLogs] = useState(false);

  // Sync draft when switching selected device
  const selectDevice = useCallback((dev: AnalyzerDeviceDTO) => {
    setSelectedId(dev.id);
    setDraft(makeDraftFromDevice(dev));
    setMappings(parseMappingsSafe(dev.codeMappingsJson));
    setConfigNotice(null);
  }, []);

  const fetchHubState = useCallback(async (quiet = false) => {
    if (!quiet) setRefreshing(true);
    try {
      const res = await fetch('/api/analyzers', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.devices)) setDevices(data.devices);
      if (data.runtime) setRuntime(data.runtime);
      if (Array.isArray(data.logs)) setLogs(data.logs);
      if (Array.isArray(data.comPorts)) setComPorts(data.comPorts);
      if (Array.isArray(data.orders)) setOrders(data.orders);
    } catch {
      // ignore transient poll error
    } finally {
      if (!quiet) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!autoPoll) return;
    const timer = setInterval(() => {
      fetchHubState(true);
    }, 4500);
    return () => clearInterval(timer);
  }, [autoPoll, fetchHubState]);

  const handleToggleDevice = async (dev: AnalyzerDeviceDTO) => {
    setTogglingId(dev.id);
    setConfigNotice(null);
    try {
      const res = await fetch('/api/analyzers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: dev.id,
          isEnabled: !dev.isEnabled,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to toggle listener');

      await fetchHubState(true);
      if (draft?.id === dev.id) {
        setDraft((prev) => (prev ? { ...prev, isEnabled: !dev.isEnabled } : prev));
      }
      router.refresh();
    } catch (err: any) {
      setConfigNotice({ type: 'error', text: err.message });
    } finally {
      setTogglingId(null);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setSavingConfig(true);
    setConfigNotice(null);
    try {
      const res = await fetch('/api/analyzers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: draft.id,
          name: draft.name,
          maker: draft.maker,
          department: draft.department,
          transport: draft.transport,
          protocol: draft.protocol,
          host: draft.host,
          port: Number(draft.port) || 5800,
          serialPort: draft.serialPort,
          baudRate: Number(draft.baudRate) || 115200,
          dataBits: Number(draft.dataBits) || 8,
          parity: draft.parity,
          stopBits: Number(draft.stopBits) || 1,
          watchDir: draft.watchDir,
          isEnabled: draft.isEnabled,
          autoSave: draft.autoSave,
          codeMappings: mappings,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save analyzer configuration');

      await fetchHubState(true);
      router.refresh();

      const rt: AnalyzerRuntimeDTO | undefined = data.runtime?.[draft.id];
      if (rt?.state === 'error') {
        setConfigNotice({
          type: 'error',
          text: `Saved settings, but listener reported an error: ${rt.lastError || rt.detail}`,
        });
      } else {
        setConfigNotice({
          type: 'success',
          text: draft.isEnabled
            ? `Saved & Live Listener Synced (${rt?.detail || 'Active'})`
            : 'Configuration saved in Standby mode.',
        });
      }
    } catch (err: any) {
      setConfigNotice({ type: 'error', text: err.message });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleAddAnalyzer = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingDev(true);
    setConfigNotice(null);
    try {
      const cleanCode = newDev.code
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_]/g, '_');
      const res = await fetch('/api/analyzers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: cleanCode,
          name: newDev.name.trim(),
          maker: newDev.maker.trim() || 'Clinical Analyzer',
          department: newDev.department,
          transport: newDev.transport,
          protocol: newDev.protocol,
          port: Number(newDev.port) || 5900,
          serialPort: newDev.serialPort.trim() || 'COM3',
          baudRate: Number(newDev.baudRate) || 9600,
          isEnabled: false,
          autoSave: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not add analyzer');

      await fetchHubState(true);
      if (data.device) {
        selectDevice(data.device);
      }
      setShowAddForm(false);
      setNewDev({
        code: '',
        name: '',
        maker: '',
        department: 'hematology',
        transport: 'tcp_server',
        protocol: 'auto',
        port: '5900',
        serialPort: 'COM3',
        baudRate: '9600',
      });
      router.refresh();
    } catch (err: any) {
      setConfigNotice({ type: 'error', text: err.message });
    } finally {
      setAddingDev(false);
    }
  };

  const handleSendTestPacket = async () => {
    if (!selectedDevice) return;
    setTestingPacket(true);
    setTestResponse(null);

    try {
      const sampleIdToSend =
        selectedOrderTarget === '__CUSTOM__'
          ? customSampleId.trim() || 'SN-122'
          : selectedOrderTarget;

      const numericValues: Record<string, number> = {};
      for (const [k, v] of Object.entries(testValues)) {
        const num = parseFloat(v);
        if (!Number.isNaN(num)) numericValues[k] = num;
      }

      const payload =
        testerMode === 'loopback'
          ? {
              deviceId: selectedDevice.id,
              format: testFormat,
              sampleId: sampleIdToSend,
              viaTcpLoopback: true,
              customValues: numericValues,
            }
          : {
              deviceId: selectedDevice.id,
              format: 'auto',
              sampleId: sampleIdToSend,
              rawPayload: rawInputText,
              viaTcpLoopback: false,
            };

      const res = await fetch('/api/analyzers/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Packet test failed');

      await fetchHubState(true);
      router.refresh();

      if (data.mode === 'tcp_loopback') {
        const logEntry: AnalyzerLogDTO | null = data.log || null;
        const statusText =
          logEntry?.status === 'matched'
            ? `TCP Loopback matched Order (${logEntry.savedCount} results saved!)`
            : logEntry?.status === 'unmatched'
            ? `TCP Loopback received (${logEntry.sampleBarcode}) — queued in Unmatched Inbox below`
            : `TCP Packet sent on port ${data.tcpPort}`;

        setTestResponse({
          ok: true,
          summary: statusText,
          ackReceived: data.ackReceived,
          packetPreview: data.packetPreview,
          matchedOrderId: logEntry?.matchedOrderId || null,
          logStatus: logEntry?.status,
        });
      } else {
        const r = data.result;
        setTestResponse({
          ok: Boolean(r?.success),
          summary: r?.message || 'Raw payload processed',
          packetPreview: data.packetPreview,
          matchedOrderId: r?.matchedOrderId || null,
          logStatus: r?.matchedOrderId ? 'matched' : 'unmatched',
        });
      }
    } catch (err: any) {
      setTestResponse({
        ok: false,
        summary: err.message || 'Transmission failed',
      });
    } finally {
      setTestingPacket(false);
    }
  };

  const handleAssignUnmatchedLog = async (logId: string) => {
    const orderId = assignSelections[logId] || orders[0]?.id;
    if (!orderId) return;

    setAssigningLogId(logId);
    try {
      const res = await fetch(`/api/analyzers/logs/${logId}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Assignment failed');

      await fetchHubState(true);
      router.refresh();
    } catch (err: any) {
      setConfigNotice({ type: 'error', text: err.message });
    } finally {
      setAssigningLogId(null);
    }
  };

  const handleClearLogs = async () => {
    setClearingLogs(true);
    try {
      const query = logFilter !== 'all' ? `?status=${logFilter}` : '';
      const res = await fetch(`/api/analyzers/logs${query}`, { method: 'DELETE' });
      if (res.ok) {
        await fetchHubState(true);
      }
    } finally {
      setClearingLogs(false);
    }
  };

  const handleAddMapping = () => {
    const k = newMapKey.trim();
    const v = newMapTarget.trim().toUpperCase();
    if (!k || !v) return;
    setMappings((prev) => ({ ...prev, [k]: v }));
    setNewMapKey('');
    setNewMapTarget('');
  };

  // Summary metrics
  const stats = useMemo(() => {
    const activeListeners = Object.values(runtime).filter(
      (r) => r.state === 'listening' || r.state === 'connected' || r.state === 'watching'
    ).length;
    const matchedCount = logs.filter((l) => l.status === 'matched').length;
    const unmatchedCount = logs.filter((l) => l.status === 'unmatched').length;
    const ermaDev = devices.find((d) => d.code === 'ERMA_PCE_210N');
    const ermaRt = ermaDev ? runtime[ermaDev.id] : undefined;
    return { activeListeners, matchedCount, unmatchedCount, ermaDev, ermaRt };
  }, [runtime, logs, devices]);

  const filteredLogs = useMemo(() => {
    if (logFilter === 'all') return logs;
    return logs.filter((l) => l.status === logFilter);
  }, [logs, logFilter]);

  return (
    <div className="space-y-6">
      {/* Top Status Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Active Bridges
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl sm:text-2xl font-bold text-slate-900">
              {stats.activeListeners}
            </span>
            <span className="text-xs text-slate-500">/ {devices.length} devices</span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            ERMA PCE-210N
          </div>
          <div className="mt-1 flex items-center gap-2 min-w-0">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                getStateAppearance(stats.ermaRt, stats.ermaDev?.isEnabled).dot
              }`}
            />
            <span className="text-sm font-bold text-slate-800 truncate">
              {stats.ermaDev
                ? stats.ermaDev.transport === 'serial'
                  ? `${stats.ermaDev.serialPort} · ${stats.ermaDev.baudRate}`
                  : `Port ${stats.ermaDev.port}`
                : 'Not Found'}
            </span>
          </div>
          <div className="text-[11px] text-slate-500 truncate mt-0.5">
            {stats.ermaRt?.detail || stats.ermaDev?.lastStatus || 'Standby'}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Auto-Matched Runs
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl sm:text-2xl font-bold text-emerald-700">
              {stats.matchedCount}
            </span>
            <span className="text-xs text-slate-500">saved to LIS</span>
          </div>
        </div>

        <div
          className={`rounded-xl border p-3.5 shadow-sm ${
            stats.unmatchedCount > 0
              ? 'bg-amber-50/70 border-amber-300'
              : 'bg-white border-slate-200/80'
          }`}
        >
          <div className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
            Unmatched Inbox
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={`text-xl sm:text-2xl font-bold ${
                stats.unmatchedCount > 0 ? 'text-amber-700' : 'text-slate-900'
              }`}
            >
              {stats.unmatchedCount}
            </span>
            <span className="text-xs text-slate-500">needs assignment</span>
          </div>
        </div>
      </div>

      {/* Configured Analyzers Header & Add Button */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-800">
              1. Configured Analyzers (اضغط على الجهاز للضبط والتجربة)
            </h3>
            <p className="text-xs text-slate-500">
              Select an analyzer to configure LAN TCP / RS-232 COM port or send test packets.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fetchHubState(false)}
              disabled={refreshing}
              className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition"
            >
              {refreshing ? 'Syncing...' : 'Refresh Status'}
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 text-white hover:bg-slate-700 transition"
            >
              {showAddForm ? 'Close' : '+ Add Analyzer'}
            </button>
          </div>
        </div>

        {/* Add Custom Analyzer Collapsible Form */}
        {showAddForm && (
          <form
            onSubmit={handleAddAnalyzer}
            className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3"
          >
            <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Register New Analyzer Device
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Device Code *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. MINDRAY_BC30S"
                  value={newDev.code}
                  onChange={(e) => setNewDev((p) => ({ ...p, code: e.target.value }))}
                  className="w-full min-h-[44px] sm:min-h-[38px] px-3 rounded-lg border border-slate-300 text-base sm:text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Display Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mindray BC-30s"
                  value={newDev.name}
                  onChange={(e) => setNewDev((p) => ({ ...p, name: e.target.value }))}
                  className="w-full min-h-[44px] sm:min-h-[38px] px-3 rounded-lg border border-slate-300 text-base sm:text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Department
                </label>
                <select
                  value={newDev.department}
                  onChange={(e) => setNewDev((p) => ({ ...p, department: e.target.value }))}
                  className="w-full min-h-[44px] sm:min-h-[38px] px-3 rounded-lg border border-slate-300 text-base sm:text-sm bg-white"
                >
                  <option value="hematology">Hematology</option>
                  <option value="biochemistry">Biochemistry</option>
                  <option value="immunoassay">Immunoassay</option>
                  <option value="coagulation">Coagulation</option>
                  <option value="urinalysis">Urinalysis</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  TCP Port / COM
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={newDev.port}
                    onChange={(e) => setNewDev((p) => ({ ...p, port: e.target.value }))}
                    className="w-24 min-h-[44px] sm:min-h-[38px] px-2.5 rounded-lg border border-slate-300 text-base sm:text-sm bg-white"
                  />
                  <button
                    type="submit"
                    disabled={addingDev}
                    className="flex-1 min-h-[44px] sm:min-h-[38px] px-3 rounded-lg bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 disabled:opacity-60"
                  >
                    {addingDev ? 'Adding...' : 'Create'}
                  </button>
                </div>
              </div>
            </div>
          </form>
        )}

        {/* Devices Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {devices.map((dev) => {
            const rt = runtime[dev.id];
            const style = getStateAppearance(rt, dev.isEnabled);
            const isSelected = selectedDevice?.id === dev.id;
            const isTarget =
              dev.code === 'ERMA_PCE_210N' || dev.code === 'NIHON_KOHDEN_CELLTAC';

            return (
              <div
                key={dev.id}
                onClick={() => selectDevice(dev)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    selectDevice(dev);
                  }
                }}
                className={`cursor-pointer rounded-xl border p-4 transition-all flex flex-col justify-between gap-3 text-left ${
                  isSelected
                    ? 'bg-blue-50/40 border-blue-500 ring-2 ring-blue-100 shadow-sm'
                    : 'bg-white border-slate-200/80 hover:border-slate-300 hover:shadow-sm'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="font-bold text-slate-800 text-sm sm:text-base truncate">
                          {dev.name}
                        </h4>
                        {isTarget && (
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200">
                            Ready Unit
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate">
                        {dev.maker} · <span className="capitalize">{dev.department}</span>
                      </p>
                    </div>

                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border flex items-center gap-1.5 shrink-0 ${style.badge}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                      {style.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 text-[11px] bg-slate-50/90 rounded-lg p-2 border border-slate-100">
                    <div className="truncate">
                      <span className="text-slate-400">Link: </span>
                      <span className="font-semibold text-slate-700 font-mono">
                        {dev.transport === 'serial'
                          ? `${dev.serialPort} (${dev.baudRate})`
                          : dev.transport === 'folder'
                          ? 'Folder Watch'
                          : `${dev.transport === 'tcp_client' ? dev.host : '0.0.0.0'}:${dev.port}`}
                      </span>
                    </div>
                    <div className="truncate">
                      <span className="text-slate-400">Proto: </span>
                      <span className="font-semibold text-slate-700 uppercase">{dev.protocol}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                  <span className="text-[11px] text-slate-500 truncate">
                    {rt?.detail || dev.lastStatus || 'Ready'}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleDevice(dev);
                    }}
                    disabled={togglingId === dev.id}
                    className={`min-h-[38px] px-3 py-1 rounded-lg text-xs font-bold shrink-0 transition ${
                      dev.isEnabled
                        ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                        : 'bg-emerald-600 text-white hover:bg-emerald-700'
                    } disabled:opacity-50`}
                  >
                    {togglingId === dev.id ? '...' : dev.isEnabled ? 'Stop' : 'Start Listener'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Split Workspace: Configuration (Left) + Loopback Tester (Right) */}
      {selectedDevice && draft && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT: Configuration & Hardware Guide */}
          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 sm:p-5 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-bold text-slate-800">
                    2. Connection & Mapping: {selectedDevice.name}
                  </h3>
                  <span className="text-[11px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                    {selectedDevice.code}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure TCP LAN Port or Windows RS-232 COM port and test code mappings.
                </p>
              </div>
            </div>

            {configNotice && (
              <div
                className={`p-3 rounded-lg text-xs font-medium border ${
                  configNotice.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}
              >
                {configNotice.text}
              </div>
            )}

            <form onSubmit={handleSaveConfig} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Transport Mode
                  </label>
                  <select
                    value={draft.transport}
                    onChange={(e) =>
                      setDraft((p) =>
                        p ? { ...p, transport: e.target.value as ConfigDraft['transport'] } : p
                      )
                    }
                    className="w-full min-h-[44px] sm:min-h-[40px] px-3 rounded-lg border border-slate-300 text-base sm:text-sm bg-white"
                  >
                    <option value="tcp_server">LAN TCP Server (PC Listens on Port)</option>
                    <option value="tcp_client">LAN TCP Client (PC Connects to Analyzer IP)</option>
                    <option value="serial">RS-232 Serial Cable (Windows COM Port)</option>
                    <option value="folder">Shared Export Folder (CSV / HL7 / TXT)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Protocol Parser
                  </label>
                  <select
                    value={draft.protocol}
                    onChange={(e) =>
                      setDraft((p) =>
                        p ? { ...p, protocol: e.target.value as ConfigDraft['protocol'] } : p
                      )
                    }
                    className="w-full min-h-[44px] sm:min-h-[40px] px-3 rounded-lg border border-slate-300 text-base sm:text-sm bg-white"
                  >
                    <option value="auto">Auto-Detect (HL7 / ASTM / ERMA / Text)</option>
                    <option value="hl7">HL7 v2.x (ORU^R01 MLLP)</option>
                    <option value="astm">ASTM E1381 / E1394</option>
                    <option value="erma_pce210">ERMA PCE-210 / 210N Fixed Frame</option>
                    <option value="sysmex_standard">Sysmex XN-L Standard (D1U/D2U)</option>
                    <option value="text">Plain Key:Value Text</option>
                  </select>
                </div>
              </div>

              {/* Conditional Transport Parameters */}
              {(draft.transport === 'tcp_server' || draft.transport === 'tcp_client') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-slate-50/80 p-3.5 rounded-lg border border-slate-200/70">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {draft.transport === 'tcp_server'
                        ? 'Listen Bind IP (0.0.0.0 = All NICs)'
                        : 'Analyzer IP Address'}
                    </label>
                    <input
                      type="text"
                      value={draft.host}
                      onChange={(e) =>
                        setDraft((p) => (p ? { ...p, host: e.target.value } : p))
                      }
                      placeholder={draft.transport === 'tcp_server' ? '0.0.0.0' : '192.168.0.50'}
                      className="w-full min-h-[44px] sm:min-h-[40px] px-3 rounded-lg border border-slate-300 text-base sm:text-sm font-mono bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      TCP Port (ERMA PCE-210N = 5800)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={65535}
                      value={draft.port}
                      onChange={(e) =>
                        setDraft((p) => (p ? { ...p, port: e.target.value } : p))
                      }
                      className="w-full min-h-[44px] sm:min-h-[40px] px-3 rounded-lg border border-slate-300 text-base sm:text-sm font-mono bg-white"
                    />
                  </div>
                </div>
              )}

              {draft.transport === 'serial' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-slate-50/80 p-3.5 rounded-lg border border-slate-200/70">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold text-slate-700">
                        Windows COM Port
                      </label>
                      <button
                        type="button"
                        onClick={() => fetchHubState(false)}
                        className="text-[11px] font-semibold text-blue-600 hover:underline"
                      >
                        Scan COM Ports
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <select
                        value={comPorts.includes(draft.serialPort) ? draft.serialPort : '__MANUAL__'}
                        onChange={(e) => {
                          if (e.target.value !== '__MANUAL__') {
                            setDraft((p) => (p ? { ...p, serialPort: e.target.value } : p));
                          }
                        }}
                        className="flex-1 min-h-[44px] sm:min-h-[40px] px-2.5 rounded-lg border border-slate-300 text-base sm:text-sm bg-white"
                      >
                        {comPorts.length === 0 && (
                          <option value="__MANUAL__">No active COM detected — enter manually</option>
                        )}
                        {comPorts.map((c) => (
                          <option key={c} value={c}>
                            {c} (Detected)
                          </option>
                        ))}
                        {comPorts.length > 0 && <option value="__MANUAL__">Manual...</option>}
                      </select>
                      <input
                        type="text"
                        value={draft.serialPort}
                        onChange={(e) =>
                          setDraft((p) => (p ? { ...p, serialPort: e.target.value.toUpperCase() } : p))
                        }
                        placeholder="COM1"
                        className="w-24 min-h-[44px] sm:min-h-[40px] px-2.5 rounded-lg border border-slate-300 text-base sm:text-sm font-mono bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Baud Rate
                      </label>
                      <select
                        value={draft.baudRate}
                        onChange={(e) =>
                          setDraft((p) => (p ? { ...p, baudRate: e.target.value } : p))
                        }
                        className="w-full min-h-[44px] sm:min-h-[40px] px-2.5 rounded-lg border border-slate-300 text-base sm:text-sm font-mono bg-white"
                      >
                        <option value="115200">115200</option>
                        <option value="57600">57600</option>
                        <option value="38400">38400</option>
                        <option value="19200">19200</option>
                        <option value="9600">9600</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Framing
                      </label>
                      <select
                        value={`${draft.dataBits}-${draft.parity}-${draft.stopBits}`}
                        onChange={(e) => {
                          const [d, par, s] = e.target.value.split('-');
                          setDraft((p) =>
                            p
                              ? {
                                  ...p,
                                  dataBits: d,
                                  parity: par as ConfigDraft['parity'],
                                  stopBits: s,
                                }
                              : p
                          );
                        }}
                        className="w-full min-h-[44px] sm:min-h-[40px] px-2.5 rounded-lg border border-slate-300 text-base sm:text-sm bg-white"
                      >
                        <option value="8-none-1">8-N-1 (Standard)</option>
                        <option value="8-even-1">8-E-1</option>
                        <option value="7-even-1">7-E-1</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {draft.transport === 'folder' && (
                <div className="bg-slate-50/80 p-3.5 rounded-lg border border-slate-200/70">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Watch Directory Path (blank = labwise/analyzer-inbox/{selectedDevice.code})
                  </label>
                  <input
                    type="text"
                    value={draft.watchDir}
                    onChange={(e) =>
                      setDraft((p) => (p ? { ...p, watchDir: e.target.value } : p))
                    }
                    placeholder={`analyzer-inbox/${selectedDevice.code}`}
                    className="w-full min-h-[44px] sm:min-h-[40px] px-3 rounded-lg border border-slate-300 text-base sm:text-sm font-mono bg-white"
                  />
                </div>
              )}

              {/* Flags Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div className="flex flex-col sm:flex-row gap-3 sm:gap-5">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={draft.isEnabled}
                      onChange={(e) =>
                        setDraft((p) => (p ? { ...p, isEnabled: e.target.checked } : p))
                      }
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    Enable Live Listener
                  </label>

                  <label className="inline-flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={draft.autoSave}
                      onChange={(e) =>
                        setDraft((p) => (p ? { ...p, autoSave: e.target.checked } : p))
                      }
                      className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    Auto-Save &amp; Complete Order Test
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={savingConfig}
                  className="min-h-[44px] px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm disabled:opacity-60 transition shrink-0"
                >
                  {savingConfig ? 'Saving...' : 'Save & Apply Live'}
                </button>
              </div>
            </form>

            {/* Collapsible Code Mappings */}
            <div className="border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setShowMappings((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-bold text-slate-700 hover:text-blue-700 py-1.5"
              >
                <span>
                  Test Code Mappings ({Object.keys(mappings).length} mapped parameters)
                </span>
                <span>{showMappings ? 'Hide ▲' : 'Configure ▼'}</span>
              </button>

              {showMappings && (
                <div className="mt-2 space-y-2.5 bg-slate-50 rounded-lg p-3 border border-slate-200/70">
                  <p className="text-[11px] text-slate-500">
                    Maps analyzer parameter codes (left, e.g. <code>GR%</code>) to LabWise Test Codes
                    (right, e.g. <code>NEU_PCT</code>). Remember to click{' '}
                    <strong>Save &amp; Apply Live</strong> above after editing.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                    {Object.entries(mappings).map(([src, dst]) => (
                      <div
                        key={src}
                        className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-md px-2 py-1 text-xs"
                      >
                        <span className="font-mono font-semibold text-slate-700 truncate min-w-[54px]">
                          {src}
                        </span>
                        <span className="text-slate-400">→</span>
                        <input
                          type="text"
                          value={dst}
                          onChange={(e) =>
                            setMappings((prev) => ({
                              ...prev,
                              [src]: e.target.value.toUpperCase(),
                            }))
                          }
                          className="flex-1 min-w-0 font-mono text-xs border border-slate-200 rounded px-1.5 py-1"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setMappings((prev) => {
                              const copy = { ...prev };
                              delete copy[src];
                              return copy;
                            })
                          }
                          title="Remove mapping"
                          className="text-rose-500 hover:text-rose-700 font-bold px-1.5"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <input
                      type="text"
                      placeholder="Analyzer code (e.g. RDW)"
                      value={newMapKey}
                      onChange={(e) => setNewMapKey(e.target.value)}
                      className="flex-1 min-w-[110px] min-h-[38px] px-2.5 text-xs rounded border border-slate-300 bg-white font-mono"
                    />
                    <input
                      type="text"
                      placeholder="LabWise code (e.g. RDW_CV)"
                      value={newMapTarget}
                      onChange={(e) => setNewMapTarget(e.target.value)}
                      className="flex-1 min-w-[110px] min-h-[38px] px-2.5 text-xs rounded border border-slate-300 bg-white font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleAddMapping}
                      className="min-h-[38px] px-3 rounded bg-slate-800 text-white text-xs font-semibold hover:bg-slate-700"
                    >
                      + Add Map
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Hospital Setup Guide tailored for Nihon Kohden Celltac */}
            {selectedDevice.code === 'NIHON_KOHDEN_CELLTAC' && (
              <details
                open
                className="bg-emerald-50/60 border border-emerald-200/80 rounded-xl p-3.5 text-xs space-y-2"
              >
                <summary className="cursor-pointer font-bold text-emerald-950 select-none">
                  دليل توصيل جهاز Nihon Kohden Celltac عبر الشبكة (بناءً على شاشة الإعدادات)
                </summary>
                <div className="space-y-2 text-emerald-900/90 leading-relaxed pt-1" dir="rtl">
                  <p>
                    <strong>1) في شاشة السيلتاك (<code>Settings → External Output → LAN</code>):</strong>
                    <br />• <strong>Communication format</strong>: اختر <code>HL7</code> (أو <code>ASTM</code>).
                    <br />• <strong>Host IP address</strong>: اكتب IP الكمبيوتر (مثلاً <code>192.168.3.53</code>)
                    <br />• <strong>Device IP address</strong>: اكتب IP حر للسيلتاك في نفس الشبكة (مثلاً <code>192.168.3.200</code>) مع <code>sub-net mask: 255.255.255.0</code>.
                    <br />• <strong>Send results port</strong>: اتركه <code>50003</code>، وفعّل <strong><code>HL7 start bit: ON</code></strong> و <strong><code>HL7 graph output: OFF</code></strong>.
                    <br />• من <strong><code>Auto Output After Meas → LAN</code></strong>: تأكد من تفعيل الإرسال التلقائي.
                  </p>
                  <p>
                    <strong>2) هنا في LabWise:</strong> اترك الوضع <strong><code>LAN TCP Server</code></strong> على <code>0.0.0.0</code> وPort <code>50003</code> وفعّل <strong>Enable Live Listener</strong>، ولا تنس السماح للبورت <code>50003</code> في Windows Firewall.
                  </p>
                  <p>
                    <strong>3) قراءة الباركود في الراك:</strong> قارئ الراك الداخلي في MEK-9100 يقرأ <strong>Code 128</strong> (وليس QR). الصق استيكر الأنبوبة <strong>طولياً</strong> بمحاذاة جسم الأنبوبة مواجهاً لنافذة الراك، وتأكد من تفعيل Code 128 في إعدادات السيلتاك. كما يدعم LabWise المطابقة التلقائية سواء أرسل الجهاز الكود في <code>Patient ID (PID-3)</code> أو <code>Sample ID (SAC-3 / SPM-2)</code>.
                  </p>
                </div>
              </details>
            )}

            {/* Hospital Setup Guide tailored for ERMA PCE-210N */}
            {selectedDevice.code === 'ERMA_PCE_210N' && (
              <details
                open
                className="bg-indigo-50/60 border border-indigo-200/80 rounded-xl p-3.5 text-xs space-y-2"
              >
                <summary className="cursor-pointer font-bold text-indigo-950 select-none">
                  دليل توصيل جهاز ERMA PCE-210N بالمستشفى (بناءً على شاشة الإعدادات بالصورة)
                </summary>
                <div className="space-y-2 text-indigo-900/90 leading-relaxed pt-1" dir="rtl">
                  <p>
                    <strong>1) الربط بكابل الشبكة (LAN - الأفضل والأسرع):</strong> وصل كابل شبكة بين
                    جهاز الـ ERMA والسويتش/الراوتر (<code>192.168.0.x</code>). في شاشة{' '}
                    <code>Settings → Communication</code> سيسحب الجهاز IP تلقائياً مع{' '}
                    <code>Port: 5800</code>.
                    <br />• إذا كان الجهاز يفتح Port 5800 كـ Server: اختر في LabWise وضع{' '}
                    <strong>TCP Client</strong> واكتب الـ IP الظاهر على شاشة الجهاز مع Port{' '}
                    <code>5800</code>.
                    <br />• أما إذا كان الجهاز يرسل مباشرة لكمبيوتر المعمل: اختر{' '}
                    <strong>TCP Server</strong> على Port <code>5800</code> (مع فتح Port 5800 في
                    Windows Firewall).
                  </p>
                  <p>
                    <strong>2) الربط بكابل السيريال (RS-232 COM):</strong> لو وصلت كابل السيريال
                    (أو محول USB-to-Serial)، الإعداد المضبوط في جهازك حسب الصورة هو{' '}
                    <code>Baud Rate: 115200</code> (<code>8-N-1</code>). اختر <code>Serial RS-232</code>{' '}
                    واضغط <strong>Scan COM Ports</strong> لاختيار الـ COM واضغط Save.
                  </p>
                  <p>
                    <strong>3) مطابقة العينة:</strong> عند قراءة الباركود (<code>OBR-YYMMDD-NNN</code>{' '}
                    أو <code>...-E</code>) أو إدخال الرقم اليومي (مثل <code>122</code>)، تدخل النتائج
                    تلقائياً في شاشة الطبيب/الفني، وإذا لم يطابق رقم، تظهر في صندوق{' '}
                    <strong>Unmatched Inbox</strong> أسفل الصفحة لتربطها بالمريض بضغطة واحدة.
                  </p>
                </div>
              </details>
            )}
          </div>

          {/* RIGHT: Dev Laptop Loopback & Raw Packet Tester */}
          <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 sm:p-5 space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-800">
                  3. Dev Laptop Live Tester
                </h3>
                <p className="text-xs text-slate-500">
                  Test real socket transmission (<code>127.0.0.1</code>) &amp; parser before going on-site.
                </p>
              </div>
              <span className="text-[10px] font-bold uppercase px-2 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                Real TCP Socket
              </span>
            </div>

            {/* Mode Switch */}
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setTesterMode('loopback')}
                className={`min-h-[40px] sm:min-h-[34px] rounded-md text-xs font-bold transition ${
                  testerMode === 'loopback'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                TCP Loopback (:5800)
              </button>
              <button
                type="button"
                onClick={() => setTesterMode('raw')}
                className={`min-h-[40px] sm:min-h-[34px] rounded-md text-xs font-bold transition ${
                  testerMode === 'raw'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Paste Raw Frame / Text
              </button>
            </div>

            {testerMode === 'loopback' ? (
              <div className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Packet Format
                    </label>
                    <select
                      value={testFormat}
                      onChange={(e) =>
                        setTestFormat(e.target.value as 'hl7' | 'astm' | 'erma_pce210')
                      }
                      className="w-full min-h-[44px] sm:min-h-[38px] px-2.5 rounded-lg border border-slate-300 text-base sm:text-sm bg-white"
                    >
                      <option value="hl7">HL7 v2 ORU^R01 (MLLP)</option>
                      <option value="astm">ASTM E1381/E1394</option>
                      <option value="erma_pce210">ERMA PCE-210 STX..ETX</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Target Order / Sample ID
                    </label>
                    <select
                      value={selectedOrderTarget}
                      onChange={(e) => setSelectedOrderTarget(e.target.value)}
                      className="w-full min-h-[44px] sm:min-h-[38px] px-2.5 rounded-lg border border-slate-300 text-base sm:text-sm bg-white"
                    >
                      {orders.map((o) => (
                        <option key={o.id} value={o.orderNumber}>
                          {o.orderNumber} — {o.patient.nameAr || o.patient.name}
                        </option>
                      ))}
                      <option value="__CUSTOM__">
                        Custom Sample / SN (Unmatched Inbox Test)
                      </option>
                    </select>
                  </div>
                </div>

                {selectedOrderTarget === '__CUSTOM__' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Custom Sample Barcode / Analyzer SN
                    </label>
                    <input
                      type="text"
                      value={customSampleId}
                      onChange={(e) => setCustomSampleId(e.target.value)}
                      placeholder="e.g. SN-122 or 00122"
                      className="w-full min-h-[44px] sm:min-h-[38px] px-3 rounded-lg border border-slate-300 text-base sm:text-sm font-mono bg-white"
                    />
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-slate-700">
                      Sample CBC Values Sent in Packet
                    </span>
                    <button
                      type="button"
                      onClick={() => setTestValues(DEFAULT_TEST_VALUES)}
                      className="text-[11px] font-semibold text-blue-600 hover:underline"
                    >
                      Reset Defaults
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(Object.keys(testValues) as Array<keyof TestValuesState>).map((param) => (
                      <div key={param} className="bg-slate-50 rounded-lg p-1.5 border border-slate-200/80">
                        <label className="block text-[10px] font-bold text-slate-500">
                          {param}
                        </label>
                        <input
                          type="text"
                          value={testValues[param]}
                          onChange={(e) =>
                            setTestValues((prev) => ({ ...prev, [param]: e.target.value }))
                          }
                          className="w-full bg-white rounded border border-slate-200 px-2 py-1 text-xs font-mono font-semibold text-slate-800 mt-0.5"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Raw Frame / Serial Capture / Text Lines
                </label>
                <textarea
                  rows={7}
                  value={rawInputText}
                  onChange={(e) => setRawInputText(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 font-mono text-xs bg-slate-50 focus:bg-white"
                  placeholder="Paste HL7 MSH/OBX, ASTM H/P/O/R, or KEY: VALUE lines..."
                />
              </div>
            )}

            <button
              type="button"
              onClick={handleSendTestPacket}
              disabled={testingPacket}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-sm disabled:opacity-60 transition flex items-center justify-center gap-2"
            >
              {testingPacket
                ? 'Transmitting & Parsing...'
                : testerMode === 'loopback'
                ? `Send Real TCP Packet -> 127.0.0.1:${selectedDevice.port}`
                : 'Process & Ingest Raw Frame'}
            </button>

            {testResponse && (
              <div
                className={`rounded-lg border p-3 text-xs space-y-2 ${
                  testResponse.ok
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                <div className="font-bold flex items-center justify-between gap-2 flex-wrap">
                  <span>{testResponse.summary}</span>
                  {testResponse.matchedOrderId && (
                    <Link
                      href={`/workstation/${testResponse.matchedOrderId}`}
                      className="text-[11px] bg-emerald-700 text-white px-2.5 py-1 rounded-md hover:bg-emerald-800"
                    >
                      Open Workstation →
                    </Link>
                  )}
                </div>

                {testResponse.ackReceived && (
                  <div className="font-mono text-[11px] bg-white/80 rounded p-2 border border-emerald-200/80 break-all">
                    <span className="font-bold text-slate-600">Analyzer ACK: </span>
                    {testResponse.ackReceived}
                  </div>
                )}

                {testResponse.packetPreview && (
                  <details className="text-[11px]">
                    <summary className="cursor-pointer font-semibold text-slate-600">
                      Show Sent Frame Bytes
                    </summary>
                    <pre className="mt-1 p-2 bg-slate-900 text-slate-100 rounded overflow-x-auto max-h-36 whitespace-pre-wrap break-all font-mono text-[10px]">
                      {testResponse.packetPreview}
                    </pre>
                  </details>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom: Live Communication Logs & Unmatched Inbox */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-800">
              4. Live Instrument Communication Log &amp; Unmatched Inbox
            </h3>
            <p className="text-xs text-slate-500">
              Every packet received over TCP/Serial/Folder appears here. Assign unmatched runs to
              any active patient order with one click.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 mr-1 cursor-pointer">
              <input
                type="checkbox"
                checked={autoPoll}
                onChange={(e) => setAutoPoll(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600"
              />
              Live Poll (4.5s)
            </label>

            <button
              type="button"
              onClick={handleClearLogs}
              disabled={clearingLogs || logs.length === 0}
              className="min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-slate-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 disabled:opacity-40 transition"
            >
              {clearingLogs ? 'Clearing...' : 'Clear Logs'}
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: 'all', label: `All (${logs.length})` },
              {
                key: 'matched',
                label: `Matched (${logs.filter((l) => l.status === 'matched').length})`,
              },
              {
                key: 'unmatched',
                label: `Unmatched (${logs.filter((l) => l.status === 'unmatched').length})`,
              },
              {
                key: 'error',
                label: `Errors (${logs.filter((l) => l.status === 'error').length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setLogFilter(tab.key)}
              className={`min-h-[36px] px-3 py-1 rounded-full text-xs font-bold border transition ${
                logFilter === tab.key
                  ? 'bg-slate-800 text-white border-slate-800'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {filteredLogs.length === 0 ? (
          <div className="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            <p className="text-sm font-semibold text-slate-600">No instrument transmissions logged yet</p>
            <p className="text-xs text-slate-400 mt-1">
              Use &ldquo;Send Real TCP Packet&rdquo; above to test ERMA PCE-210N live loopback on port 5800.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredLogs.map((log) => {
              const parsedInfo = parseLogParamsSafe(log.parsedData);
              const isMatched = log.status === 'matched';
              const isUnmatched = log.status === 'unmatched';
              const isError = log.status === 'error';

              return (
                <div
                  key={log.id}
                  className={`rounded-xl border p-3.5 space-y-2.5 ${
                    isUnmatched
                      ? 'bg-amber-50/40 border-amber-200'
                      : isError
                      ? 'bg-rose-50/40 border-rose-200'
                      : 'bg-white border-slate-200/80'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                          isMatched
                            ? 'bg-emerald-100 text-emerald-800'
                            : isUnmatched
                            ? 'bg-amber-100 text-amber-800'
                            : isError
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {log.status}
                      </span>
                      <span className="font-bold text-sm text-slate-800">{log.analyzerName}</span>
                      {log.protocol && (
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                          {log.protocol}
                        </span>
                      )}
                      {log.sampleBarcode && (
                        <span className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                          Sample: {log.sampleBarcode}
                        </span>
                      )}
                      {parsedInfo.patientName && (
                        <span className="text-xs font-semibold text-slate-700">
                          ({parsedInfo.patientName})
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      {isMatched && (
                        <span className="font-semibold text-emerald-700">
                          {log.savedCount} saved
                        </span>
                      )}
                      <span>{new Date(log.createdAt).toLocaleString()}</span>
                    </div>
                  </div>

                  {parsedInfo.items.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {parsedInfo.items.map((p, idx) => (
                        <span
                          key={`${p.code}-${idx}`}
                          className="text-[11px] font-mono bg-slate-50 border border-slate-200 rounded px-2 py-0.5 text-slate-700"
                        >
                          <strong className="text-slate-900">{p.code}</strong>: {p.value}
                        </span>
                      ))}
                    </div>
                  )}

                  {log.errorMessage && (
                    <p className="text-xs text-rose-700 bg-rose-50 px-2.5 py-1.5 rounded border border-rose-200">
                      {log.errorMessage}
                    </p>
                  )}

                  {/* Actions for Matched vs Unmatched */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {isUnmatched ? (
                      orders.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                          <select
                            value={assignSelections[log.id] || orders[0]?.id || ''}
                            onChange={(e) =>
                              setAssignSelections((prev) => ({
                                ...prev,
                                [log.id]: e.target.value,
                              }))
                            }
                            className="flex-1 sm:flex-none min-w-[210px] min-h-[40px] px-2.5 rounded-lg border border-amber-300 bg-white text-xs font-medium"
                          >
                            {orders.map((o) => (
                              <option key={o.id} value={o.id}>
                                {o.orderNumber} — {o.patient.nameAr || o.patient.name}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleAssignUnmatchedLog(log.id)}
                            disabled={assigningLogId === log.id}
                            className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold disabled:opacity-50"
                          >
                            {assigningLogId === log.id ? 'Assigning...' : 'Assign to Order'}
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-amber-800">
                          Register an order first to assign this sample run.
                        </span>
                      )
                    ) : isMatched && log.matchedOrderId ? (
                      <Link
                        href={`/workstation/${log.matchedOrderId}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline"
                      >
                        View Saved Results in Workstation →
                      </Link>
                    ) : (
                      <span />
                    )}

                    <details className="text-[11px] text-slate-500">
                      <summary className="cursor-pointer hover:text-slate-700 font-medium">
                        Raw Frame
                      </summary>
                      <pre className="mt-1.5 p-2.5 bg-slate-900 text-slate-100 rounded-lg font-mono text-[10px] overflow-x-auto max-w-full whitespace-pre-wrap break-all">
                        {log.rawData.replace(
                          /[\x00-\x1f]/g,
                          (ch) => `<0x${ch.charCodeAt(0).toString(16).padStart(2, '0')}>`
                        )}
                      </pre>
                    </details>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
