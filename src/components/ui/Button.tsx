"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { springBouncy } from "./Motion";

export interface ButtonProps
  extends Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart"
  > {
  variant?: "primary" | "secondary" | "danger" | "ghost" | "blue";
  size?: "sm" | "md" | "lg";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", children, disabled, ...props }, ref) => {
    const baseStyles =
      "inline-flex items-center justify-center font-semibold rounded-pill transition-colors duration-200 disabled:opacity-50 disabled:pointer-events-none select-none cursor-pointer whitespace-nowrap";

    const variants = {
      primary: "brand-blue-pill text-white hover:brightness-105 shadow-brand-blue",
      blue: "brand-blue-pill text-white hover:brightness-105 shadow-brand-blue",
      secondary: "bg-white/85 text-slate-700 hover:bg-white hover:text-slate-900 border border-slate-200/90 shadow-sm",
      danger: "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100",
      ghost: "text-slate-600 hover:text-slate-900 hover:bg-black/[0.04]",
    };

    const sizes = {
      sm: "min-h-[38px] sm:min-h-[32px] px-3.5 py-1.5 text-xs gap-1.5",
      md: "min-h-[44px] sm:min-h-[40px] px-5 py-2.5 text-sm gap-2",
      lg: "min-h-[48px] px-6 py-3 text-base gap-2.5",
    };

    return (
      <motion.button
        ref={ref}
        disabled={disabled}
        whileHover={disabled ? undefined : { scale: 1.02 }}
        whileTap={disabled ? undefined : { scale: 0.95 }}
        transition={springBouncy}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {children}
      </motion.button>
    );
  }
);

Button.displayName = "Button";
