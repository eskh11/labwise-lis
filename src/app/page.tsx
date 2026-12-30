import React from 'react';
import Link from 'next/link';
import prisma from '@/lib/prisma';
import { requireAuthenticatedPage } from '@/lib/auth';
import {
  Building2,
  ClipboardList,
  Clock,
  Cpu,
  FlaskConical,
  Plus,
  Users,
} from 'lucide-react';
import { Card, Button, Badge, StatCard, StaggerGrid, StaggerItem } from '@/components/ui';
import { ensureBridgeBootedOnce, getRuntimeStatusMap } from '@/lib/analyzerBridge';
import { getPatientAgeDisplayEn } from '@/lib/ageHelper';

export const dynamic = 'force-dynamic';

const SHORT_CATEGORY_LABELS: Record<string, string> = {
  CBC: 'CBC',
  ESR: 'ESR',
  COAG: 'PT / COAG',
  ABO: 'ABO / Rh',
  GLUCOSE: 'Glucose',
  LIVER: 'LFT',
  KIDNEY: 'KFT',
  LIPIDS: 'Lipids',
  ELECTROLYTES: 'Electrolytes',
  CARDIAC: 'Cardiac',
  ABG: 'ABG',
  THYROID: 'Thyroid',
  FERTILITY: 'Fertility',
  TUMORS: 'Tumors',
  HEPATITIS: 'Hepatitis',
  PREGNANCY: 'Pregnancy',
  URINE: 'Urine',
  STOOL: 'Stool',
  SEMEN: 'Semen',
  SEMEN5: 'Semen',
  CULTURE: 'Culture',
  IRON: 'Iron',
  IMMUNOLOGY: 'Immunology',
  IMMUNOGLOB: 'Ig Panel',
  WIDAL: 'Widal',
  BRUCELLA: 'Brucella',
  HELICOBACTER: 'H. Pylori',
  TORCH: 'TORCH',
  ABUSE: 'Toxicology',
  DRUGS: 'TDM',
  RENALF: 'Renal',
  SUGARCURVE: 'OGTT',
  VITAMINS: 'Vitamins',
  SEROLOGY: 'Serology',
  MOLECULAR: 'PCR',
  FLOWCYTO: 'CD Markers',
};

function getOrderGroupBadges(
  orderTests: Array<{
    category: { code: string; name: string };
  }>
): Array<{ code: string; label: string; fullName: string; count: number }> {
  const map = new Map<string, { code: string; label: string; fullName: string; count: number }>();
  for (const ot of orderTests) {
    const code = String(ot.category?.code || ot.category?.name || '').toUpperCase();
    const existing = map.get(code);
    if (existing) {
      existing.count += 1;
    } else {
      map.set(code, {
        code,
        label: SHORT_CATEGORY_LABELS[code] || code || ot.category.name,
        fullName: ot.category.name,
        count: 1,
      });
    }
  }
  return Array.from(map.values());
}

