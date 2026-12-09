'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { springBouncy } from '@/components/ui/Motion';

export interface ReportPrintStatusButtonProps {
  orderId: string;
  isPrinted: boolean;
  reportPrintedAt?: string | null;
  reportPrintCount?: number;
  unprintedCount?: number;
  totalEnteredCount?: number;
  compact?: boolean;
  onStatusChanged?: (updatedOrder: any) => void;
}

function formatPrintedDateShort(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('ar-EG', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ReportPrintStatusButton({
  orderId,
  isPrinted,
  reportPrintedAt,
  reportPrintCount = 0,
  unprintedCount = 0,
  totalEnteredCount = 0,
  compact = false,
  onStatusChanged,
}: ReportPrintStatusButtonProps) {
  const [updating, setUpdating] = useState(false);

  const handleToggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (updating) return;

    setUpdating(true);
    try {
      const res = await fetch(`/api/reports/${encodeURIComponent(orderId)}/print-status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          printed: !isPrinted,
          source: 'manual',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.order && onStatusChanged) {
          onStatusChanged(data.order);
        }
      }
    } catch (err) {
      console.error('Failed to toggle print status:', err);
    } finally {
      setUpdating(false);
    }
  };

  const hasNewResults = isPrinted && unprintedCount > 0;
  const formattedTime = formatPrintedDateShort(reportPrintedAt);

  const titleText = isPrinted
    ? hasNewResults
      ? `تمت طباعة التقرير (${formattedTime}) — وتوجد ${unprintedCount} نتائج جديدة لم تُطبع بعد. انقر لإلغاء حالة الطباعة.`
      : `تمت طباعة التقرير${formattedTime ? ` في ${formattedTime}` : ''}${reportPrintCount > 1 ? ` (${reportPrintCount} مرات)` : ''}. انقر لتغيير الحالة.`
    : 'التقرير لم يُطبع بعد (يتحدد تلقائياً عند الطباعة أو التحميل، أو انقر هنا للتحديد يدوياً).';

  const toneClass = hasNewResults
    ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300/90'
    : isPrinted
    ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300/90'
    : 'bg-white/90 hover:bg-slate-100 text-slate-600 border-slate-200/90';

  const checkBoxClass = hasNewResults
    ? 'bg-amber-500 border-amber-500 text-white'
    : isPrinted
    ? 'bg-emerald-600 border-emerald-600 text-white'
    : 'bg-white border-slate-300 text-transparent';

  return (
    <motion.button
      type="button"
      role="checkbox"
      aria-checked={isPrinted}
      disabled={updating}
      onClick={handleToggle}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.96 }}
      transition={springBouncy}
      title={titleText}
      dir="rtl"
      className={`inline-flex items-center gap-1.5 border rounded-pill font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 shadow-2xs ${
        compact
          ? 'min-h-[30px] px-2.5 py-1 text-[11px]'
          : 'min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 text-xs'
      } ${toneClass}`}
    >
      <span
        className={`inline-flex items-center justify-center rounded-full border shrink-0 transition-colors ${
          compact ? 'w-4 h-4' : 'w-4.5 h-4.5'
        } ${checkBoxClass}`}
      >
        {isPrinted ? (
          <Check className="w-2.5 h-2.5" strokeWidth={3} />
        ) : (
          <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
        )}
      </span>

      {compact ? (
        hasNewResults ? (
          <span>مطبوع (+{unprintedCount} جديد)</span>
        ) : isPrinted ? (
          <span>تمت الطباعة</span>
        ) : (
          <span>لم يُطبع</span>
        )
      ) : hasNewResults ? (
        <span>
          تمت الطباعة جزئياً ({totalEnteredCount - unprintedCount}/{totalEnteredCount} مطبوع)
        </span>
      ) : isPrinted ? (
        <span>
          تمت طباعة التقرير{reportPrintCount > 1 ? ` (${reportPrintCount})` : ''}
        </span>
      ) : (
        <span>لم يُطبع بعد</span>
      )}
    </motion.button>
  );
}
