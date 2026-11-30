'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { StaggerGrid, StaggerItem, springBouncy, springSmooth } from '@/components/ui/Motion';

export default function AnalyzerClientHub({ orders }: { orders: any[] }) {
  const [selectedOrder, setSelectedOrder] = useState(orders.length > 0 ? orders[0].id : '');
  const [selectedAnalyzer, setSelectedAnalyzer] = useState('Cobas c311');
  const [statusLog, setStatusLog] = useState<string[]>([
    '[SYSTEM] LabWise Analyzer Bridge Server started on port 5000.',
    '[ASTM] Cobas c311 connected via TCP/IP 192.168.1.101:5100 (ENQ received, ACK sent).',
    '[ASTM] Cobas e411 connected via TCP/IP 192.168.1.102:5100.',
    '[HL7] Sysmex XN-550 bidirectional link online (192.168.1.103:5150).',
    '[SERIAL] Celltac G MEK-9100 opened on COM1 (9600-8-N-1).',
    '[SERIAL] Tosoh HPLC opened on COM3 (9600-8-N-1).',
    '[TCP] GEM Premier ABG analyzer listening on 192.168.1.105:5200.',
  ]);
  const [transmitting, setTransmitting] = useState(false);

  const analyzers = [
    {
      name: 'Cobas c311',
      maker: 'Roche Diagnostics',
      protocol: 'ASTM E1381 / E1394 (TCP/IP)',
      ip: '192.168.1.101',
      port: '5100',
      tests: ['ALT', 'AST', 'Bilirubin', 'Creatinine', 'Urea', 'Lipids', 'Electrolytes (ISE)', 'Glucose'],
      status: 'Online',
      color: 'border-blue-300 bg-blue-50/20',
      badge: 'bg-blue-100 text-blue-800',
    },
    {
      name: 'Cobas e411',
      maker: 'Roche Diagnostics',
      protocol: 'ASTM E1381 / E1394 (TCP/IP)',
      ip: '192.168.1.102',
      port: '5100',
      tests: ['TSH', 'FT3', 'FT4', 'FSH', 'LH', 'Prolactin', 'Tumor Markers', 'Hepatitis Viral Serology'],
      status: 'Online',
      color: 'border-purple-300 bg-purple-50/20',
      badge: 'bg-purple-100 text-purple-800',
    },
    {
      name: 'Sysmex XN-550',
      maker: 'Sysmex Corporation',
      protocol: 'HL7 v2.5 / Sysmex IP (TCP/IP)',
      ip: '192.168.1.103',
      port: '5150',
      tests: ['CBC (WBC, RBC, HGB, HCT, MCV, MCH, MCHC, PLT)', '5-Part Differential (NEU, LYM, MON, EOS, BAS)'],
      status: 'Online',
      color: 'border-emerald-300 bg-emerald-50/20',
      badge: 'bg-emerald-100 text-emerald-800',
    },
    {
      name: 'Celltac G MEK-9100',
      maker: 'Nihon Kohden',
      protocol: 'Serial RS-232 / Proprietary',
      ip: 'COM 1 (Direct Serial)',
      port: '9600 bps, 8-N-1',
      tests: ['Automated Complete Blood Count', 'Platelet Indices', 'WBC Differential'],
      status: 'Ready',
      color: 'border-amber-300 bg-amber-50/20',
      badge: 'bg-amber-100 text-amber-800',
    },
    {
      name: 'Tosoh HbA1c',
      maker: 'Tosoh Bioscience',
      protocol: 'ASTM E1394 (Serial RS-232)',
      ip: 'COM 3 (Direct Serial)',
      port: '9600 bps, 8-N-1',
      tests: ['HbA1c (HPLC Method with Chromatogram peaks)'],
      status: 'Online',
      color: 'border-rose-300 bg-rose-50/20',
      badge: 'bg-rose-100 text-rose-800',
    },
    {
      name: 'GEM Premier',
      maker: 'Instrumentation Laboratory (Werfen)',
      protocol: 'ASTM / Text Stream (TCP/IP)',
      ip: '192.168.1.105',
      port: '5200',
      tests: ['pH', 'pCO2', 'pO2', 'HCO3', 'Total CO2', 'Base Excess', 'sO2 %'],
      status: 'Online',
      color: 'border-teal-300 bg-teal-50/20',
      badge: 'bg-teal-100 text-teal-800',
    },
  ];

  const handleSimulateTransmission = async () => {
    if (!selectedOrder) {
      alert('Please select an order to transmit results to.');
      return;
    }

    setTransmitting(true);
    const targetOrder = orders.find((o) => o.id === selectedOrder);
    const barcode = targetOrder ? targetOrder.orderNumber : 'OBR-00001';

    const timestamp = new Date().toLocaleTimeString();
    setStatusLog((prev) => [
      ...prev,
      `[${timestamp}] [TRANSMIT] Received sample barcode scan: ${barcode} from ${selectedAnalyzer}`,
      `[${timestamp}] [ASTM FRAME] H|\\^&|||${selectedAnalyzer}|||||||P|1`,
      `[${timestamp}] [ASTM FRAME] P|1||||${targetOrder?.patient?.name || 'Patient'}|||M`,
      `[${timestamp}] [PARSER] Processing results for ${selectedAnalyzer}...`,
      `[${timestamp}] [SUCCESS] Transmitted test parameters successfully matched to order ${barcode}!`,
    ]);

    setTimeout(() => {
      setTransmitting(false);
      alert(`✅ Results successfully transmitted from ${selectedAnalyzer} for sample ${barcode}! You can now inspect them in the Workstation.`);
    }, 1200);
  };

  return (
    <div className="space-y-6">
      {/* 6 Connected Analyzer Cards */}
      <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {analyzers.map((a) => (
          <StaggerItem key={a.name}>
            <motion.div
              whileHover={{ y: -3, scale: 1.01 }}
              transition={springSmooth}
              className={`h-full p-4 sm:p-5 rounded-xl border ${a.color} shadow-sm space-y-3 bg-white`}
            >
              <div className="flex justify-between items-start gap-2">
                <div className="min-w-0">
                  <h3 className="font-bold text-base text-slate-900">{a.name}</h3>
                  <p className="text-xs text-slate-500 font-medium">{a.maker}</p>
                </div>
                <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0 ${a.badge}`}>
                  ● {a.status}
                </span>
              </div>

              <div className="text-xs space-y-1 font-mono text-slate-600 bg-slate-50 p-2.5 rounded border border-slate-200/60 min-w-0 break-words">
                <div>Protocol: <strong className="text-slate-800">{a.protocol}</strong></div>
                <div>Port/Address: <strong className="text-teal-700">{a.ip} • {a.port}</strong></div>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Assigned Test Menu:</span>
                <ul className="text-xs text-slate-700 space-y-0.5">
                  {a.tests.map((t, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="text-teal-500 shrink-0">•</span>
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          </StaggerItem>
        ))}
      </StaggerGrid>

      {/* Interactive Instrument Bridge & Simulator */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm p-4 sm:p-6 space-y-4">
        <div className="border-b pb-3">
          <h3 className="font-bold text-base text-slate-800">Direct Instrument Transmission & Simulation</h3>
          <p className="text-xs text-slate-500">
            Send test results directly into the database as if coming from the analyzer's serial or network port
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="min-w-0">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Select Instrument Analyzer</label>
            <select
              value={selectedAnalyzer}
              onChange={(e) => setSelectedAnalyzer(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border rounded-lg focus:ring-2 focus:ring-teal-500 font-medium"
            >
              {analyzers.map((a) => (
                <option key={a.name} value={a.name}>
                  {a.name} ({a.maker})
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Target Sample / Order Barcode</label>
            <select
              value={selectedOrder}
              onChange={(e) => setSelectedOrder(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border rounded-lg focus:ring-2 focus:ring-teal-500 font-mono"
            >
              {orders.length === 0 ? (
                <option value="">No pending orders available</option>
              ) : (
                orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.orderNumber} — {o.patient.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="flex items-end">
            <motion.button
              type="button"
              onClick={handleSimulateTransmission}
              disabled={transmitting || orders.length === 0}
              whileHover={{ scale: 1.02, y: -1 }}
              whileTap={{ scale: 0.96 }}
              transition={springBouncy}
              className="w-full min-h-[44px] py-2.5 px-4 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold rounded-lg text-sm shadow transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <span>⚡</span>
              {transmitting ? 'Transmitting Packet...' : 'Transmit Test Results →'}
            </motion.button>
          </div>
        </div>

        {/* Live Packet Log Console */}
        <div className="space-y-1.5 pt-2">
          <div className="flex flex-wrap justify-between items-center gap-2 text-xs">
            <span className="font-semibold text-slate-700">Live Communication Log Console (ASTM / HL7 / Serial):</span>
            <button
              type="button"
              onClick={() => setStatusLog([])}
              className="min-h-[36px] px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Clear Log
            </button>
          </div>
          <div className="bg-slate-950 text-emerald-400 font-mono text-xs p-3.5 sm:p-4 rounded-xl h-48 overflow-y-auto overflow-x-auto space-y-1 border border-slate-800 shadow-inner break-words">
            {statusLog.map((log, i) => (
              <div key={i} className="leading-relaxed">
                {log}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
