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
import { ensureBridgeBootedOnce } from '@/lib/analyzerBridge';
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
  const [patientCount, orderCount, pendingResultsCount, recentOrders] = await Promise.all([
    prisma.patient.count(),
    prisma.order.count(),
    prisma.orderTest.count({
      where: { status: { in: ['pending', 'in_progress'] } },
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
  ]);

  const analyzers = [
    { name: 'Cobas c311', type: 'Clinical Chemistry', status: 'Online', ip: '192.168.1.101', port: 5100, lastMsg: 'Idle / Ready' },
    { name: 'Cobas e411', type: 'Immunoassay / Hormones', status: 'Online', ip: '192.168.1.102', port: 5100, lastMsg: 'Rack loaded' },
    { name: 'Sysmex XN-550', type: '5-Part Diff Hematology', status: 'Online', ip: '192.168.1.103', port: 5150, lastMsg: 'Ready for aspiration' },
    { name: 'Celltac G MEK-9100', type: 'Automated Hematology', status: 'Connected', ip: 'COM 1 (RS-232)', port: '9600-8-N-1', lastMsg: 'Standby' },
    { name: 'Tosoh HbA1c HPLC', type: 'Glycated Hemoglobin', status: 'Online', ip: 'COM 3 (RS-232)', port: '9600-8-N-1', lastMsg: 'Column 37°C' },
    { name: 'GEM Premier', type: 'Blood Gas (ABG)', status: 'Online', ip: '192.168.1.105', port: 5200, lastMsg: 'Cartridge QC OK' },
  ];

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
              معمل مستشفي العبور للتحاليل الطبية
            </h1>
            <p className="text-[#858585] text-sm max-w-2xl leading-relaxed break-words font-arabic">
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
            trend={{ value: '12%', isUp: true }}
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            title="Total Orders / إجمالي الفحوصات"
            value={orderCount}
            icon={<ClipboardList className="w-6 h-6" strokeWidth={2} />}
            iconBgColor="#E8FAFC"
            iconColor="#29D1E8"
            trend={{ value: '8%', isUp: true }}
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            title="Pending Workstation / قيد التحليل"
            value={pendingResultsCount}
            icon={<Clock className="w-6 h-6" strokeWidth={2} />}
            iconBgColor="#F3EEFF"
            iconColor="#9F65FF"
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            title="Connected Analyzers / الأجهزة المتصلة"
            value="6 / 6"
            icon={<Cpu className="w-6 h-6" strokeWidth={2} />}
            iconBgColor="#E2FFE7"
            iconColor="#379941"
            trend={{ value: '100%', isUp: true }}
          />
        </StaggerItem>
      </StaggerGrid>

      {/* ── Throughput Activity Curve Chart (SVG) ── */}
      <Card hoverable={false} className="p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-slate-900 text-base tracking-tight">
                Specimen Throughput & Hourly Assay Flow
              </h3>
              <Badge variant="blue" dot={false} className="text-[11px] font-mono">
                Live Telemetry
              </Badge>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              معدل استلام ومعالجة العينات بالساعة على مدار اليوم
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Peak: 84 tests/hr at 11:30 AM
            </span>
          </div>
        </div>

        {/* Smooth SVG Bezier Throughput Chart */}
        <div className="mt-4 pt-2 overflow-x-auto no-scrollbar">
          <div className="min-w-[540px]">
            <div className="relative h-44 w-full">
            <svg className="w-full h-full overflow-visible" viewBox="0 0 800 160" preserveAspectRatio="none">
              <defs>
                <linearGradient id="curveGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2953E8" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#2953E8" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#29D1E8" />
                  <stop offset="50%" stopColor="#2953E8" />
                  <stop offset="100%" stopColor="#54D969" />
                </linearGradient>
              </defs>

              {/* Horizontal Reference Lines */}
              <line x1="0" y1="30" x2="800" y2="30" stroke="#F0F0F0" strokeDasharray="4 4" strokeWidth="1" />
              <line x1="0" y1="75" x2="800" y2="75" stroke="#F0F0F0" strokeDasharray="4 4" strokeWidth="1" />
              <line x1="0" y1="120" x2="800" y2="120" stroke="#F0F0F0" strokeDasharray="4 4" strokeWidth="1" />

              {/* Shaded Area */}
              <path
                d="M 0,140 Q 100,120 200,80 T 400,30 T 600,60 T 800,90 L 800,160 L 0,160 Z"
                fill="url(#curveGradient)"
              />

              {/* Smooth Throughput Line */}
              <path
                d="M 0,140 Q 100,120 200,80 T 400,30 T 600,60 T 800,90"
                fill="none"
                stroke="url(#lineGradient)"
                strokeWidth="4"
                strokeLinecap="round"
              />

              {/* Key Data Points */}
              <circle cx="200" cy="80" r="6" fill="#2953E8" stroke="#FFFFFF" strokeWidth="3" />
              <circle cx="400" cy="30" r="7" fill="#09268A" stroke="#FFFFFF" strokeWidth="3" />
              <circle cx="600" cy="60" r="6" fill="#54D969" stroke="#FFFFFF" strokeWidth="3" />
            </svg>
          </div>

            {/* Time Axis Labels */}
            <div className="flex justify-between items-center text-[11px] font-semibold text-slate-400 pt-2 border-t border-slate-100 whitespace-nowrap gap-2">
              <span>08:00 AM</span>
              <span>10:00 AM</span>
              <span>12:00 PM (Peak)</span>
              <span>02:00 PM</span>
              <span>04:00 PM</span>
              <span>06:00 PM</span>
              <span>08:00 PM</span>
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
                Lab Analyzers & Instruments
              </h3>
              <Badge variant="completed" dot={true} className="text-[11px] font-mono">
                6 Active
              </Badge>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              الأجهزة المخبرية المربوطة بمعمل مستشفي العبور (Real-time LIS Interface)
            </p>
          </div>
          <Link href="/analyzers">
            <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-800">
              <span>View All Interfaces</span>
              <span>→</span>
            </Button>
          </Link>
        </div>

        <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-5">
          {analyzers.map((a) => (
            <StaggerItem key={a.name}>
              <Card
                hoverable={true}
                className="p-4 rounded-2xl border border-slate-200/80 hover:border-blue-300 flex flex-col justify-between group h-full"
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="min-w-0 flex-1">
                    <h4 className="font-bold text-sm text-slate-900 group-hover:text-blue-600 transition-colors leading-snug">
                      {a.name}
                    </h4>
                    <p className="text-xs text-slate-500 font-medium">{a.type}</p>
                  </div>
                  <Badge variant="completed" dot={true} className="text-[10px] shrink-0 whitespace-nowrap">
                    {a.status}
                  </Badge>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                  <span className="font-mono text-slate-500">{a.ip}</span>
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-medium border border-blue-100">
                    {a.lastMsg}
                  </span>
                </div>
              </Card>
            </StaggerItem>
          ))}
        </StaggerGrid>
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
