"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { springSmooth } from "./Motion";

export interface CardProps
  extends Omit<
    React.HTMLAttributes<HTMLDivElement>,
    "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart"
  > {
  hoverable?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, hoverable = false, children, onClick, ...props }, ref) => {
    const isInteractive = hoverable || Boolean(onClick);
    return (
      <motion.div
        ref={ref}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        whileTap={onClick ? { scale: 0.992 } : undefined}
        transition={{ duration: 0.16 }}
        onClick={onClick}
        className={cn(
          "bg-white rounded-[20px] border border-[#F0F0F0] shadow-vora-card p-5 sm:p-6 text-[#0F0F0F] transition-[background-color,border-color,color,box-shadow,transform] duration-150",
          isInteractive && "hover:border-[#2953E8]/35 hover:shadow-minimal-hover cursor-pointer",
          className
        )}
        {...props}
      >
        {children}
      </motion.div>
    );
  }
);

Card.displayName = "Card";
