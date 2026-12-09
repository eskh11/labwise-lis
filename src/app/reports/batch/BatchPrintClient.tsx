'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Printer } from 'lucide-react';
import { springBouncy } from '@/components/ui/Motion';
import {
  cleanupA4ReportPrintCss,
  enforceA4ReportPrintCss,
  triggerA4Print,
} from '@/lib/reportPrint';

export default function BatchPrintClient({
  count = 1,
  orderIds = [],
}: {
  count: number;
  orderIds?: string[];
}) {
  const [markedPrinted, setMarkedPrinted] = useState(false);
  const lastTriggeredRef = useRef(0);

  const markBatchPrinted = async () => {
    if (!orderIds || orderIds.length === 0) return;
    setMarkedPrinted(true);
    try {
      await fetch('/api/reports/print-status/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderIds, printed: true }),
      });
    } catch (err) {
      console.error('Failed to mark batch printed:', err);
    }
  };

  useEffect(() => {
    enforceA4ReportPrintCss();

    const handleAfterPrint = () => {
      if (Date.now() - lastTriggeredRef.current < 5000) return;
      void markBatchPrinted();
    };

    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('afterprint', handleAfterPrint);
      cleanupA4ReportPrintCss();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderIds.join(',')]);

  const handlePrint = () => {
    lastTriggeredRef.current = Date.now();
    void markBatchPrinted();
    triggerA4Print();
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {markedPrinted && (
        <span className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-pill bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold whitespace-nowrap">
          <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
          <span>تم تسجيل الطباعة للكل</span>
        </span>
      )}
      <motion.button
        type="button"
        onClick={handlePrint}
        whileHover={{ scale: 1.03, y: -1 }}
        whileTap={{ scale: 0.95 }}
        transition={springBouncy}
        className="min-h-[42px] sm:min-h-[38px] px-4 py-2 brand-blue-pill hover:brightness-105 text-white font-bold text-xs rounded-pill shadow-brand-blue transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
      >
        <Printer className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
        <span>طباعة كافة التقارير ({count} تقرير)</span>
      </motion.button>
    </div>
  );
}
