'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { LayoutGroup, motion } from 'framer-motion';
import {
  ClipboardList,
  FlaskConical,
  Pencil,
  Printer,
  TrendingUp,
} from 'lucide-react';
import { MotionModal, springBouncy, springSmooth } from '@/components/ui/Motion';

interface ReferenceRange {
  lowValue?: number | null;
  highValue?: number | null;
  displayText: string;
}

interface TestDefinition {
  id: string;
  name: string;
  nameAr?: string | null;
  code: string;
  unit?: string | null;
  referenceRanges: ReferenceRange[];
  category: {
    id: string;
    code: string;
    name: string;
    nameAr: string;
  };
}

interface TestResult {
  id: string;
  resultValue: string;
  numericValue?: number | null;
  flag: string;
  comment?: string | null;
  testDefinition: TestDefinition;
  enteredAt: string;
}

interface Order {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: string;
  priority: string;
  totalAmount: number;
  paidAmount: number;
  paymentStatus: string;
  orderTests: Array<{
    category: {
      name: string;
      nameAr: string;
    };
  }>;
  testResults: TestResult[];
  cultureResults: Array<{
    id: string;
    specimenType: string;
    organism: string;
    colonyCount?: string | null;
    sensitivitiesJson: string;
  }>;
}

interface Patient {
  id: string;
  patientCode: string;
  name: string;
  nameAr?: string | null;
  ageYears?: number | null;
  gender: string;
  phone?: string | null;
  nationalId?: string | null;
  insuranceNumber?: string | null;
  department?: string | null;
  bloodGroup?: string | null;
  address?: string | null;
  notes?: string | null;
  createdAt: string;
  orders: Order[];
}

