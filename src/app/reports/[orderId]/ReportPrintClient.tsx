'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, FileText, Loader2, Printer } from 'lucide-react';
import { springBouncy } from '@/components/ui/Motion';
import ReportPrintStatusButton from '@/components/ReportPrintStatusButton';
import {
  cleanupA4ReportPrintCss,
  enforceA4ReportPrintCss,
  triggerA4Print,
} from '@/lib/reportPrint';
import {
  buildSafeReportPdfFilename,
  generateReportPdfBlob,
  triggerBlobDownload,
} from '@/lib/reportPdfClient';

interface PrintState {
  isPrinted: boolean;
  reportPrintedAt: string | null;
  reportPrintCount: number;
  totalEnteredCount: number;
  printedResultsCount: number;
  unprintedCount: number;
}

interface Props {
  orderId?: string;
  orderNumber?: string;
  patientName?: string;
  initialPrintState?: PrintState;
}

export default function ReportPrintClient({
  orderId,
  orderNumber = 'Report',
  patientName = 'Patient',
  initialPrintState,
}: Props) {
  const router = useRouter();
  const [isGenerating, setIsGenerating] = useState(false);
  const [printState, setPrintState] = useState<PrintState>(
    initialPrintState || {
      isPrinted: false,
      reportPrintedAt: null,
      reportPrintCount: 0,
      totalEnteredCount: 0,
      printedResultsCount: 0,
      unprintedCount: 0,
    }
  );
  const lastTriggeredPrintRef = useRef<number>(0);

  const recordAutoPrinted = async (source: 'print' | 'pdf') => {
    if (!orderId) return;
    if (
      typeof window !== 'undefined' &&
      window.location.search.includes('__pdf_token=')
    ) {
      return;
    }

    setPrintState((prev) => ({
      ...prev,
      isPrinted: true,
      reportPrintedAt: new Date().toISOString(),
      reportPrintCount: Math.max(1, prev.reportPrintCount + (source === 'print' ? 1 : 0)),
      unprintedCount: 0,
      printedResultsCount: prev.totalEnteredCount,
    }));

    try {
      const res = await fetch(
        `/api/reports/${encodeURIComponent(orderId)}/print-status`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ printed: true, source }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        if (data?.order) {
          setPrintState({
            isPrinted: Boolean(data.order.isPrinted),
            reportPrintedAt: data.order.reportPrintedAt,
            reportPrintCount: data.order.reportPrintCount ?? 0,
            totalEnteredCount: data.order.totalEnteredCount ?? 0,
            printedResultsCount: data.order.printedResultsCount ?? 0,
            unprintedCount: data.order.unprintedCount ?? 0,
          });
          router.refresh();
        }
      }
    } catch (err) {
      console.error('Failed to record print status:', err);
    }
  };

  useEffect(() => {
    enforceA4ReportPrintCss();

    const handleAfterPrint = () => {
      // Avoid double-triggering right after clicking the Print button
      if (Date.now() - lastTriggeredPrintRef.current < 5000) return;
      void recordAutoPrinted('print');
    };

    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('afterprint', handleAfterPrint);
      cleanupA4ReportPrintCss();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  const handlePrintClick = () => {
    lastTriggeredPrintRef.current = Date.now();
    void recordAutoPrinted('print');
    triggerA4Print();
  };

  const handleDownloadPdf = async () => {
    setIsGenerating(true);
    try {
      if (orderId) {
        try {
          const res = await fetch(`/api/reports/${encodeURIComponent(orderId)}/pdf`, {
            cache: 'no-store',
          });
          const ct = res.headers.get('content-type') || '';
          if (res.ok && ct.includes('application/pdf')) {
            const blob = await res.blob();
            triggerBlobDownload(blob, buildSafeReportPdfFilename(orderNumber, patientName));
            void recordAutoPrinted('pdf');
            return;
          }
        } catch {
          // Fall back to client PDF generation if server vector PDF fails
        }
      }

      const result = await generateReportPdfBlob({ orderNumber, patientName });
      if (!result) {
        handlePrintClick();
        return;
      }
      triggerBlobDownload(result.blob, result.filename);
      void recordAutoPrinted('pdf');
    } catch (err) {
      console.error('Direct PDF export error, falling back to print dialog:', err);
      handlePrintClick();
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {orderId && (
        <ReportPrintStatusButton
          orderId={orderId}
          isPrinted={printState.isPrinted}
          reportPrintedAt={printState.reportPrintedAt}
          reportPrintCount={printState.reportPrintCount}
          unprintedCount={printState.unprintedCount}
          totalEnteredCount={printState.totalEnteredCount}
          onStatusChanged={(updatedOrder) => {
            setPrintState({
              isPrinted: Boolean(updatedOrder.isPrinted),
              reportPrintedAt: updatedOrder.reportPrintedAt,
              reportPrintCount: updatedOrder.reportPrintCount ?? 0,
              totalEnteredCount: updatedOrder.totalEnteredCount ?? 0,
              printedResultsCount: updatedOrder.printedResultsCount ?? 0,
              unprintedCount: updatedOrder.unprintedCount ?? 0,
            });
            router.refresh();
          }}
        />
      )}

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
        className="min-h-[40px] sm:min-h-[36px] px-4 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 font-bold text-xs rounded-pill shadow-2xs transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        title="الرجوع للصفحة السابقة"
      >
        <ArrowLeft className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
        <span>رجوع</span>
      </motion.button>

      <motion.button
        type="button"
        disabled={isGenerating}
        onClick={handleDownloadPdf}
        whileHover={{ scale: 1.03, y: -1 }}
        whileTap={{ scale: 0.95 }}
        transition={springBouncy}
        className="min-h-[40px] sm:min-h-[36px] px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs rounded-pill shadow-sm transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        title="Download PDF directly to your device"
      >
        {isGenerating ? (
          <>
            <Loader2 className="animate-spin w-3.5 h-3.5 text-white shrink-0" />
            <span>Generating PDF...</span>
          </>
        ) : (
          <>
            <FileText className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span>Download PDF</span>
          </>
        )}
      </motion.button>

      <motion.button
        type="button"
        onClick={handlePrintClick}
        whileHover={{ scale: 1.03, y: -1 }}
        whileTap={{ scale: 0.95 }}
        transition={springBouncy}
        className="min-h-[40px] sm:min-h-[36px] px-4 py-1.5 brand-blue-pill hover:brightness-105 text-white font-bold text-xs rounded-pill shadow-brand-blue transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Printer className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
        <span>Print Report</span>
      </motion.button>
    </div>
  );
}
