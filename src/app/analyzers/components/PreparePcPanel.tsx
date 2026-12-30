'use client';

import React, { useState } from 'react';
import {
  Network,
  Copy,
  Check,
  RefreshCw,
  Shield,
  Clock,
  Sparkles,
  Play,
  ArrowRight,
  Monitor,
  CheckCircle2,
  AlertCircle,
  Settings,
} from 'lucide-react';
import type { PreparePcReportDto } from '../analyzerTypes';

interface PreparePcPanelProps {
  report: PreparePcReportDto | null;
  loading: boolean;
  onRescan: () => Promise<void>;
  onGoToStep: (step: 'add' | 'diagnostics') => void;
  onStartIntelligentDiscovery: () => void;
}

export default function PreparePcPanel({
  report,
  loading,
  onRescan,
  onGoToStep,
  onStartIntelligentDiscovery,
}: PreparePcPanelProps) {
  const [copiedIp, setCopiedIp] = useState<string | null>(null);
  const [fwLoading, setFwLoading] = useState(false);
  const [fwFeedback, setFwFeedback] = useState<{
    ok: boolean;
    requiresAdmin?: boolean;
    message: string;
    command?: string;
  } | null>(null);

  const handleCopy = async (ip: string) => {
    try {
      await navigator.clipboard.writeText(ip);
      setCopiedIp(ip);
      setTimeout(() => setCopiedIp((cur) => (cur === ip ? null : cur)), 1800);
    } catch {}
  };

  const handleApplyFirewall = async () => {
    setFwLoading(true);
    setFwFeedback(null);
    try {
      const res = await fetch('/api/analyzers/prepare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'apply_firewall' }),
      });
      const data = await res.json();
      setFwFeedback({
        ok: Boolean(data.success),
        requiresAdmin: Boolean(data.requiresAdmin),
        message: data.message || (data.success ? 'Firewall rules applied.' : 'Could not apply rules.'),
        command: data.command,
      });
      await onRescan();
    } catch (err: any) {
      setFwFeedback({ ok: false, message: err?.message || 'Failed to apply firewall rules' });
    } finally {
      setFwLoading(false);
    }
  };

  const handleOpenWindowsControl = async (action: 'open_network_settings' | 'open_power_settings') => {
    try {
      await fetch('/api/analyzers/prepare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
    } catch {}
  };

  const primaryLanIp = report?.primaryLanIp || '192.168.1.50';
  const subnetPrefix = report?.primarySubnetPrefix || '192.168.1';
  const firewallOk = Boolean(report?.firewall?.checked && (report?.firewall?.missingPorts?.length || 0) === 0);
  const sleepOk = Boolean(report?.powerPlan?.isNeverSleepOnAc);
  const staticOk = report?.hasStaticPrimaryIp === true;

  return (
    <div className="space-y-4">
      {/* Header row */}
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700 shrink-0">
          <Monitor className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-base sm:text-lg font-bold text-slate-800">
            Step 1 — Prepare this computer
          </h3>
          <p className="text-xs sm:text-sm text-slate-500">
            Complete checks below before connecting an analyzer · أكمل الفحوصات التالية قبل ربط أجهزة المعمل
          </p>
        </div>
      </div>

      {/* Detected Network Adapters */}
      <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-sky-900 min-w-0">
            <Network className="w-4 h-4 text-sky-700 shrink-0" />
            <span>Detected Network Adapters <bdi dir="rtl" className="font-arabic">(كروت الشبكة المكتشفة)</bdi></span>
          </div>
          {report?.primaryLanIp && (
            <span className="self-start sm:self-auto text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 whitespace-nowrap shrink-0">
              Primary Lab IP: {report.primaryLanIp}
            </span>
          )}
        </div>

        <div className="space-y-2">
          {(report?.adapters || []).length === 0 ? (
            <div className="bg-white rounded-lg border border-slate-200 p-3 text-xs text-slate-500">
              {loading ? 'Scanning Windows network adapters...' : 'No active IPv4 adapters detected.'}
            </div>
          ) : (
            report?.adapters.map((adapter, idx) => (
              <div
                key={`${adapter.name}-${adapter.ip}-${idx}`}
                className={`bg-white rounded-xl border px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 transition-colors ${
                  adapter.isPrimaryLan
                    ? 'border-blue-500 ring-1 ring-blue-500/20'
                    : adapter.kind === 'virtual'
                    ? 'border-slate-300 bg-slate-50/70'
                    : 'border-slate-200 hover:border-blue-300'
                }`}
              >
                <div className="min-w-0 flex items-center gap-3">
                  <span className="text-slate-400 font-mono text-xs shrink-0">&lt;&gt;</span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs sm:text-sm font-bold text-slate-800 truncate">
                        {adapter.name}
                      </span>
                      {adapter.isPrimaryLan && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          Primary LAN <bdi dir="rtl" className="font-arabic">(للأجهزة)</bdi>
                        </span>
                      )}
                      {adapter.kind === 'tailscale' && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                          Tailscale Remote
                        </span>
                      )}
                      {adapter.kind === 'virtual' && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-800">
                          Virtual / Hotspot (لا تربط به الجهاز)
                        </span>
                      )}
                      {adapter.dhcpEnabled !== null && (
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                            adapter.dhcpEnabled
                              ? 'bg-slate-100 text-slate-600'
                              : 'bg-sky-100 text-sky-800'
                          }`}
                        >
                          {adapter.dhcpEnabled ? 'DHCP' : 'Static IP'}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-mono text-slate-600 mt-0.5 flex flex-wrap gap-x-3">
                      <span>{adapter.ip}</span>
                      <span className="text-slate-400">Mask: {adapter.subnetMask}</span>
                      {adapter.gateway && (
                        <span className="text-slate-400">GW: {adapter.gateway}</span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopy(adapter.ip)}
                  className="self-start sm:self-auto shrink-0 min-h-[36px] sm:min-h-[30px] text-xs font-semibold text-slate-600 hover:text-sky-700 bg-slate-50 hover:bg-sky-50 border border-slate-200 rounded-md px-3 py-1.5 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedIp === adapter.ip ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy IP</span>
                    </>
                  )}
                </button>
              </div>
            ))
          )}
        </div>

        <button
          type="button"
          onClick={onRescan}
          disabled={loading}
          className="text-xs font-semibold text-sky-700 hover:text-sky-900 flex items-center gap-1.5 disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Re-scanning adapters & firewall...' : 'Re-scan'}</span>
        </button>
      </div>

      {/* Checklist Card 1: LAN cable vs Wi-Fi */}
      <div className="ds-card p-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-800 border border-slate-200 flex items-center justify-center shrink-0">
            <Network className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
              Use a LAN cable, not Wi-Fi
              <span className="block sm:inline sm:ms-1.5 text-slate-600 font-arabic font-semibold text-xs">
                <bdi dir="rtl">يفضّل كابل شبكة LAN بدلاً من الواي فاي</bdi>
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Wi-Fi can drop briefly and cause missed analyzer packets. A direct LAN cable (PC → Switch → Analyzer) is recommended.
            </p>
          </div>
        </div>
        <span
          className={`self-start sm:self-auto shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full border whitespace-nowrap ${
            report?.hasWiredEthernet
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-slate-100 text-slate-800 border-slate-300'
          }`}
        >
          {report?.hasWiredEthernet ? (
            <span className="inline-flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" />Wired LAN OK</span>
          ) : 'Wi-Fi / Check Cable'}
        </span>
      </div>

      {/* Checklist Card 2: Static IP */}
      <div className="ds-card p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center shrink-0">
            <Settings className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-2 flex-wrap">
              <span>Set a static IP on this PC · تثبيت IP ثابت للكمبيوتر</span>
              {report?.hasStaticPrimaryIp !== null && (
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                    staticOk
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-800 border-slate-300'
                  }`}
                >
                  {staticOk ? 'Static Configured' : 'Currently DHCP'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              Control Panel → Network Connections → LAN Adapter → Properties → IPv4 → Use IP like <span className="font-mono font-bold text-slate-900">{primaryLanIp}</span> so the analyzer always finds LabWise after router reboots.
            </p>
            <div className="mt-2">
              <button
                type="button"
                onClick={() => handleOpenWindowsControl('open_network_settings')}
                className="ds-btn-secondary text-xs font-semibold px-3 py-1.5 rounded-lg"
              >
                Open Network Settings
              </button>
            </div>
          </div>
        </div>
        {staticOk ? (
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 self-end sm:self-center" />
        ) : (
          <AlertCircle className="w-5 h-5 text-blue-600 shrink-0 self-end sm:self-center" />
        )}
      </div>

      {/* Checklist Card 3: Allow LabWise through Windows Firewall */}
      <div className="rounded-xl border border-rose-200 bg-rose-50/55 p-3.5 space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs sm:text-sm font-bold text-rose-950 flex items-center gap-2 flex-wrap">
                <span>Allow LabWise LIS through Windows Firewall · فتح بورتات الربط</span>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                    firewallOk ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {firewallOk ? (
                    <span className="inline-flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" />All Ports Open</span>
                  ) : 'Needs Check / Rule'}
                </span>
              </div>
              <p className="text-xs text-rose-900/80 mt-0.5">
                {report?.firewall?.detail ||
                  'Click "Apply Firewall Rules" to allow HTTPS (3443) and all configured analyzer TCP ports automatically.'}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleApplyFirewall}
                  disabled={fwLoading}
                  className="text-xs font-bold px-3 py-1.5 rounded-md bg-white border border-rose-300 text-rose-800 hover:bg-rose-100 transition-colors disabled:opacity-60"
                >
                  {fwLoading ? 'Applying Firewall Rules...' : 'Apply Firewall Rules'}
                </button>
                <span className="text-[11px] font-mono text-rose-800/80">
                  Ports: {Array.from(new Set([3443, ...(report?.configuredPorts || [])])).join(', ')}
                </span>
              </div>
            </div>
          </div>
          {firewallOk ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 self-end sm:self-center" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 self-end sm:self-center" />
          )}
        </div>

        {fwFeedback && (
          <div
            className={`text-xs rounded-lg p-2.5 border ${
              fwFeedback.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-slate-100 border-slate-300 text-slate-900'
            }`}
          >
            <div className="font-bold">{fwFeedback.message}</div>
            {fwFeedback.requiresAdmin && (
              <div className="mt-1 text-[11px] font-mono bg-white p-2 rounded border border-slate-300 select-all">
                Right-click <span className="font-bold">Allow-Firewall.bat</span> → Run as administrator
              </div>
            )}
          </div>
        )}
      </div>

      {/* Checklist Card 4: Disable Sleep / Hibernate */}
      <div className="ds-card p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-800 border border-slate-200 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-2 flex-wrap">
              <span>Disable PC sleep / hibernate · إلغاء وضع السكون أثناء التشغيل</span>
              {report?.powerPlan && (
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                    sleepOk
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-800 border-slate-300'
                  }`}
                >
                  {report.powerPlan.rawDetail}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              If this PC sleeps, analyzers cannot transmit results and packets are lost. Set Sleep → Never when plugged in.
            </p>
            <div className="mt-2">
              <button
                type="button"
                onClick={() => handleOpenWindowsControl('open_power_settings')}
                className="ds-btn-secondary text-xs font-semibold px-3 py-1.5 rounded-lg"
              >
                Open Power Settings
              </button>
            </div>
          </div>
        </div>
        {sleepOk ? (
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 self-end sm:self-center" />
        ) : (
          <AlertCircle className="w-5 h-5 text-slate-600 shrink-0 self-end sm:self-center" />
        )}
      </div>

      {/* Checklist Card 5: Same Subnet Confirmation */}
      <div className="ds-card p-3.5 flex items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
            <Check className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-bold text-slate-900">
              Confirm the analyzer is on the same subnet · تأكد من نفس نطاق الشبكة
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              The first three octets of the analyzer IP and this PC IP must match (both starting with{' '}
              <span className="font-mono font-bold text-slate-900">{subnetPrefix}.x</span>).
            </p>
          </div>
        </div>
        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
      </div>

      {/* Next step banner */}
      <button
        type="button"
        onClick={() => onGoToStep('add')}
        className="ds-btn-primary w-full rounded-xl px-4 py-3 text-left flex items-center justify-between gap-3 cursor-pointer"
      >
        <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>When all checks above are done, go to &quot;2. Add Analyzer&quot; to pick your analyzer brand &amp; connect.</span>
        </div>
        <ArrowRight className="w-4 h-4 shrink-0" />
      </button>

      {/* Bottom Highlighted Banner: Intelligent Integration (LIS) */}
      <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 sm:p-5 text-white shadow-minimal flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h4 className="text-sm sm:text-base font-bold">Intelligent Integration (LIS)</h4>
            <p className="text-xs sm:text-sm text-slate-300">
              LabWise scans your LAN subnet, discovers analyzers automatically, detects ports and configures connections.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onStartIntelligentDiscovery}
          className="shrink-0 bg-white text-slate-900 hover:bg-blue-50 font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-minimal flex items-center gap-2 transition-colors self-start sm:self-center cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>Start</span>
        </button>
      </div>
    </div>
  );
}
