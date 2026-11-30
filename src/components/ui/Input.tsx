"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { springSmooth } from "./Motion";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, icon, ...props }, ref) => {
    return (
      <motion.div
        whileFocus={{ scale: 1.005 }}
        transition={springSmooth}
        className="relative flex items-center w-full"
      >
        {icon && (
          <span className="absolute start-3.5 text-slate-400 pointer-events-none flex items-center">
            {icon}
          </span>
        )}
        <input
          ref={ref}
          className={cn(
            "w-full min-h-[44px] sm:min-h-[40px] bg-white/85 backdrop-blur-md border border-slate-200/90 rounded-pill text-base sm:text-sm text-slate-900 placeholder-slate-400 transition-all duration-200 outline-none shadow-2xs",
            "focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20",
            icon ? "ps-10 pe-4 py-2.5" : "px-4 py-2.5",
            className
          )}
          {...props}
        />
      </motion.div>
    );
  }
);

Input.displayName = "Input";
