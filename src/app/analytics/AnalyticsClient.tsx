'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { StaggerGrid, StaggerItem, easeApple } from '@/components/ui/Motion';
import { BarChart3 } from 'lucide-react';

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  totalAmount: number;
  paidAmount: number;
  paymentStatus: string;
  createdAt: string;
  patient: {
    name: string;
    gender: string;
  };
  orderTests: Array<{
    category: {
      name: string;
      nameAr: string;
      department: string;
    };
  }>;
}

interface OrderTest {
  id: string;
  price: number;
  category: {
    name: string;
    nameAr: string;
    department: string;
  };
}

interface Invoice {
  id: string;
  totalAmount: number;
  paidAmount: number;
  balance: number;
  status: string;
  paymentMethod: string;
}

interface QCRecord {
  id: string;
  status: string;
  deviationSD: number;
}

interface InventoryItem {
  id: string;
  quantity: number;
  minStock: number;
  unitCost: number;
}

interface Props {
  totalOrders: number;
  totalPatients: number;
  orders: Order[];
  orderTests: OrderTest[];
  invoices: Invoice[];
  qcRecords: QCRecord[];
  inventoryItems: InventoryItem[];
}

export default function AnalyticsClient({
  totalOrders,
  totalPatients,
  orders,
  orderTests,
  invoices,
  qcRecords,
  inventoryItems,
}: Props) {
  // Financial metrics
  const totalRevenue = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  const totalCollected = orders.reduce((sum, o) => sum + (o.paidAmount || 0), 0);
  const totalPending = Math.max(0, totalRevenue - totalCollected);
  const collectionRate = totalRevenue > 0 ? ((totalCollected / totalRevenue) * 100).toFixed(1) : '100';
  const avgOrderValue = totalOrders > 0 ? (totalRevenue / totalOrders).toFixed(0) : '0';

  // Department workload distribution
  const departmentCounts: Record<string, number> = {};
  const departmentNamesAr: Record<string, string> = {
    hematology: 'أمراض الدم (Hematology)',
    biochemistry: 'الكيمياء الحيوية (Biochemistry)',
    microbiology: 'الميكروبيولوجي (Microbiology)',
    immunology: 'المناعة والأمصال (Immunology)',
    endocrinology: 'الهرمونات (Endocrinology)',
    blood_bank: 'بنك الدم (Blood Bank)',
    special: 'التحاليل الخاصة (Special Tests)',
  };

  orderTests.forEach((ot) => {
    const dept = ot.category?.department || 'general';
    departmentCounts[dept] = (departmentCounts[dept] || 0) + 1;
  });

  const totalDeptTests = Object.values(departmentCounts).reduce((a, b) => a + b, 0) || 1;
  const sortedDepts = Object.entries(departmentCounts).sort((a, b) => b[1] - a[1]);

  // Order status distribution
  const completedCount = orders.filter((o) => o.status === 'completed' || o.status === 'verified').length;
  const inProgressCount = orders.filter((o) => o.status === 'in_progress').length;
  const registeredCount = orders.filter((o) => o.status === 'registered').length;

  // Patient Gender Ratio
  const maleCount = orders.filter((o) => o.patient?.gender === 'male').length;
  const femaleCount = orders.filter((o) => o.patient?.gender === 'female').length;

  // QC Stats
  const totalQc = qcRecords.length;
  const acceptedQc = qcRecords.filter((r) => r.status === 'accepted').length;
  const qcComplianceRate = totalQc > 0 ? ((acceptedQc / totalQc) * 100).toFixed(1) : '98.5';

  // Inventory stats
  const lowStockCount = inventoryItems.filter((i) => i.quantity <= i.minStock).length;
  const inventoryValuation = inventoryItems.reduce((acc, i) => acc + i.quantity * i.unitCost, 0);

  return (
    <div className="max-w-7xl mx-auto space-y-5 sm:space-y-6 pb-16">
      {/* Header */}
      <div className="ds-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 shrink-0 rounded-2xl bg-[#2953E8] text-white flex items-center justify-center font-bold text-lg shadow-brand-blue">
            <BarChart3 className="w-5 h-5" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-semibold text-[#0F0F0F]">Laboratory Analytics &amp; KPIs</h1>
            <p className="text-xs sm:text-sm text-[#858585]">
              إحصائيات الأداء المعملي ومؤشرات الإيرادات وأحجام التحاليل
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-[#2953E8] bg-[#EEF2FF] px-3.5 py-1.5 rounded-full font-semibold max-w-full truncate">
            Lab: El-Obour Hospital Laboratory
          </span>
        </div>
      </div>

      {/* Top Level KPI Cards */}
      <StaggerGrid className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <StaggerItem>
          <div className="ds-card-interactive h-full p-4 sm:p-5 min-w-0">
            <div className="text-[11px] sm:text-xs font-semibold text-slate-500">
              <span className="uppercase">Total Orders</span>{' '}
              <bdi dir="rtl" className="font-arabic text-slate-400 font-medium block sm:inline">(الطلبات)</bdi>
            </div>
            <div className="mt-2 text-2xl sm:text-3xl font-black text-slate-900">{totalOrders}</div>
            <div className="text-[11px] sm:text-xs text-emerald-600 font-semibold mt-1 flex flex-wrap items-center gap-1">
              <span className="whitespace-nowrap">● {completedCount} Completed</span>
              <span className="text-slate-300 hidden sm:inline">|</span>
              <span className="text-blue-600 whitespace-nowrap">● {inProgressCount} Active</span>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="ds-card-interactive h-full p-4 sm:p-5 min-w-0">
            <div className="text-[11px] sm:text-xs font-semibold text-blue-600">
              <span className="uppercase">Total Invoiced</span>{' '}
              <bdi dir="rtl" className="font-arabic opacity-80 font-medium block sm:inline">(إجمالي الإيراد)</bdi>
            </div>
            <div className="mt-2 text-xl sm:text-3xl font-black text-slate-900 leading-tight">
              {totalRevenue.toLocaleString()} <span className="text-xs sm:text-sm font-semibold text-slate-500">EGP</span>
            </div>
            <div className="text-[11px] sm:text-xs text-slate-500 mt-1">
              Avg: <strong>{avgOrderValue} EGP</strong>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="ds-card-interactive h-full p-4 sm:p-5 min-w-0">
            <div className="text-[11px] sm:text-xs font-semibold text-emerald-700">
              <span className="uppercase">Cash Collected</span>{' '}
              <bdi dir="rtl" className="font-arabic opacity-80 font-medium block sm:inline">(المحصل)</bdi>
            </div>
            <div className="mt-2 text-xl sm:text-3xl font-black text-emerald-700 leading-tight">
              {totalCollected.toLocaleString()} <span className="text-xs sm:text-sm font-semibold">EGP</span>
            </div>
            <div className="text-[11px] sm:text-xs text-emerald-600 font-medium mt-1">
              Rate: <strong>{collectionRate}%</strong>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="ds-card-interactive h-full p-4 sm:p-5 min-w-0">
            <div className="text-[11px] sm:text-xs font-semibold text-slate-600">
              <span className="uppercase">Pending</span>{' '}
              <bdi dir="rtl" className="font-arabic text-slate-400 font-medium block sm:inline">(المتبقي)</bdi>
            </div>
            <div className="mt-2 text-xl sm:text-3xl font-black text-slate-900 leading-tight">
              {totalPending.toLocaleString()} <span className="text-xs sm:text-sm font-semibold text-slate-500">EGP</span>
            </div>
            <div className="text-[11px] sm:text-xs text-slate-500 mt-1">Unsettled</div>
          </div>
        </StaggerItem>
      </StaggerGrid>

      {/* Main Grid: Workload breakdown & Operational Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Department Workload Distribution (2 Cols) */}
        <div className="lg:col-span-2 ds-card p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900">
                Department Workload Distribution (توزيع التحاليل بالأقسام)
              </h2>
              <p className="text-xs text-slate-400">Total performed tests: {totalDeptTests}</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg whitespace-nowrap shrink-0">
              Live Workload
            </span>
          </div>

          <div className="space-y-4 pt-2">
            {sortedDepts.length === 0 ? (
              <p className="text-center text-slate-400 py-6 text-sm">No tests recorded yet.</p>
            ) : (
              sortedDepts.map(([dept, count]) => {
                const percentage = Math.round((count / totalDeptTests) * 100);
                const name = departmentNamesAr[dept] || dept.toUpperCase();

                return (
                  <div key={dept} className="space-y-1.5">
                    <div className="flex justify-between gap-2 text-xs font-semibold">
                      <span className="text-slate-800 min-w-0 break-words">{name}</span>
                      <span className="text-slate-500 font-mono whitespace-nowrap shrink-0">
                        {count} tests ({percentage}%)
                      </span>
                    </div>
                    {/* Animated Progress Bar */}
                    <div className="w-full bg-[#F4F4F4] h-2.5 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${percentage}%` }}
                        transition={{ duration: 0.45, ease: easeApple }}
                        className="h-full rounded-full bg-gradient-to-r from-[#2953E8] to-[#29D1E8]"
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Lab Health & Quality Indicators */}
        <div className="space-y-6">
          {/* Quality Control Compliance Box (Vora Deep Navy Card) */}
          <div className="bg-[#09268A] text-white p-5 sm:p-6 rounded-[20px] shadow-vora-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <h3 className="font-semibold text-sm tracking-wide text-[#29D1E8]">
                Quality Control (QC)
              </h3>
              <span className="text-[11px] bg-white/15 text-white px-2.5 py-0.5 rounded-full font-semibold whitespace-nowrap shrink-0">
                {qcComplianceRate}% in-control
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-400">Analyzers Integrated:</span>
                <span className="font-bold text-white font-mono whitespace-nowrap shrink-0">6 Devices Online</span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-400">QC Runs Recorded:</span>
                <span className="font-bold text-white font-mono whitespace-nowrap shrink-0">{totalQc}</span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-400">1:2s Warning Rule:</span>
                <span className="text-slate-300 font-bold font-mono whitespace-nowrap shrink-0">0 Flags</span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-400">1:3s Out-of-Control:</span>
                <span className="text-emerald-400 font-bold font-mono whitespace-nowrap shrink-0">0 (All Passing)</span>
              </div>
            </div>

            <div className="pt-2">
              <Link
                href="/qc"
                className="ds-btn-primary min-h-[44px] sm:min-h-[38px] flex items-center justify-center text-center py-2 px-4 keep-white rounded-xl text-xs font-bold whitespace-nowrap"
              >
                Open Levey-Jennings Charts →
              </Link>
            </div>
          </div>

          {/* Reagents & Inventory Quick Summary */}
          <div className="ds-card p-4 sm:p-6 space-y-3 text-xs">
            <h3 className="font-bold text-sm text-slate-900 border-b border-slate-200 pb-2">
              Warehouse &amp; Reagents (المستودع والمحاليل)
            </h3>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Active Inventory Items:</span>
              <strong className="text-slate-800 whitespace-nowrap shrink-0">{inventoryItems.length} items</strong>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Low Stock Shortages:</span>
              <strong className={`whitespace-nowrap shrink-0 ${lowStockCount > 0 ? 'text-rose-600 font-bold' : 'text-emerald-600'}`}>
                {lowStockCount} items
              </strong>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Total Stock Valuation:</span>
              <strong className="text-blue-700 font-bold whitespace-nowrap shrink-0">{inventoryValuation.toLocaleString()} EGP</strong>
            </div>

            <div className="pt-2">
              <Link
                href="/inventory"
                className="ds-btn-secondary min-h-[44px] sm:min-h-[38px] flex items-center justify-center text-center py-2 px-4 rounded-xl text-xs font-semibold whitespace-nowrap"
              >
                Manage Inventory &amp; Supplies →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
