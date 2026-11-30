'use client';

import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { springBouncy } from '@/components/ui/Motion';
import {
  cleanupA4ReportPrintCss,
  enforceA4ReportPrintCss,
  triggerA4Print,
} from '@/lib/reportPrint';

export default function BatchPrintClient({ count = 1 }: { count: number }) {
  useEffect(() => {
    enforceA4ReportPrintCss();
    return cleanupA4ReportPrintCss;
  }, []);

  return (
    <motion.button
      type="button"
      onClick={triggerA4Print}
      whileHover={{ scale: 1.03, y: -1 }}
      whileTap={{ scale: 0.95 }}
      transition={springBouncy}
      className="min-h-[44px] sm:min-h-[38px] px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-lg shadow transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
    >
      <span>🖨️</span>
      <span>طباعة كافة التقارير ({count} تقرير)</span>
    </motion.button>
  );
}
