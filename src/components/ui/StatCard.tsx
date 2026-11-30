"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Card } from "./Card";
import { springBouncy } from "./Motion";

export interface StatCardProps {
  title: string;
  value: string | number;
  trend?: {
    value: string;
    isUp: boolean;
  };
  icon?: React.ReactNode;
  iconBgColor?: string;
  iconColor?: string;
  className?: string;
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  trend,
  icon,
  iconBgColor = "rgba(37, 99, 235, 0.12)",
  iconColor = "#2563EB",
  className,
  onClick,
}) => {
  return (
    <Card
      hoverable={Boolean(onClick)}
      className={cn("p-4 sm:p-5 flex flex-col justify-between group h-full", className)}
      onClick={onClick}
    >
      <div className="flex items-center justify-between gap-2 mb-3 sm:mb-4">
        {icon && (
          <motion.div
            whileHover={{ scale: 1.1, rotate: 4 }}
            transition={springBouncy}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center shadow-xs shrink-0"
            style={{ backgroundColor: iconBgColor, color: iconColor }}
          >
            {icon}
          </motion.div>
        )}
        {trend && (
          <span
            className={cn(
              "text-[11px] sm:text-xs font-bold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full inline-flex items-center gap-1 shadow-xs border whitespace-nowrap shrink-0",
              trend.isUp
                ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                : "bg-rose-50 text-rose-700 border-rose-200/80"
            )}
          >
            {trend.isUp ? "↑" : "↓"} {trend.value}
          </span>
        )}
      </div>

      <div className="min-w-0">
        <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-800 mb-1">
          {value}
        </div>
        <div className="text-[11px] sm:text-xs font-semibold text-slate-500 leading-snug">
          {title}
        </div>
      </div>
    </Card>
  );
};
