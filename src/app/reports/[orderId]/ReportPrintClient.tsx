'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { springBouncy } from '@/components/ui/Motion';
import {
  cleanupA4ReportPrintCss,
  enforceA4ReportPrintCss,
  triggerA4Print,
} from '@/lib/reportPrint';
import { generateReportPdfBlob, triggerBlobDownload } from '@/lib/reportPdfClient';

interface Props {
  orderNumber?: string;
  patientName?: string;
}

export default function ReportPrintClient({
  orderNumber = 'Report',
  patientName = 'Patient',
}: Props) {
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    enforceA4ReportPrintCss();
    return cleanupA4ReportPrintCss;
  }, []);

  const handleDownloadPdf = async () => {
    setIsGenerating(true);
    try {
      const result = await generateReportPdfBlob({ orderNumber, patientName });
      if (!result) {
        window.print();
        return;
      }
      triggerBlobDownload(result.blob, result.filename);
    } catch (err) {
      console.error('Direct PDF export error, falling back to print dialog:', err);
      window.print();
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <motion.button
        type="button"
        onClick={() => {
          if (typeof window !== 'undefined' && window.history.length > 1) {
            window.history.back();
          } else {
            window.location.href = '/workstation';
          }
        }}
        whileHover={{ scale: 1.03, y: -1 }}
        whileTap={{ scale: 0.95 }}
        transition={springBouncy}
        className="min-h-[42px] sm:min-h-[36px] px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-lg shadow transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        title="الرجوع للصفحة السابقة"
      >
        <span>←</span>
        <span>رجوع (Back)</span>
      </motion.button>

      <motion.button
        type="button"
        disabled={isGenerating}
        onClick={handleDownloadPdf}
        whileHover={{ scale: 1.03, y: -1 }}
        whileTap={{ scale: 0.95 }}
        transition={springBouncy}
        className="min-h-[42px] sm:min-h-[36px] px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs rounded-lg shadow transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        title="Download PDF directly to your device"
      >
        {isGenerating ? (
          <>
            <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v8H4z"
              ></path>
            </svg>
            <span>Generating PDF...</span>
          </>
        ) : (
          <>
            <span>📄</span>
            <span>Download PDF</span>
          </>
        )}
      </motion.button>

      <motion.button
        type="button"
        onClick={triggerA4Print}
        whileHover={{ scale: 1.03, y: -1 }}
        whileTap={{ scale: 0.95 }}
        transition={springBouncy}
        className="min-h-[42px] sm:min-h-[36px] px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-lg shadow transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
      >
        <span>🖨️</span>
        <span>Print Report</span>
      </motion.button>
    </div>
  );
}
