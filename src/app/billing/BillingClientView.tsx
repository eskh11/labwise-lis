'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { MotionModal, springBouncy } from '@/components/ui/Motion';
import { Printer, Receipt } from 'lucide-react';

export default function BillingClientView({ invoices }: { invoices: any[] }) {
  const [selectedInvoice, setSelectedInvoice] = useState<any | null>(null);

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
      <div className="p-4 border-b flex flex-wrap justify-between items-center gap-2">
        <h3 className="font-bold text-sm text-slate-800">Recent Patient Invoices & Receipts</h3>
        <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">{invoices.length} Invoices recorded</span>
      </div>

      {/* Mobile & Tablet Invoice Cards (< xl) */}
      <div className="xl:hidden p-3 sm:p-4 grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-50/40">
        {invoices.map((inv) => (
          <div key={inv.id} className="rounded-2xl p-4 bg-white border border-slate-200/90 flex flex-col justify-between gap-3 shadow-2xs">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-teal-800 text-xs whitespace-nowrap">{inv.invoiceNumber}</span>
                <span
                  className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase whitespace-nowrap shrink-0 ${
                    inv.status === 'paid'
                      ? 'bg-emerald-100 text-emerald-800'
                      : inv.status === 'partial'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {inv.status}
                </span>
              </div>
              <div className="min-w-0">
                <div className="font-bold text-slate-900 text-sm truncate">{inv.patient.nameAr || inv.patient.name}</div>
                <div className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                  {inv.order.orderTests.map((ot: any) => ot.category.name).join(', ')}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 rounded-xl p-2 text-xs">
                <div className="min-w-0">
                  <div className="text-[10px] text-slate-500">Total</div>
                  <div className="font-mono font-bold text-slate-900 truncate">{inv.totalAmount}</div>
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] text-slate-500">Paid</div>
                  <div className="font-mono font-bold text-emerald-600 truncate">{inv.paidAmount}</div>
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] text-slate-500">Balance</div>
                  <div className="font-mono font-bold text-amber-600 truncate">{inv.balance}</div>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedInvoice(inv)}
              className="w-full min-h-[44px] bg-slate-900 text-white keep-white font-bold text-xs rounded-full flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Receipt className="w-4 h-4 shrink-0" strokeWidth={2} />
              <span>عرض / طباعة الإيصال</span>
            </button>
          </div>
        ))}
      </div>

      {/* Desktop Table (xl+) */}
      <div className="hidden xl:block overflow-x-auto">
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
            <tr>
              <th className="py-3 px-2.5 2xl:px-4 whitespace-nowrap">Invoice #</th>
              <th className="py-3 px-2.5 2xl:px-4 min-w-[140px]">Patient / المريض</th>
              <th className="py-3 px-2.5 2xl:px-4 min-w-[160px] max-w-[240px]">Tests Included</th>
              <th className="py-3 px-2.5 2xl:px-4 text-right whitespace-nowrap">Total (EGP)</th>
              <th className="py-3 px-2.5 2xl:px-4 text-right whitespace-nowrap">Paid (EGP)</th>
              <th className="py-3 px-2.5 2xl:px-4 text-right whitespace-nowrap">Balance</th>
              <th className="py-3 px-2.5 2xl:px-4 text-center whitespace-nowrap">Status</th>
              <th className="py-3 px-2.5 2xl:px-4 text-right whitespace-nowrap">Receipt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {invoices.map((inv) => (
              <tr key={inv.id} className="hover:bg-slate-50/70 transition">
                <td className="py-3 px-2.5 2xl:px-4 font-mono font-bold text-teal-800 text-xs whitespace-nowrap">
                  {inv.invoiceNumber}
                </td>
                <td className="py-3 px-2.5 2xl:px-4">
                  <div className="font-semibold text-slate-800">{inv.patient.name}</div>
                  {inv.patient.nameAr && (
                    <div className="text-xs text-slate-500 font-arabic">{inv.patient.nameAr}</div>
                  )}
                </td>
                <td className="py-3 px-2.5 2xl:px-4 text-xs text-slate-600 max-w-[240px]">
                  <span className="line-clamp-2" title={inv.order.orderTests.map((ot: any) => ot.category.name).join(', ')}>
                    {inv.order.orderTests.map((ot: any) => ot.category.name).join(', ')}
                  </span>
                </td>
                <td className="py-3 px-2.5 2xl:px-4 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                  {inv.totalAmount}
                </td>
                <td className="py-3 px-2.5 2xl:px-4 text-right font-mono font-bold text-emerald-600 whitespace-nowrap">
                  {inv.paidAmount}
                </td>
                <td className="py-3 px-2.5 2xl:px-4 text-right font-mono font-bold text-amber-600 whitespace-nowrap">
                  {inv.balance}
                </td>
                <td className="py-3 px-2.5 2xl:px-4 text-center whitespace-nowrap">
                  <span className={`inline-block px-2 py-0.5 rounded text-xs font-bold uppercase whitespace-nowrap ${
                    inv.status === 'paid'
                      ? 'bg-emerald-100 text-emerald-800'
                      : inv.status === 'partial'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {inv.status}
                  </span>
                </td>
                <td className="py-3 px-2.5 2xl:px-4 text-right whitespace-nowrap">
                  <motion.button
                    type="button"
                    onClick={() => setSelectedInvoice(inv)}
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.94 }}
                    transition={springBouncy}
                    className="min-h-[36px] px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded border transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Receipt className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                    <span>Receipt / إيصال</span>
                  </motion.button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Printable Receipt Modal ("Wasl") */}
      <MotionModal
        isOpen={Boolean(selectedInvoice)}
        onClose={() => setSelectedInvoice(null)}
        className="glass-popover-solid rounded-2xl max-w-sm w-full p-4 sm:p-6 shadow-2xl border border-slate-200 space-y-4"
      >
        {selectedInvoice && (
          <>
            <div className="flex justify-between items-center gap-2 border-b pb-2">
              <h4 className="font-bold text-slate-800 text-sm">Receipt / إيصال سداد</h4>
              <motion.button
                type="button"
                aria-label="Close"
                whileHover={{ scale: 1.15 }}
                whileTap={{ scale: 0.9 }}
                transition={springBouncy}
                onClick={() => setSelectedInvoice(null)}
                className="w-10 h-10 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 text-xl font-bold flex items-center justify-center shrink-0 cursor-pointer"
              >
                ×
              </motion.button>
            </div>

            {/* Receipt Body */}
            <div className="text-center space-y-1 font-mono text-xs border-b pb-4">
              <div className="font-sans font-bold text-base text-slate-900">معمل مستشفي العبور</div>
              <div className="text-[11px] text-slate-500">El-Obour Hospital Laboratory</div>
              <div className="text-[10px] text-slate-400">Tel: +20 100 000 0000</div>
              <div className="pt-2 font-bold text-slate-800">
                Receipt #{selectedInvoice.invoiceNumber}
              </div>
              <div className="text-slate-500">
                Date: {new Date(selectedInvoice.createdAt).toLocaleString()}
              </div>
            </div>

            <div className="text-xs space-y-1.5 font-sans">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 shrink-0">Patient:</span>
                <strong className="text-slate-800 min-w-0 break-words text-right">{selectedInvoice.patient.name}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Total Bill:</span>
                <span className="font-mono font-bold whitespace-nowrap">{selectedInvoice.totalAmount} EGP</span>
              </div>
              <div className="flex justify-between gap-2 text-emerald-700 font-bold">
                <span>Paid (المدفوع):</span>
                <span className="font-mono whitespace-nowrap">{selectedInvoice.paidAmount} EGP</span>
              </div>
              <div className="flex justify-between gap-2 text-amber-700 font-bold border-t pt-1">
                <span>Balance (المتبقي):</span>
                <span className="font-mono whitespace-nowrap">{selectedInvoice.balance} EGP</span>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-2">
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                transition={springBouncy}
                onClick={() => window.print()}
                className="flex-1 min-h-[44px] py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-lg text-xs shadow transition-colors whitespace-nowrap cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4 shrink-0" strokeWidth={2} />
                <span>Print Receipt</span>
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                transition={springBouncy}
                onClick={() => setSelectedInvoice(null)}
                className="min-h-[44px] px-4 py-2 border rounded-lg text-xs text-slate-600 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                Close
              </motion.button>
            </div>
          </>
        )}
      </MotionModal>
    </div>
  );
}
