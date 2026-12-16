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
      completed: "bg-[#E2FFE7] text-[#379941] border-transparent",
      pending: "bg-[#FFF2EB] text-[#D2843C] border-transparent",
      critical: "bg-[#FFEBEB] text-[#FF4C41] border-transparent font-bold",
      neutral: "bg-[#F4F4F4] text-[#656565] border-transparent",
      cyan: "bg-[#E8FAFC] text-[#379981] border-transparent",
      blue: "bg-[#EEF2FF] text-[#2953E8] border-transparent",
    };

    const dotColors = {
      completed: "bg-[#54D969]",
      pending: "bg-[#FFAB2D]",
      critical: "bg-[#FF4C41]",
      neutral: "bg-[#9B9B9B]",
      cyan: "bg-[#29D1E8]",
      blue: "bg-[#2953E8]",
    };

    return (
      <motion.span
        ref={ref}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.15 }}
        className={cn(
          "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border tracking-wide select-none whitespace-nowrap",
          variants[variant],
          className
        )}
        {...props}
      >
        {dot && (
          <span
            className={cn(
              "w-1.5 h-1.5 rounded-full shrink-0",
              variant === "critical" && "animate-pulse",
              dotColors[variant]
            )}
          />
        )}
        {children}
      </motion.span>
    );
  }
);

Badge.displayName = "Badge";
