"use client";

import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { springSmooth } from "./Motion";

export interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const Drawer: React.FC<DrawerProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-sm z-40"
            onClick={onClose}
          />

          {/* Drawer Body */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={springSmooth}
            className="fixed top-0 right-0 h-[100dvh] w-full max-w-[460px] bg-white border-l border-[#EEEEEE] z-50 p-5 sm:p-7 flex flex-col gap-4 shadow-2xl"
          >
            <div className="shrink-0">
              <div className="flex items-center justify-between gap-2 mb-1">
                <h2 className="text-lg sm:text-xl font-semibold text-[#0F0F0F] tracking-tight truncate">{title}</h2>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={onClose}
                  className="w-10 h-10 sm:w-9 sm:h-9 rounded-full bg-[#F4F4F4] hover:bg-[#EEF2FF] text-[#656565] hover:text-[#2953E8] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" strokeWidth={2.2} />
                </button>
              </div>
              {subtitle && <p className="text-xs sm:text-sm text-slate-500">{subtitle}</p>}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto pr-1">
              {children}
            </div>

            {footer && <div className="shrink-0 pt-4 border-t border-slate-200">{footer}</div>}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
