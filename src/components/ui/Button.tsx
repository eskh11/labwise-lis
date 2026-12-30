"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart"
  > {
  variant?: "primary" | "secondary" | "dark" | "danger" | "ghost" | "blue";
  size?: "sm" | "md" | "lg";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", children, disabled, ...props }, ref) => {
    const baseStyles =
      "inline-flex items-center justify-center font-bold rounded-pill transition-[background-color,border-color,color,box-shadow,transform] duration-150 disabled:opacity-50 disabled:pointer-events-none select-none cursor-pointer whitespace-nowrap touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2953E8]/50 focus-visible:ring-offset-2";

    const variants = {
      primary: "bg-[#2953E8] text-white hover:bg-[#1F43C3] border border-[#2953E8] shadow-brand-blue hover:shadow-minimal-hover",
      blue: "bg-[#2953E8] text-white hover:bg-[#1F43C3] border border-[#2953E8] shadow-brand-blue hover:shadow-minimal-hover",
      dark: "bg-[#09268A] text-white hover:bg-[#071D6B] border border-[#09268A] shadow-vora-card",
      secondary: "bg-[#E7ECFF] text-[#2953E8] hover:bg-[#DCE4FF] border border-transparent",
      danger: "bg-[#FFEBEB] text-[#C81E1E] border border-transparent hover:bg-[#FFD8D5]",
      ghost: "text-[#595959] hover:text-[#0F0F0F] hover:bg-[#F4F4F4]",
    };

    const sizes = {
      sm: "min-h-[36px] sm:min-h-[32px] px-3.5 py-1.5 text-xs gap-1.5",
      md: "min-h-[42px] sm:min-h-[38px] px-5 py-2 text-sm gap-2",
      lg: "min-h-[48px] px-6 py-2.5 text-base gap-2.5",
    };

    return (
      <motion.button
        ref={ref}
        disabled={disabled}
        whileTap={disabled ? undefined : { scale: 0.985 }}
        transition={{ duration: 0.1 }}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {children}
      </motion.button>
    );
  }
);

Button.displayName = "Button";
