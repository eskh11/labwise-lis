'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { MotionModal, easeApple } from './Motion';

export type ToastVariant = 'info' | 'success' | 'warning' | 'error';

interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

interface ConfirmOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

interface FeedbackContextValue {
  notify: (message: string, variant?: ToastVariant) => void;
  confirm: (options: ConfirmOptions | string) => Promise<boolean>;
}

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

function inferVariant(message: string): ToastVariant {
  if (/تم|نجاح|بنجاح|حفظ/.test(message) && !/فشل|خطأ|تعذر/.test(message)) {
    return 'success';
  }
  if (/فشل|خطأ|تعذر|غير مسموح|غير صالح|error/i.test(message)) {
    return 'error';
  }
  if (/يرجى|تحذير|يجب|أولاً|اولاً|مطلوب/.test(message)) {
    return 'warning';
  }
  return 'info';
}

const TOAST_STYLES: Record<ToastVariant, string> = {
  info: 'bg-white border-blue-200 text-slate-900',
  success: 'bg-emerald-50 border-emerald-200 text-emerald-950',
  warning: 'bg-amber-50 border-amber-200 text-amber-950',
  error: 'bg-rose-50 border-rose-200 text-rose-950',
};

const TOAST_ICONS: Record<ToastVariant, React.ReactNode> = {
  info: <Info className="w-4 h-4 text-[#2953E8] shrink-0" />,
  success: <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />,
  warning: <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />,
  error: <XCircle className="w-4 h-4 text-rose-600 shrink-0" />,
};

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<{
    options: ConfirmOptions;
    resolve: (ok: boolean) => void;
  } | null>(null);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, variant?: ToastVariant) => {
      const clean = String(message || '').trim();
      if (!clean) return;
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const resolvedVariant = variant || inferVariant(clean);
      setToasts((prev) => [...prev.slice(-3), { id, message: clean, variant: resolvedVariant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, resolvedVariant === 'error' ? 5200 : 3600);
    },
    []
  );

  const confirm = useCallback((input: ConfirmOptions | string) => {
    const options: ConfirmOptions =
      typeof input === 'string'
        ? { message: input, danger: /حذف|نهائياً|إلغاء/.test(input) }
        : input;
    return new Promise<boolean>((resolve) => {
      setConfirmState({ options, resolve });
    });
  }, []);

  const settleConfirm = (result: boolean) => {
    setConfirmState((current) => {
      if (current) current.resolve(result);
      return null;
    });
  };

  return (
    <FeedbackContext.Provider value={{ notify, confirm }}>
      {children}

      {/* Accessible Non-Blocking Toast Stack */}
      <div
        dir="rtl"
        aria-live="polite"
        aria-atomic="false"
        className="fixed bottom-4 left-4 right-4 sm:right-auto sm:left-5 sm:max-w-sm z-[10000] flex flex-col gap-2 pointer-events-none no-print"
      >
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.2, ease: easeApple }}
              role={toast.variant === 'error' ? 'alert' : 'status'}
              className={`pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-2xl border shadow-lg text-xs font-bold leading-relaxed ${TOAST_STYLES[toast.variant]}`}
            >
              <span className="mt-0.5">{TOAST_ICONS[toast.variant]}</span>
              <span className="flex-1 whitespace-pre-line">{toast.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="إغلاق التنبيه"
                className="p-0.5 rounded-full hover:bg-black/5 text-slate-500 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Unified Confirm Modal */}
      <MotionModal
        isOpen={Boolean(confirmState)}
        onClose={() => settleConfirm(false)}
        className="max-w-md w-full"
        zIndexClass="z-[10001]"
        ariaLabel={confirmState?.options.title || 'تأكيد الإجراء'}
      >
        {confirmState && (
          <div dir="rtl" className="p-5 sm:p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                  confirmState.options.danger
                    ? 'bg-rose-100 text-rose-600'
                    : 'bg-[#EEF2FF] text-[#2953E8]'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0 space-y-1">
                <h3 className="text-sm font-extrabold text-slate-900">
                  {confirmState.options.title || 'تأكيد الإجراء'}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                  {confirmState.options.message}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => settleConfirm(false)}
                className="min-h-[40px] px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
              >
                {confirmState.options.cancelLabel || 'إلغاء'}
              </button>
              <button
                type="button"
                onClick={() => settleConfirm(true)}
                className={`min-h-[40px] px-5 py-2 rounded-full text-white text-xs font-bold shadow-sm transition-colors cursor-pointer ${
                  confirmState.options.danger
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-[#2953E8] hover:bg-[#1F43C3]'
                }`}
              >
                {confirmState.options.confirmLabel || 'تأكيد'}
              </button>
            </div>
          </div>
        )}
      </MotionModal>
    </FeedbackContext.Provider>
  );
}

export function useFeedback(): FeedbackContextValue {
  const ctx = useContext(FeedbackContext);
  if (ctx) return ctx;
  return {
    notify: (msg) => {
      if (typeof window !== 'undefined') window.alert(msg);
    },
    confirm: async (input) => {
      const message = typeof input === 'string' ? input : input.message;
      return typeof window !== 'undefined' ? window.confirm(message) : false;
    },
  };
}
