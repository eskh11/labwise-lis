'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Monitor,
  Plus,
  Activity,
  ListFilter,
  Settings,
  FileCode2,
  RefreshCw,
} from 'lucide-react';
import type {
  AnalyzerDeviceDto,
  AnalyzerLogDto,
  AnalyzerRuntimeDto,
  PendingOrderDto,
  PreparePcReportDto,
  TestDefinitionOption,
} from './analyzerTypes';
import PreparePcPanel from './components/PreparePcPanel';
import AddAnalyzerPanel from './components/AddAnalyzerPanel';
import DiagnosticsPanel from './components/DiagnosticsPanel';
import StatusRecordsPanel from './components/StatusRecordsPanel';
import CodeMappingPanel from './components/CodeMappingPanel';
import RawPacketsPanel from './components/RawPacketsPanel';

interface AnalyzerClientHubProps {
  initialDevices: AnalyzerDeviceDto[];
  initialRuntime: Record<string, AnalyzerRuntimeDto>;
  initialLogs: AnalyzerLogDto[];
  initialComPorts: string[];
  initialOrders: PendingOrderDto[];
  initialTestDefinitions?: TestDefinitionOption[];
  initialPrepareReport?: PreparePcReportDto | null;
  initialActiveCount?: number;
}

type HubTab = 'prepare' | 'add' | 'diagnostics' | 'status' | 'mapping' | 'raw';

