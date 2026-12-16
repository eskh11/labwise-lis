'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';

export default function QCClientModule({ tests }: { tests: any[] }) {
  const [selectedTestId, setSelectedTestId] = useState(tests.length > 0 ? tests[0].id : '');
  const [level, setLevel] = useState('1'); // Level 1 (Normal) or Level 2 (Abnormal)
  const [measuredValue, setMeasuredValue] = useState('');
  const [lotNumber, setLotNumber] = useState('LOT-2026-N1');

  // Sample Levey-Jennings points for visualization
  const [qcPoints, setQcPoints] = useState<number[]>([
    98.5, 99.2, 101.0, 97.8, 100.4, 102.1, 99.8, 100.2, 98.9, 103.2,
    100.5, 99.1, 98.0, 101.5, 100.0,
  ]);

  const mean = 100.0;
  const sd = 2.5;

  const handleAddQc = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(measuredValue);
    if (isNaN(val)) return;

    setQcPoints((prev) => [...prev, val]);
    setMeasuredValue('');

    try {
      await fetch('/api/qc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          testDefinitionId: selectedTestId,
          analyzerName: 'Cobas c311',
          lotNumber,
          level: parseInt(level),
          targetMean: mean,
          targetSD: sd,
          measuredValue: val,
        }),
      });
    } catch (err) {
      console.error('Failed to persist QC record to API:', err);
    }
  };

  const lastPoint = qcPoints[qcPoints.length - 1];
  const lastZScore = ((lastPoint - mean) / sd).toFixed(2);
  const isWarning = Math.abs(parseFloat(lastZScore)) > 2 && Math.abs(parseFloat(lastZScore)) <= 3;
  const isOut = Math.abs(parseFloat(lastZScore)) > 3;

  const selectedTest = tests.find((t) => t.id === selectedTestId);

  // SVG chart dimensions
  const width = 600;
  const height = 260;
  const padding = 40;

  // Y mapping: mean = height / 2, +3sd = padding, -3sd = height - padding
  const getY = (val: number) => {
    const minVal = mean - 3.5 * sd;
    const maxVal = mean + 3.5 * sd;
    return height - padding - ((val - minVal) / (maxVal - minVal)) * (height - 2 * padding);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left: QC Form & Parameters */}
      <div className="space-y-4">
        <div className="ds-card p-4 sm:p-5 space-y-4">
          <h3 className="font-bold text-sm text-slate-900 border-b border-slate-200 pb-2">
            Record Daily Quality Control
          </h3>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Select Analyte / Test</label>
            <select
              value={selectedTestId}
              onChange={(e) => setSelectedTestId(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-medium bg-white"
            >
              {tests.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.unit || 'units'})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="min-w-0">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Control Level</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
              >
                <option value="1">Level 1 (Normal)</option>
                <option value="2">Level 2 (High/Path)</option>
              </select>
            </div>
            <div className="min-w-0">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Lot Number</label>
              <input
                type="text"
                value={lotNumber}
                onChange={(e) => setLotNumber(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border border-slate-300 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>

          <form onSubmit={handleAddQc} className="space-y-3 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Measured Value ({selectedTest?.unit || 'mg/dL'}) *
              </label>
              <input
                type="number"
                step="0.01"
                required
                placeholder="e.g. 100.5"
                value={measuredValue}
                onChange={(e) => setMeasuredValue(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-base font-bold font-mono border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <button
              type="submit"
              className="ds-btn-primary w-full min-h-[44px] py-2.5 font-bold rounded-xl text-sm cursor-pointer"
            >
              + Record QC Run
            </button>
          </form>
        </div>

        {/* Statistical Summary Box (Vora Deep Navy Feature Card) */}
        <div className="bg-[#09268A] text-white p-5 sm:p-6 rounded-[20px] shadow-vora-card space-y-3 text-xs">
          <h4 className="font-semibold text-[#29D1E8] text-sm border-b border-white/10 pb-2.5">
            Target Statistics &amp; Westgard Evaluation
          </h4>
          <div className="flex justify-between gap-2">
            <span className="text-white/75">Target Mean (x̄):</span>
            <span className="font-bold font-mono whitespace-nowrap">{mean.toFixed(2)}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-white/75">Target SD (1s):</span>
            <span className="font-bold font-mono whitespace-nowrap">{sd.toFixed(2)}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-white/75">Coefficient of Variation (%CV):</span>
            <span className="font-bold font-mono whitespace-nowrap">{((sd / mean) * 100).toFixed(2)}%</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-white/75">Latest Z-Score (SDI):</span>
            <span className="font-bold font-mono whitespace-nowrap">{lastZScore} SD</span>
          </div>
          <div className="pt-2.5 border-t border-white/10 flex flex-wrap justify-between items-center gap-2">
            <span className="text-white/75">Run Status:</span>
            <span className={`px-3 py-1 rounded-full font-bold uppercase text-[11px] whitespace-nowrap shrink-0 ${
              isOut
                ? 'bg-[#FF4C41] text-white'
                : isWarning
                ? 'bg-[#FFAB2D] text-[#0F0F0F]'
                : 'bg-[#2953E8] text-white'
            }`}>
              {isOut ? 'Rejected (1-3s)' : isWarning ? 'Warning (1-2s)' : 'Accepted (In Control)'}
            </span>
          </div>
        </div>
      </div>

      {/* Right: Levey-Jennings Chart */}
      <div className="lg:col-span-2 ds-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-2 border-b pb-3">
          <div className="min-w-0">
            <h3 className="font-bold text-base text-slate-800">
              Levey-Jennings Chart — {selectedTest?.name || 'Glucose'} (Level {level})
            </h3>
            <p className="text-xs text-slate-500">
              Mean: {mean} • 1SD: ±{sd} • Lot: {lotNumber}
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400 whitespace-nowrap shrink-0">{qcPoints.length} Daily Runs</span>
        </div>

        {/* SVG Levey Jennings Plot */}
        <div className="w-full overflow-x-auto bg-slate-50/50 p-2 rounded-xl border border-slate-200">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[520px] h-auto">
            {/* Grid & SD Lines */}
            {/* +3SD Line (Red) */}
            <line x1={padding} y1={getY(mean + 3 * sd)} x2={width - 20} y2={getY(mean + 3 * sd)} stroke="#ef4444" strokeWidth="1" strokeDasharray="4 4" />
            <text x="5" y={getY(mean + 3 * sd) + 4} fontSize="9" fill="#ef4444" fontFamily="monospace">+3SD</text>

            {/* +2SD Line (Slate Bold) */}
            <line x1={padding} y1={getY(mean + 2 * sd)} x2={width - 20} y2={getY(mean + 2 * sd)} stroke="#64748b" strokeWidth="1" strokeDasharray="3 3" />
            <text x="5" y={getY(mean + 2 * sd) + 4} fontSize="9" fill="#475569" fontFamily="monospace">+2SD</text>

            {/* +1SD Line */}
            <line x1={padding} y1={getY(mean + 1 * sd)} x2={width - 20} y2={getY(mean + 1 * sd)} stroke="#cbd5e1" strokeWidth="1" strokeDasharray="2 2" />
            <text x="5" y={getY(mean + 1 * sd) + 4} fontSize="9" fill="#94a3b8" fontFamily="monospace">+1SD</text>

            {/* Mean Line (Vora Cobalt Blue) */}
            <line x1={padding} y1={getY(mean)} x2={width - 20} y2={getY(mean)} stroke="#2953E8" strokeWidth="2" />
            <text x="5" y={getY(mean) + 4} fontSize="10" fill="#2953E8" fontWeight="bold" fontFamily="monospace">MEAN</text>

            {/* -1SD Line */}
            <line x1={padding} y1={getY(mean - 1 * sd)} x2={width - 20} y2={getY(mean - 1 * sd)} stroke="#cbd5e1" strokeWidth="1" strokeDasharray="2 2" />
            <text x="5" y={getY(mean - 1 * sd) + 4} fontSize="9" fill="#94a3b8" fontFamily="monospace">-1SD</text>

            {/* -2SD Line (Slate Bold) */}
            <line x1={padding} y1={getY(mean - 2 * sd)} x2={width - 20} y2={getY(mean - 2 * sd)} stroke="#64748b" strokeWidth="1" strokeDasharray="3 3" />
            <text x="5" y={getY(mean - 2 * sd) + 4} fontSize="9" fill="#475569" fontFamily="monospace">-2SD</text>

            {/* -3SD Line (Red) */}
            <line x1={padding} y1={getY(mean - 3 * sd)} x2={width - 20} y2={getY(mean - 3 * sd)} stroke="#FF4C41" strokeWidth="1" strokeDasharray="4 4" />
            <text x="5" y={getY(mean - 3 * sd) + 4} fontSize="9" fill="#FF4C41" fontFamily="monospace">-3SD</text>

            {/* Plotting points & connecting line */}
            {qcPoints.length > 1 && (
              <polyline
                fill="none"
                stroke="#2953E8"
                strokeWidth="2.5"
                points={qcPoints
                  .map((p, i) => {
                    const step = (width - padding - 40) / Math.max(qcPoints.length - 1, 1);
                    const x = padding + 10 + i * step;
                    const y = getY(p);
                    return `${x},${y}`;
                  })
                  .join(' ')}
              />
            )}

            {qcPoints.map((p, i) => {
              const step = (width - padding - 40) / Math.max(qcPoints.length - 1, 1);
              const x = padding + 10 + i * step;
              const y = getY(p);
              const isPtOut = Math.abs((p - mean) / sd) > 3;
              const isPtWarn = Math.abs((p - mean) / sd) > 2;

              return (
                <g key={i}>
                  <motion.circle
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.16, delay: i * 0.015 }}
                    cx={x}
                    cy={y}
                    r="4.5"
                    fill={isPtOut ? '#FF4C41' : isPtWarn ? '#FFAB2D' : '#2953E8'}
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                  <text x={x - 4} y={height - 10} fontSize="8" fill="#64748b">
                    {i + 1}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500 pt-2">
          <span>X-Axis: Days of Month (1 - {qcPoints.length})</span>
          <span>Y-Axis: Concentration ({selectedTest?.unit || 'mg/dL'})</span>
        </div>
      </div>
    </div>
  );
}
