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
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={isInteractive ? { y: -3 } : undefined}
        whileTap={onClick ? { scale: 0.985 } : undefined}
        transition={springSmooth}
        onClick={onClick}
        className={cn(
          "glass-light-card rounded-2xl p-4 sm:p-6 text-slate-800",
          isInteractive && "hover:shadow-light-card-hover cursor-pointer",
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
