"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, icon, ...props }, ref) => {
    return (
      <div className="relative flex items-center w-full">
        {icon && (
          <span className="absolute start-3.5 text-slate-400 pointer-events-none flex items-center">
            {icon}
          </span>
        )}
        <input
          ref={ref}
          className={cn(
            "w-full min-h-[44px] sm:min-h-[40px] bg-white border border-[#EAEAEA] rounded-pill text-base sm:text-sm text-[#0F0F0F] placeholder-[#AAAAAA] transition-all duration-150 outline-none shadow-vora-sm",
            "hover:border-[#2953E8]/35 focus:border-[#2953E8] focus:ring-2 focus:ring-[#2953E8]/15",
            icon ? "ps-10 pe-4 py-2" : "px-4 py-2",
            className
          )}
          {...props}
        />
      </div>
    );
  }
);

Input.displayName = "Input";