export default function AnalyzerClientHub({
  initialDevices,
  initialRuntime,
  initialLogs,
  initialComPorts,
  initialOrders,
  initialTestDefinitions = [],
  initialPrepareReport = null,
}: AnalyzerClientHubProps) {
  const [activeTab, setActiveTab] = useState<HubTab>('prepare');
  const [devices, setDevices] = useState<AnalyzerDeviceDto[]>(initialDevices);
  const [runtime, setRuntime] = useState<Record<string, AnalyzerRuntimeDto>>(initialRuntime);
  const [logs, setLogs] = useState<AnalyzerLogDto[]>(initialLogs);
  const [comPorts, setComPorts] = useState<string[]>(initialComPorts);
  const [orders, setOrders] = useState<PendingOrderDto[]>(initialOrders);
  const [testDefinitions, setTestDefinitions] = useState<TestDefinitionOption[]>(initialTestDefinitions);
  const [prepareReport, setPrepareReport] = useState<PreparePcReportDto | null>(initialPrepareReport);
  const [prepareLoading, setPrepareLoading] = useState(false);

  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(
    initialDevices[0]?.id || null
  );
  const [focusedLogId, setFocusedLogId] = useState<string | null>(initialLogs[0]?.id || null);
  const [autoScanToken, setAutoScanToken] = useState(0);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = useCallback((msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast((cur) => (cur?.msg === msg ? null : cur)), 3600);
  }, []);

  const refreshHubData = useCallback(async () => {
    try {
      const res = await fetch('/api/analyzers', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.devices)) setDevices(data.devices);
      if (data.runtime) setRuntime(data.runtime);
      if (Array.isArray(data.logs)) setLogs(data.logs);
      if (Array.isArray(data.comPorts)) setComPorts(data.comPorts);
      if (Array.isArray(data.orders)) setOrders(data.orders);
      if (Array.isArray(data.testDefinitions) && data.testDefinitions.length > 0) {
        setTestDefinitions(data.testDefinitions);
      }
    } catch {}
  }, []);

  const refreshPrepareReport = useCallback(async () => {
    setPrepareLoading(true);
    try {
      const res = await fetch('/api/analyzers/prepare', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      setPrepareReport(data);
    } catch {} finally {
      setPrepareLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      void refreshHubData();
    }, 6500);
    return () => clearInterval(id);
  }, [refreshHubData]);

  const activeListeners = Object.values(runtime).filter(
    (r) => r.state === 'listening' || r.state === 'connected' || r.state === 'watching'
  ).length;
  const unmatchedCount = logs.filter((l) => l.status === 'unmatched').length;

  const tabs: Array<{ id: HubTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: 'prepare', label: '1. Prepare PC', icon: Monitor },
    { id: 'add', label: '2. Add Analyzer', icon: Plus, badge: devices.length },
    { id: 'diagnostics', label: '3. Diagnostics', icon: Activity },
    { id: 'status', label: '4. Status & Records', icon: ListFilter, badge: unmatchedCount > 0 ? unmatchedCount : undefined },
    { id: 'mapping', label: '5. Code Mapping', icon: Settings },
    { id: 'raw', label: '6. Raw Packets', icon: FileCode2 },
  ];

  return (
    <div className="space-y-4">
      {/* Step Navigation Bar matching the 6-step LIS workflow (Vora Design System) */}
      <div className="rounded-[20px] bg-white border border-[#F0F0F0] p-2.5 shadow-vora-card flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-2">
        <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap items-center gap-1.5 pb-0.5 sm:pb-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[40px] sm:min-h-[34px] px-3.5 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-[background-color,border-color,color,box-shadow,transform] whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#2953E8] text-white shadow-brand-blue'
                    : 'text-[#656565] hover:bg-[#F8F9FC] hover:text-[#2953E8]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-[#EEF2FF] text-[#2953E8]'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 pr-1">
          <span
            className={`text-[11px] font-semibold px-3 py-1 rounded-full flex items-center gap-1.5 ${
              activeListeners > 0
                ? 'bg-[#E2FFE7] text-[#379941]'
                : 'bg-[#F4F4F4] text-[#656565]'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                activeListeners > 0 ? 'bg-[#54D969]' : 'bg-[#9B9B9B]'
              }`}
            />
            <span>
              This PC · {activeListeners} Active
            </span>
          </span>
          <button
            type="button"
            onClick={() => {
              void refreshHubData();
              void refreshPrepareReport();
            }}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
            title="Refresh live status"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Inline Toast Feedback */}
      {toast && (
        <div
          className={`rounded-xl px-4 py-2.5 text-xs font-bold border shadow-sm transition-[background-color,border-color,color,box-shadow,transform] ${
            toast.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* Active Step Panel */}
      {activeTab === 'prepare' && (
        <PreparePcPanel
          report={prepareReport}
          loading={prepareLoading}
          onRescan={refreshPrepareReport}
          onGoToStep={(step) => setActiveTab(step)}
          onStartIntelligentDiscovery={() => {
            setActiveTab('diagnostics');
            setAutoScanToken((n) => n + 1);
          }}
        />
      )}

      {activeTab === 'add' && (
        <AddAnalyzerPanel
          devices={devices}
          runtime={runtime}
          comPorts={comPorts}
          primaryLanIp={prepareReport?.primaryLanIp || null}
          selectedId={selectedDeviceId}
          onSelectDevice={setSelectedDeviceId}
          onRefresh={refreshHubData}
          onNotify={notify}
        />
      )}

      {activeTab === 'diagnostics' && (
        <DiagnosticsPanel
          devices={devices}
          comPorts={comPorts}
          primaryLanIp={prepareReport?.primaryLanIp || null}
          primarySubnetPrefix={prepareReport?.primarySubnetPrefix || null}
          autoScanToken={autoScanToken}
          selectedDeviceId={selectedDeviceId}
          onRefresh={refreshHubData}
          onSelectDevice={setSelectedDeviceId}
          onGoToAdd={() => setActiveTab('add')}
          onNotify={notify}
        />
      )}

      {activeTab === 'status' && (
        <StatusRecordsPanel
          devices={devices}
          runtime={runtime}
          logs={logs}
          orders={orders}
          onRefresh={refreshHubData}
          onNotify={notify}
          onInspectRawLog={(logId) => {
            setFocusedLogId(logId);
            setActiveTab('raw');
          }}
        />
      )}

      {activeTab === 'mapping' && (
        <CodeMappingPanel
          devices={devices}
          logs={logs}
          testDefinitions={testDefinitions}
          selectedDeviceId={selectedDeviceId}
          onSelectDevice={setSelectedDeviceId}
          onRefresh={refreshHubData}
          onNotify={notify}
        />
      )}

      {activeTab === 'raw' && (
        <RawPacketsPanel
          logs={logs}
          focusedLogId={focusedLogId}
          onSelectLog={setFocusedLogId}
        />
      )}
    </div>
  );
}