export default async function DashboardPage() {
  await requireAuthenticatedPage();
  ensureBridgeBootedOnce();
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const startOfYesterday = new Date(startOfToday.getTime() - 24 * 60 * 60 * 1000);
  const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const [
    patientCount,
    orderCount,
    pendingResultsCount,
    todayOrdersCount,
    yesterdayOrdersCount,
    todayPatientsCount,
    recentOrders,
    analyzerDevices,
    last24hOrders,
  ] = await Promise.all([
    prisma.patient.count(),
    prisma.order.count(),
    prisma.orderTest.count({
      where: { status: { in: ['pending', 'in_progress'] } },
    }),
    prisma.order.count({
      where: { createdAt: { gte: startOfToday } },
    }),
    prisma.order.count({
      where: { createdAt: { gte: startOfYesterday, lt: startOfToday } },
    }),
    prisma.patient.count({
      where: { createdAt: { gte: startOfToday } },
    }),
    prisma.order.findMany({
      take: 8,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        patient: {
          select: {
            id: true,
            name: true,
            nameAr: true,
            ageYears: true,
            ageValue: true,
            ageUnit: true,
            gender: true,
          },
        },
        orderTests: {
          select: {
            id: true,
            category: {
              select: { code: true, name: true },
            },
          },
        },
      },
    }),
    prisma.analyzerDevice.findMany({
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        name: true,
        maker: true,
        department: true,
        transport: true,
        host: true,
        port: true,
        serialPort: true,
        baudRate: true,
        isEnabled: true,
        lastStatus: true,
      },
    }),
    prisma.order.findMany({
      where: { createdAt: { gte: twentyFourHoursAgo } },
      select: { createdAt: true },
    }),
  ]);

  const runtimeMap = getRuntimeStatusMap();
  const activeStates = new Set(['listening', 'connected', 'watching']);
  const analyzers = analyzerDevices.map((d) => {
    const rt = runtimeMap[d.id];
    const isOnline = Boolean(rt && activeStates.has(rt.state));
    const statusLabel = isOnline
      ? rt.state === 'connected'
        ? 'Connected'
        : rt.state === 'watching'
        ? 'Watching'
        : 'Listening'
      : rt?.state === 'error'
      ? 'Error'
      : rt?.state === 'connecting'
      ? 'Connecting'
      : d.isEnabled
      ? 'Starting'
      : 'Disabled';
    const endpoint =
      d.transport === 'serial'
        ? `${d.serialPort} (${d.baudRate})`
        : d.transport === 'file_watch'
        ? 'Folder Watch'
        : `${d.host}:${d.port}`;
    return {
      id: d.id,
      name: d.name,
      type: `${d.maker} • ${d.department}`,
      status: statusLabel,
      isOnline,
      isError: rt?.state === 'error',
      ip: endpoint,
      lastMsg: rt?.detail || d.lastStatus || 'Standby',
    };
  });
  const onlineAnalyzersCount = analyzers.filter((a) => a.isOnline).length;
  const orderDeltaPct =
    yesterdayOrdersCount > 0
      ? Math.round(((todayOrdersCount - yesterdayOrdersCount) / yesterdayOrdersCount) * 100)
      : null;

  // Build real 24-hour bucketed throughput (12 two-hour buckets)
  const bucketCount = 12;
  const bucketCounts = Array(bucketCount).fill(0);
  const bucketLabels: string[] = [];
  for (let i = 0; i < bucketCount; i++) {
    const bucketEnd = new Date(twentyFourHoursAgo.getTime() + (i + 1) * 2 * 60 * 60 * 1000);
    bucketLabels.push(
      bucketEnd.toLocaleTimeString('en-US', { hour: '2-digit', hour12: true })
    );
  }
  for (const ord of last24hOrders) {
    const offsetMs = ord.createdAt.getTime() - twentyFourHoursAgo.getTime();
    const idx = Math.max(0, Math.min(bucketCount - 1, Math.floor(offsetMs / (2 * 60 * 60 * 1000))));
    bucketCounts[idx] += 1;
  }
  const maxBucket = Math.max(...bucketCounts, 1);
  const peakIdx = bucketCounts.indexOf(Math.max(...bucketCounts));
  const chartPoints = bucketCounts.map((count, i) => ({
    x: Math.round((i / (bucketCount - 1)) * 800),
    y: Math.round(140 - (count / maxBucket) * 110),
    count,
  }));
  const chartLinePath = chartPoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x},${pt.y}`)
    .join(' ');
  const chartAreaPath = `${chartLinePath} L 800,150 L 0,150 Z`;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* ── Top Hero Banner / Hospital Welcome ── */}
      <div className="relative overflow-hidden rounded-[20px] bg-white p-5 sm:p-8 border border-[#F0F0F0] shadow-vora-card">
        <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-5 sm:gap-6">
          <div className="space-y-2.5 w-full min-w-0">
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              <Badge variant="blue" dot={false} className="text-[11px] sm:text-xs max-w-full whitespace-normal sm:whitespace-nowrap text-left leading-snug gap-1.5">
                <Building2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                <span>El-Obour Hospital Laboratory Information System</span>
              </Badge>
              <Badge variant="completed" dot={true} className="text-xs shrink-0">
                LIS Online
              </Badge>
            </div>
            <h1 className="text-xl sm:text-3xl font-bold text-[#0F0F0F] tracking-tight break-words font-arabic">
              معمل مستشفى العبور للتحاليل الطبية
            </h1>
            <p className="text-[#595959] text-sm max-w-2xl leading-relaxed break-words font-arabic">
              المنظومة المخبرية المتكاملة للربط الآلي مع الأجهزة الطبية، طباعة الباركود الحراري، واعتماد النتائج المخبرية الفورية.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link href="/orders/new">
              <Button variant="primary" size="md" className="gap-2">
                <Plus className="w-4 h-4 shrink-0" strokeWidth={2.4} />
                <span>طلب فحص جديد (New Order)</span>
              </Button>
            </Link>
            <Link href="/workstation">
              <Button variant="secondary" size="md" className="gap-2">
                <FlaskConical className="w-4 h-4 shrink-0" strokeWidth={2} />
                <span>محطة العمل (Workstation)</span>
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* ── KPI Metrics Row ── */}
      <StaggerGrid className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StaggerItem>
          <StatCard
            title="Registered Patients / المرضى"
            value={patientCount}
            icon={<Users className="w-6 h-6" strokeWidth={2} />}
            iconBgColor="#ECF0FF"
            iconColor="#2953E8"
            trend={todayPatientsCount > 0 ? { value: `+${todayPatientsCount} today`, isUp: true } : undefined}
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            title="Total Orders / إجمالي الفحوصات"
            value={orderCount}
            icon={<ClipboardList className="w-6 h-6" strokeWidth={2} />}
            iconBgColor="#E8FAFC"
            iconColor="#0E7490"
            trend={
              orderDeltaPct !== null
                ? { value: `${Math.abs(orderDeltaPct)}% vs yest`, isUp: orderDeltaPct >= 0 }
                : todayOrdersCount > 0
                ? { value: `${todayOrdersCount} today`, isUp: true }
                : undefined
            }
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            title="Pending Workstation / قيد التحليل"
            value={pendingResultsCount}
            icon={<Clock className="w-6 h-6" strokeWidth={2} />}
            iconBgColor="#F3EEFF"
            iconColor="#7C3AED"
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            title="Connected Analyzers / الأجهزة المتصلة"
            value={`${onlineAnalyzersCount} / ${analyzers.length}`}
            icon={<Cpu className="w-6 h-6" strokeWidth={2} />}
            iconBgColor={onlineAnalyzersCount > 0 ? '#E2FFE7' : '#F4F4F4'}
            iconColor={onlineAnalyzersCount > 0 ? '#15803D' : '#595959'}
          />
        </StaggerItem>
      </StaggerGrid>

      {/* ── Throughput Activity Curve Chart (SVG) ── */}
      <Card hoverable={false} className="p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-slate-900 text-base tracking-tight">
                Order Intake Flow (Last 24 Hours)
              </h3>
              <Badge variant="blue" dot={false} className="text-[11px] font-mono">
                {last24hOrders.length} Orders
              </Badge>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              معدل تسجيل الطلبات الفعلي خلال آخر 24 ساعة (كل ساعتين)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
              {last24hOrders.length > 0
                ? `Peak: ${bucketCounts[peakIdx]} orders around ${bucketLabels[peakIdx]}`
                : 'No orders in last 24h'}
            </span>
          </div>
        </div>

        {/* Real 24h Order Throughput SVG Chart */}
        <div className="mt-4 pt-2 overflow-x-auto no-scrollbar">
          <div className="min-w-[540px]">
            <div className="relative h-44 w-full">
              <svg
                className="w-full h-full overflow-visible"
                viewBox="0 0 800 160"
                preserveAspectRatio="none"
                role="img"
                aria-label={`Order intake chart showing ${last24hOrders.length} orders over the last 24 hours`}
              >
                <defs>
                  <linearGradient id="curveGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2953E8" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#2953E8" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                <line x1="0" y1="30" x2="800" y2="30" stroke="#E5E7EB" strokeDasharray="4 4" strokeWidth="1" />
                <line x1="0" y1="85" x2="800" y2="85" stroke="#E5E7EB" strokeDasharray="4 4" strokeWidth="1" />
                <line x1="0" y1="140" x2="800" y2="140" stroke="#E5E7EB" strokeWidth="1" />

                <path d={chartAreaPath} fill="url(#curveGradient)" />
                <path
                  d={chartLinePath}
                  fill="none"
                  stroke="#2953E8"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {chartPoints.map((pt, idx) => (
                  <circle
                    key={idx}
                    cx={pt.x}
                    cy={pt.y}
                    r={idx === peakIdx && pt.count > 0 ? 6 : 3.5}
                    fill={idx === peakIdx && pt.count > 0 ? '#09268A' : '#2953E8'}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  >
                    <title>{`${bucketLabels[idx]}: ${pt.count} orders`}</title>
                  </circle>
                ))}
              </svg>
            </div>

            <div className="flex justify-between items-center text-[11px] font-semibold text-slate-600 pt-2 border-t border-slate-100 whitespace-nowrap gap-2">
              {bucketLabels.filter((_, idx) => idx % 2 === 0 || idx === bucketLabels.length - 1).map((label, idx) => (
                <span key={idx}>{label}</span>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* ── Connected Analyzers Live Instruments ── */}
      <Card hoverable={false} className="p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-5 border-b border-slate-100 gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-slate-900 text-base tracking-tight">
                Lab Analyzers &amp; Instruments
              </h3>
              <Badge
                variant={onlineAnalyzersCount > 0 ? 'completed' : 'neutral'}
                dot={true}
                className="text-[11px] font-mono"
              >
                {onlineAnalyzersCount} Active / {analyzers.length} Configured
              </Badge>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              الحالة الفعلية للأجهزة المخبرية المسجلة بقاعدة البيانات وجسر الاتصال
            </p>
          </div>
          <Link href="/analyzers">
            <Button variant="ghost" size="sm" className="text-blue-700 hover:text-blue-900">
              <span>View All Interfaces</span>
            </Button>
          </Link>
        </div>

        {analyzers.length === 0 ? (
          <div className="text-center py-10 text-slate-600 text-sm">
            No analyzer devices configured yet.{' '}
            <Link href="/analyzers" className="text-[#2953E8] font-semibold underline">
              Add an analyzer
            </Link>
          </div>
        ) : (
          <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-5">
            {analyzers.map((a) => (
              <StaggerItem key={a.id}>
                <Card
                  hoverable={true}
                  className="p-4 rounded-2xl border border-slate-200/80 hover:border-blue-300 flex flex-col justify-between group h-full"
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="min-w-0 flex-1">
                      <h4 className="font-bold text-sm text-slate-900 group-hover:text-blue-700 transition-colors leading-snug">
                        {a.name}
                      </h4>
                      <p className="text-xs text-slate-600 font-medium capitalize">{a.type}</p>
                    </div>
                    <Badge
                      variant={a.isOnline ? 'completed' : a.isError ? 'critical' : 'neutral'}
                      dot={true}
                      className="text-[10px] shrink-0 whitespace-nowrap"
                    >
                      {a.status}
                    </Badge>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono text-slate-600 truncate">{a.ip}</span>
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 font-medium border border-blue-100 truncate max-w-[160px]" title={a.lastMsg}>
                      {a.lastMsg}
                    </span>
                  </div>
                </Card>
              </StaggerItem>
            ))}
          </StaggerGrid>
        )}
      </Card>

      {/* ── Recent Patient Orders Table ── */}
      <Card hoverable={false} className="p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-5 border-b border-slate-100 gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-slate-900 text-base tracking-tight">
                Recent Patient Orders
              </h3>
              <Badge variant="neutral" dot={false} className="text-[11px] font-mono">
                {recentOrders.length} Recent
              </Badge>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              آخر طلبات الفحص المسجلة بالمختبر ومتابعة حالة النتائج والباركود
            </p>
          </div>
          <Link href="/workstation">
            <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-800">
              <span>Open Workstation Queue</span>
              <span>→</span>
            </Button>
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="text-center py-14 text-slate-400 space-y-3">
            <p className="text-sm">No orders registered yet (لا توجد طلبات مسجلة).</p>
            <Link href="/orders/new">
              <Button variant="primary" size="sm">
                Create First Order
              </Button>
            </Link>
          </div>
        ) : (
          <>
            {/* Dedicated Mobile & Tablet Recent Orders Card List (< xl) */}
            <div className="xl:hidden grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
              {recentOrders.map((ord) => {
                const isCompleted = ord.status === 'completed' || ord.status === 'verified';
                const groupBadges = getOrderGroupBadges(ord.orderTests);
                const visibleBadges = groupBadges.slice(0, 3);
                const extraBadges = groupBadges.slice(3);
                return (
                  <div
                    key={ord.id}
                    className="rounded-2xl bg-white/85 border border-slate-200/80 p-3.5 space-y-2.5 shadow-2xs flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-blue-600 text-xs whitespace-nowrap">
                          {ord.orderNumber}
                        </span>
                        <Badge
                          variant={isCompleted ? 'completed' : 'pending'}
                          dot={true}
                          className="text-[11px] capitalize shrink-0"
                        >
                          {ord.status}
                        </Badge>
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 text-sm truncate">
                          {ord.patient.nameAr || ord.patient.name}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {ord.patient.nameAr ? `${ord.patient.name} • ` : ''}
                          {getPatientAgeDisplayEn(ord.patient, true)} • {ord.patient.gender}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {visibleBadges.map((b) => (
                          <span
                            key={b.code}
                            title={b.count > 1 ? `${b.fullName} (${b.count})` : b.fullName}
                            className="inline-flex items-center text-[10px] bg-[#F4F6FC] text-[#334155] border border-[#E6EAF5] px-2 py-0.5 rounded-full font-semibold whitespace-nowrap"
                          >
                            {b.label}
                          </span>
                        ))}
                        {extraBadges.length > 0 && (
                          <span
                            title={extraBadges.map((b) => b.fullName).join(', ')}
                            className="inline-flex items-center text-[10px] bg-[#EEF2FF] text-[#2953E8] px-2 py-0.5 rounded-full font-bold whitespace-nowrap"
                          >
                            +{extraBadges.length}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      <Link href={`/workstation/${ord.id}`} className="w-full">
                        <Button variant="primary" size="sm" className="w-full py-2 text-[11px]">
                          النتائج
                        </Button>
                      </Link>
                      <Link href={`/reports/${ord.id}`} className="w-full">
                        <Button variant="secondary" size="sm" className="w-full py-2 text-[11px]">
                          التقرير
                        </Button>
                      </Link>
                      <Link href={`/barcode/${ord.id}`} className="w-full">
                        <Button variant="secondary" size="sm" className="w-full py-2 text-[11px] text-slate-600">
                          الباركود
                        </Button>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table (xl+) */}
            <div className="hidden xl:block overflow-x-auto mt-4">
              <table className="w-full min-w-[820px] text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-400">
                    <th className="py-3 px-3 whitespace-nowrap">Order #</th>
                    <th className="py-3 px-3 min-w-[180px]">Patient Name / المريض</th>
                    <th className="py-3 px-3 whitespace-nowrap">Age / Gender</th>
                    <th className="py-3 px-3 min-w-[200px]">Requested Tests</th>
                    <th className="py-3 px-3 whitespace-nowrap">Status</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentOrders.map((ord) => {
                    const isCompleted = ord.status === 'completed' || ord.status === 'verified';
                    const groupBadges = getOrderGroupBadges(ord.orderTests);
                    const visibleBadges = groupBadges.slice(0, 4);
                    const extraBadges = groupBadges.slice(4);
                    return (
                      <tr
                        key={ord.id}
                        className="hover:bg-slate-50/80 transition-colors group"
                      >
                        <td className="py-3 px-3 font-mono font-bold text-blue-600 text-xs whitespace-nowrap">
                          {ord.orderNumber}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors text-sm">
                            {ord.patient.name}
                          </div>
                          {ord.patient.nameAr && (
                            <div className="text-xs text-slate-500 font-arabic mt-0.5">
                              {ord.patient.nameAr}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-slate-500 text-xs whitespace-nowrap">
                          {getPatientAgeDisplayEn(ord.patient, true)} • {ord.patient.gender}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex flex-wrap items-center gap-1.5 max-w-[360px]">
                            {visibleBadges.map((b) => (
                              <span
                                key={b.code}
                                className="inline-flex items-center text-[11px] bg-[#F4F6FC] text-[#334155] border border-[#E6EAF5] px-2.5 py-0.5 rounded-full font-semibold whitespace-nowrap"
                                title={b.count > 1 ? `${b.fullName} (${b.count})` : b.fullName}
                              >
                                {b.label}
                              </span>
                            ))}
                            {extraBadges.length > 0 && (
                              <span
                                className="inline-flex items-center text-[11px] bg-[#EEF2FF] text-[#2953E8] px-2 py-0.5 rounded-full font-bold whitespace-nowrap cursor-help"
                                title={extraBadges.map((b) => b.fullName).join(', ')}
                              >
                                +{extraBadges.length}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <Badge
                            variant={isCompleted ? 'completed' : 'pending'}
                            dot={true}
                            className="text-xs capitalize"
                          >
                            {ord.status}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Link href={`/workstation/${ord.id}`}>
                              <Button variant="primary" size="sm" className="py-1 px-3">
                                Enter Results
                              </Button>
                            </Link>
                            <Link href={`/reports/${ord.id}`}>
                              <Button variant="secondary" size="sm" className="py-1 px-2.5">
                                Report
                              </Button>
                            </Link>
                            <Link href={`/barcode/${ord.id}`}>
                              <Button variant="secondary" size="sm" className="py-1 px-2.5 text-slate-500">
                                Barcode
                              </Button>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