export default function PatientHistoryClient({ patient: initialPatient }: { patient: Patient }) {
  const [patient, setPatient] = useState<Patient>(initialPatient);
  const [activeTab, setActiveTab] = useState<'trends' | 'timeline' | 'cultures'>('trends');

  // Edit Patient State
  const [showEditModal, setShowEditModal] = useState(false);
  const [editDept, setEditDept] = useState(patient.department || '');
  const [editInsurance, setEditInsurance] = useState(patient.insuranceNumber || '');
  const [editPhone, setEditPhone] = useState(patient.phone || '');
  const [editNotes, setEditNotes] = useState(patient.notes || '');
  const [savingPatient, setSavingPatient] = useState(false);

  const handleSavePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPatient(true);
    try {
      const res = await fetch(`/api/patients/${patient.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          department: editDept.trim() || null,
          insuranceNumber: editInsurance.trim() || null,
          phone: editPhone.trim() || null,
          notes: editNotes.trim() || null,
        }),
      });
      if (res.ok) {
        const updated = await res.json();
        setPatient((prev) => ({ ...prev, ...updated }));
        setShowEditModal(false);
      } else {
        alert('Failed to update patient');
      }
    } catch (e) {
      console.error(e);
      alert('Network error');
    } finally {
      setSavingPatient(false);
    }
  };

  // Extract all distinct numeric tests across all patient orders
  const testMap = new Map<string, { code: string; name: string; nameAr?: string | null; unit?: string }>();
  patient.orders.forEach((order) => {
    order.testResults.forEach((res) => {
      const def = res.testDefinition;
      if (def && !testMap.has(def.code)) {
        testMap.set(def.code, {
          code: def.code,
          name: def.name,
          nameAr: def.nameAr,
          unit: def.unit || undefined,
        });
      }
    });
  });

  const availableTests = Array.from(testMap.values());
  const [selectedTestCode, setSelectedTestCode] = useState<string>(
    availableTests[0]?.code || ''
  );

  // Financial calculations
  const totalOrders = patient.orders.length;
  const totalSpent = patient.orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  const totalPaid = patient.orders.reduce((sum, o) => sum + (o.paidAmount || 0), 0);
  const balance = Math.max(0, totalSpent - totalPaid);

  // Build trend points for selected test
  // Orders sorted chronologically (oldest to newest for trend)
  const chronologicalOrders = [...patient.orders].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  const trendPoints: Array<{
    date: string;
    displayDate: string;
    orderNumber: string;
    value: number;
    rawText: string;
    flag: string;
    low?: number;
    high?: number;
  }> = [];

  chronologicalOrders.forEach((order) => {
    const match = order.testResults.find((r) => r.testDefinition?.code === selectedTestCode);
    if (match) {
      const num = parseFloat(match.resultValue);
      if (!isNaN(num)) {
        const range = match.testDefinition?.referenceRanges?.[0];
        trendPoints.push({
          date: order.createdAt,
          displayDate: new Date(order.createdAt).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }),
          orderNumber: order.orderNumber,
          value: num,
          rawText: match.resultValue,
          flag: match.flag || 'normal',
          low: range?.lowValue ?? undefined,
          high: range?.highValue ?? undefined,
        });
      }
    }
  });

  // Calculate SVG dimensions for trend chart
  const chartWidth = 650;
  const chartHeight = 220;
  const pad = 40;

  const minVal = trendPoints.length > 0 ? Math.min(...trendPoints.map((p) => p.value), trendPoints[0].low ?? 0) * 0.85 : 0;
  const maxVal = trendPoints.length > 0 ? Math.max(...trendPoints.map((p) => p.value), trendPoints[0].high ?? 100) * 1.15 : 100;
  const valRange = maxVal - minVal || 1;

  const getX = (idx: number) => {
    if (trendPoints.length === 1) return chartWidth / 2;
    return pad + (idx / (trendPoints.length - 1)) * (chartWidth - 2 * pad);
  };

  const getY = (val: number) => {
    return chartHeight - pad - ((val - minVal) / valRange) * (chartHeight - 2 * pad);
  };

  const selectedTestMeta = availableTests.find((t) => t.code === selectedTestCode);

  return (
    <div className="max-w-7xl mx-auto space-y-5 sm:space-y-6 pb-16">
      {/* Top Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <Link
          href="/patients"
          className="min-h-[38px] text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1 transition self-start"
        >
          ← Back to Patients Reception (العودة للمرضى)
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <motion.button
            type="button"
            whileHover={{ scale: 1.03, y: -1 }}
            whileTap={{ scale: 0.95 }}
            transition={springBouncy}
            onClick={() => setShowEditModal(true)}
            className="min-h-[42px] sm:min-h-[36px] px-3.5 py-2 sm:py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Pencil className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span>تعديل المريض / نقل لقسم</span>
          </motion.button>
          <motion.button
            type="button"
            whileHover={{ scale: 1.03, y: -1 }}
            whileTap={{ scale: 0.95 }}
            transition={springBouncy}
            onClick={() => window.print()}
            className="min-h-[42px] sm:min-h-[36px] px-3.5 py-2 sm:py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span>Print Cumulative Record</span>
          </motion.button>
          <motion.div
            whileHover={{ scale: 1.03, y: -1 }}
            whileTap={{ scale: 0.95 }}
            transition={springBouncy}
          >
            <Link
              href={`/orders/new?patientId=${patient.id}`}
              className="min-h-[42px] sm:min-h-[36px] inline-flex items-center px-4 py-2 sm:py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-lg shadow transition-colors whitespace-nowrap"
            >
              + New Order for Patient
            </Link>
          </motion.div>
        </div>
      </div>

      {/* Patient Demographic Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 rounded-2xl bg-teal-600 text-white flex items-center justify-center font-black text-xl sm:text-2xl shadow-sm">
              {patient.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 break-words">{patient.name}</h1>
                {patient.bloodGroup && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-red-100 text-red-700 border border-red-200 whitespace-nowrap shrink-0">
                    {patient.bloodGroup}
                  </span>
                )}
              </div>
              {patient.nameAr && (
                <div className="text-sm font-semibold text-slate-500 font-arabic mt-0.5 break-words">
                  {patient.nameAr}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs text-slate-600">
            <div>
              <span className="text-slate-400 block uppercase text-[10px] font-semibold">Patient Code</span>
              <strong className="font-mono text-sm text-teal-700">{patient.patientCode}</strong>
            </div>
            <div>
              <span className="text-slate-400 block uppercase text-[10px] font-semibold">Age / Gender</span>
              <strong className="text-slate-800 text-sm">
                {patient.ageYears ? `${patient.ageYears} yrs` : '—'} •{' '}
                <span className="capitalize">{patient.gender}</span>
              </strong>
            </div>
            <div>
              <span className="text-slate-400 block uppercase text-[10px] font-semibold">Phone</span>
              <strong className="text-slate-800 text-sm">{patient.phone || '—'}</strong>
            </div>
          </div>
        </div>

        {/* Additional Details & Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs text-slate-600 pt-1">
          <div>
            <span className="text-slate-400 block">Department / القسم:</span>
            <span className="font-semibold text-teal-700">{patient.department || '—'}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Insurance No / التأمين:</span>
            <span className="font-mono text-amber-700">{patient.insuranceNumber || '—'}</span>
          </div>
          <div>
            <span className="text-slate-400 block">National ID / الرقم القومي:</span>
            <span className="font-mono">{patient.nationalId || '—'}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Clinical Notes:</span>
            <span className="italic text-slate-700">{patient.notes || 'No general allergies or chronic conditions noted.'}</span>
          </div>
        </div>
      </div>

      {/* Patient Stats KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-semibold text-slate-500 uppercase">Total Visits (الزيارات)</div>
          <div className="mt-1 text-xl sm:text-2xl font-black text-slate-900">{totalOrders}</div>
          <div className="text-xs text-slate-400 mt-1">Orders Processed</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-semibold text-teal-700 uppercase">Total Invoiced (المطلوب)</div>
          <div className="mt-1 text-xl sm:text-2xl font-black text-teal-800">{totalSpent} EGP</div>
          <div className="text-xs text-slate-400 mt-1">Total lab revenue</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-semibold text-emerald-700 uppercase">Paid (المسدد)</div>
          <div className="mt-1 text-xl sm:text-2xl font-black text-emerald-700">{totalPaid} EGP</div>
          <div className="text-xs text-emerald-600 mt-1">Cashier settled</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-semibold text-amber-700 uppercase">Pending Balance (المتبقي)</div>
          <div className="mt-1 text-xl sm:text-2xl font-black text-amber-600">{balance} EGP</div>
          <div className="text-xs text-slate-400 mt-1">{balance === 0 ? 'Fully settled' : 'Unpaid balance'}</div>
        </div>
      </div>

      {/* Interactive Tabs */}
      <LayoutGroup id="patient-history-tabs">
        <div className="flex overflow-x-auto no-scrollbar border-b border-slate-200 gap-5 sm:gap-6 no-print">
          {[
            { id: 'trends' as const, Icon: TrendingUp, label: 'Cumulative Trends & Progression (تتبع تطور التحاليل)' },
            { id: 'timeline' as const, Icon: ClipboardList, label: 'Order Timeline & Reports (سجل الطلبات والتقارير)' },
            { id: 'cultures' as const, Icon: FlaskConical, label: 'Microbiology & Cultures (المزارع المعزولة)' },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            const TabIcon = tab.Icon;
            return (
              <motion.button
                key={tab.id}
                type="button"
                whileTap={{ scale: 0.97 }}
                transition={springBouncy}
                onClick={() => setActiveTab(tab.id)}
                className={`relative min-h-[44px] pb-3 font-semibold text-xs sm:text-sm transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
                  isActive ? 'text-teal-700' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <TabIcon className="w-4 h-4 shrink-0" strokeWidth={2} />
                <span>{tab.label}</span>
                {isActive && (
                  <motion.span
                    layoutId="patient-history-tab-indicator"
                    transition={springSmooth}
                    className="absolute bottom-0 inset-x-0 h-0.5 bg-teal-600 rounded-full"
                  />
                )}
              </motion.button>
            );
          })}
        </div>
      </LayoutGroup>

      {/* TAB 1: CUMULATIVE TRENDS */}
      {activeTab === 'trends' && (
        <div className="space-y-6">
          {availableTests.length === 0 ? (
            <div className="bg-white p-12 text-center text-slate-400 rounded-xl border border-slate-200">
              No laboratory results recorded yet for this patient.
            </div>
          ) : (
            <>
              {/* Test Selector Toolbar */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 min-w-0 flex-1">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wide shrink-0">
                    Select Analyte:
                  </label>
                  <select
                    value={selectedTestCode}
                    onChange={(e) => setSelectedTestCode(e.target.value)}
                    className="w-full sm:w-auto sm:min-w-[260px] max-w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 sm:py-1.5 border border-slate-300 rounded-lg text-base sm:text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  >
                    {availableTests.map((t) => (
                      <option key={t.code} value={t.code}>
                        {t.name} {t.nameAr ? `(${t.nameAr})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {trendPoints.length >= 2 && (
                  <div className="text-xs text-slate-600 flex flex-wrap items-center gap-2">
                    <span>Delta Change:</span>
                    <strong
                      className={`font-mono text-sm px-2 py-0.5 rounded whitespace-nowrap ${
                        trendPoints[trendPoints.length - 1].value > trendPoints[0].value
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {trendPoints[0].value} → {trendPoints[trendPoints.length - 1].value}{' '}
                      {selectedTestMeta?.unit || ''}
                    </strong>
                  </div>
                )}
              </div>

              {/* Trend Line Chart (SVG) */}
              <div className="bg-white p-4 sm:p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="font-bold text-base text-slate-900">
                      Progression Curve: {selectedTestMeta?.name}
                    </h3>
                    <p className="text-xs text-slate-400">
                      Historical values plotted chronologically across visits
                    </p>
                  </div>
                  <span className="text-xs font-mono text-slate-500 whitespace-nowrap">
                    Unit: {selectedTestMeta?.unit || '—'}
                  </span>
                </div>

                {trendPoints.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 text-sm">
                    No numeric values recorded for this test.
                  </div>
                ) : (
                  <div className="overflow-x-auto pb-1">
                    <svg
                      viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                      className="w-full min-w-[540px] aspect-[650/220] h-auto select-none"
                    >
                      {/* Grid Lines */}
                      <line x1={pad} y1={pad} x2={chartWidth - pad} y2={pad} stroke="#f1f5f9" strokeWidth="1" />
                      <line x1={pad} y1={chartHeight / 2} x2={chartWidth - pad} y2={chartHeight / 2} stroke="#f1f5f9" strokeWidth="1" />
                      <line x1={pad} y1={chartHeight - pad} x2={chartWidth - pad} y2={chartHeight - pad} stroke="#f1f5f9" strokeWidth="1" />

                      {/* Shaded Reference Range Band (if available) */}
                      {trendPoints[0]?.low !== undefined && trendPoints[0]?.high !== undefined && (
                        <rect
                          x={pad}
                          y={getY(trendPoints[0].high)}
                          width={chartWidth - 2 * pad}
                          height={Math.max(2, getY(trendPoints[0].low) - getY(trendPoints[0].high))}
                          fill="#ecfdf5"
                          opacity="0.7"
                        />
                      )}

                      {/* Connecting Line */}
                      {trendPoints.length > 1 && (
                        <polyline
                          fill="none"
                          stroke="#0d9488"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={trendPoints
                            .map((p, idx) => `${getX(idx)},${getY(p.value)}`)
                            .join(' ')}
                        />
                      )}

                      {/* Data Points */}
                      {trendPoints.map((p, idx) => {
                        const cx = getX(idx);
                        const cy = getY(p.value);
                        const isHigh = p.flag === 'high';
                        const isLow = p.flag === 'low';

                        return (
                          <g key={idx}>
                            {/* Outer dot */}
                            <circle
                              cx={cx}
                              cy={cy}
                              r="6"
                              fill={isHigh ? '#dc2626' : isLow ? '#2563eb' : '#0d9488'}
                              stroke="#ffffff"
                              strokeWidth="2"
                            />
                            {/* Value label */}
                            <text
                              x={cx}
                              y={cy - 12}
                              textAnchor="middle"
                              className="text-[11px] font-bold fill-slate-900 font-mono"
                            >
                              {p.value} {isHigh ? '↑' : isLow ? '↓' : ''}
                            </text>
                            {/* Date label at bottom */}
                            <text
                              x={cx}
                              y={chartHeight - 12}
                              textAnchor="middle"
                              className="text-[10px] fill-slate-400 font-medium"
                            >
                              {p.displayDate}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                )}
              </div>

              {/* Cumulative Flow Sheet Table (Doctors Hospital Grid) */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                  <div>
                    <h3 className="font-bold text-sm text-slate-800">
                      Cumulative Flow Sheet (جدول المقارنة التراكمي لجميع الزيارات)
                    </h3>
                    <p className="text-xs text-slate-400">Chronological matrix across patient visits</p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100/70 uppercase text-slate-600 font-semibold border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-4 min-w-[160px]">Analyte / Test</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Reference Range</th>
                        {chronologicalOrders.map((ord) => (
                          <th key={ord.id} className="py-2.5 px-3 text-center whitespace-nowrap">
                            <div>{new Date(ord.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</div>
                            <div className="text-[10px] font-mono text-teal-700 font-bold lowercase">
                              {ord.orderNumber}
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {availableTests.map((test) => (
                        <tr key={test.code} className="hover:bg-slate-50/70 transition">
                          <td className="py-2 px-4 font-semibold text-slate-900">
                            {test.name}
                            {test.nameAr && (
                              <span className="text-[11px] text-slate-400 font-arabic mr-1 ml-1">
                                ({test.nameAr})
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-slate-500 font-mono whitespace-nowrap">
                            {patient.orders[0]?.testResults.find((r) => r.testDefinition?.code === test.code)
                              ?.testDefinition?.referenceRanges?.[0]?.displayText || '—'}
                          </td>
                          {chronologicalOrders.map((ord) => {
                            const res = ord.testResults.find((r) => r.testDefinition?.code === test.code);
                            if (!res) {
                              return (
                                <td key={ord.id} className="py-2 px-3 text-center text-slate-300">
                                  —
                                </td>
                              );
                            }
                            return (
                              <td key={ord.id} className="py-2 px-3 text-center font-bold font-mono whitespace-nowrap">
                                <span
                                  className={`inline-block px-1.5 py-0.5 rounded text-xs ${
                                    res.flag === 'high'
                                      ? 'bg-red-50 text-red-700'
                                      : res.flag === 'low'
                                      ? 'bg-blue-50 text-blue-700'
                                      : 'text-slate-800'
                                  }`}
                                >
                                  {res.resultValue} {res.flag === 'high' ? '↑' : res.flag === 'low' ? '↓' : ''}
                                </span>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: ORDERS TIMELINE */}
      {activeTab === 'timeline' && (
        <div className="space-y-4">
          {patient.orders.map((ord) => (
            <div
              key={ord.id}
              className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <span className="font-mono font-bold text-teal-800 text-base">{ord.orderNumber}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize whitespace-nowrap shrink-0 ${
                      ord.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : ord.status === 'in_progress'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {ord.status}
                  </span>
                  <span className="text-xs text-slate-400">
                    {new Date(ord.createdAt).toLocaleDateString('en-GB', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 text-xs text-slate-600 pt-1">
                  {ord.orderTests.map((ot, idx) => (
                    <span
                      key={idx}
                      className="bg-slate-50 border border-slate-200 px-2 py-0.5 rounded text-slate-700 font-medium whitespace-nowrap max-w-[230px] truncate"
                      title={ot.category.name}
                    >
                      {ot.category.name}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 sm:gap-4 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                <div className="md:text-right">
                  <div className="font-bold text-slate-900 text-sm whitespace-nowrap">{ord.totalAmount} EGP</div>
                  <div className="text-[11px] text-slate-400 capitalize">{ord.paymentStatus}</div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.95 }} transition={springBouncy}>
                    <Link
                      href={`/reports/${ord.id}`}
                      className="min-h-[40px] sm:min-h-[34px] inline-flex items-center px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      Medical Report
                    </Link>
                  </motion.div>
                  <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.95 }} transition={springBouncy}>
                    <Link
                      href={`/barcode/${ord.id}`}
                      className="min-h-[40px] sm:min-h-[34px] inline-flex items-center px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      Barcodes
                    </Link>
                  </motion.div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: MICROBIOLOGY & CULTURES */}
      {activeTab === 'cultures' && (
        <div className="space-y-4">
          {patient.orders.filter((o) => o.cultureResults && o.cultureResults.length > 0).length === 0 ? (
            <div className="bg-white p-8 sm:p-12 text-center text-slate-400 rounded-xl border border-slate-200">
              No culture or antibiogram records found for this patient.
            </div>
          ) : (
            patient.orders.map((ord) =>
              ord.cultureResults.map((c) => (
                <div key={c.id} className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                  <div className="flex flex-wrap justify-between items-center gap-2 border-b pb-2">
                    <span className="font-mono font-bold text-teal-800">{ord.orderNumber}</span>
                    <span className="text-xs text-slate-500">
                      {new Date(ord.createdAt).toLocaleDateString('en-GB')}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 block">Specimen:</span>
                      <strong className="text-slate-800">{c.specimenType}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Isolated Organism:</span>
                      <strong className="text-teal-800 text-sm">{c.organism}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Colony Count:</span>
                      <strong>{c.colonyCount || 'Not specified'}</strong>
                    </div>
                  </div>
                  <div className="pt-2 text-right">
                    <Link
                      href={`/reports/${ord.id}`}
                      className="inline-flex items-center min-h-[36px] text-xs font-bold text-teal-600 hover:underline"
                    >
                      View Full Antibiogram in Report →
                    </Link>
                  </div>
                </div>
              ))
            )
          )}
        </div>
      )}
      {/* Edit Patient Modal */}
      <MotionModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        className="glass-popover-solid rounded-2xl max-w-lg w-full p-4 sm:p-6 shadow-2xl border border-slate-200 space-y-4 no-print"
      >
            <div className="flex justify-between items-center gap-3 border-b pb-3">
              <div className="min-w-0">
                <h3 className="font-bold text-base sm:text-lg text-slate-800">تعديل بيانات المريض / نقل لقسم آخر</h3>
                <p className="text-xs text-slate-500 truncate">{patient.nameAr || patient.name} ({patient.patientCode})</p>
              </div>
              <motion.button
                type="button"
                aria-label="Close"
                whileHover={{ scale: 1.15 }}
                whileTap={{ scale: 0.9 }}
                transition={springBouncy}
                onClick={() => setShowEditModal(false)}
                className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 text-2xl font-bold leading-none transition-colors"
              >
                ×
              </motion.button>
            </div>

            <form onSubmit={handleSavePatient} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  القسم الطبي المحول منه (Department)
                </label>
                <input
                  type="text"
                  placeholder="مثال: العناية المركزة / الطوارئ / الباطنة"
                  value={editDept}
                  onChange={(e) => setEditDept(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  الرقم التأميني (Insurance Number)
                </label>
                <input
                  type="text"
                  placeholder="INS-..."
                  value={editInsurance}
                  onChange={(e) => setEditInsurance(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  رقم الهاتف / الموبايل
                </label>
                <input
                  type="text"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ملاحظات سريرية أو تشخيص
                </label>
                <input
                  type="text"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-3 border-t">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  transition={springBouncy}
                  onClick={() => setShowEditModal(false)}
                  className="min-h-[44px] sm:min-h-[38px] px-4 py-2 border rounded-lg text-xs text-slate-600 hover:bg-slate-50 font-medium transition-colors"
                >
                  إلغاء
                </motion.button>
                <motion.button
                  type="submit"
                  disabled={savingPatient}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  transition={springBouncy}
                  className="min-h-[44px] sm:min-h-[38px] px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold shadow transition-colors"
                >
                  {savingPatient ? 'جاري الحفظ...' : 'حفظ التعديلات'}
                </motion.button>
              </div>
            </form>
      </MotionModal>
    </div>
  );
}
