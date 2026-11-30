"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { springSmooth } from "./Motion";

export interface BadgeProps
  extends Omit<
    React.HTMLAttributes<HTMLSpanElement>,
    "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart"
  > {
  variant?: "completed" | "pending" | "critical" | "neutral" | "cyan" | "blue";
  dot?: boolean;
}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = "neutral", dot = true, children, ...props }, ref) => {
    const variants = {
      completed: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
      pending: "bg-amber-50 text-amber-700 border-amber-200/80",
      critical: "bg-rose-50 text-rose-700 border-rose-200/80 font-bold",
      neutral: "bg-slate-100 text-slate-700 border-slate-200/80",
      cyan: "bg-sky-50 text-sky-700 border-sky-200/80",
      blue: "bg-blue-50 text-blue-700 border-blue-200/80",
    };

    const dotColors = {
      completed: "bg-emerald-500",
      pending: "bg-amber-500",
      critical: "bg-rose-500",
      neutral: "bg-slate-400",
      cyan: "bg-sky-500",
      blue: "bg-blue-600",
    };

    return (
      <motion.span
        ref={ref}
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={springSmooth}
        className={cn(
          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border tracking-wide select-none shadow-xs whitespace-nowrap",
          variants[variant],
          className
        )}
        {...props}
      >
        {dot && (
          <motion.span
            animate={
              variant === "critical" || variant === "completed"
                ? { scale: [1, 1.35, 1], opacity: [1, 0.6, 1] }
                : undefined
            }
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            className={cn("w-1.5 h-1.5 rounded-full shrink-0", dotColors[variant])}
          />
        )}
        {children}
      </motion.span>
    );
  }
);

Badge.displayName = "Badge";
