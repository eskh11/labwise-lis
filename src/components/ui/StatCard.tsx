"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { Card } from "./Card";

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
  iconBgColor = "#ECF0FF",
  iconColor = "#2953E8",
  className,
  onClick,
}) => {
  return (
    <Card
      hoverable={Boolean(onClick)}
      className={cn("p-4 sm:p-6 flex flex-col justify-between group h-full rounded-[20px]", className)}
      onClick={onClick}
    >
      <div className="flex flex-col-reverse sm:flex-row sm:items-start sm:justify-between gap-2.5 sm:gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-2xl sm:text-[38px] leading-none font-semibold tracking-tight text-[#0F0F0F] mb-1.5 sm:mb-2">
            {value}
          </div>
          <div className="text-xs sm:text-[13px] font-medium text-[#404040] leading-snug">
            {title}
          </div>
          {trend && (
            <span
              className={cn(
                "mt-2 sm:mt-2.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 whitespace-nowrap",
                trend.isUp
                  ? "bg-[#E2FFE7] text-[#379941]"
                  : "bg-[#FFEBEB] text-[#FF4C41]"
              )}
            >
              {trend.isUp ? "↑" : "↓"} {trend.value}
            </span>
          )}
        </div>
        {icon && (
          <div
            className="w-10 h-10 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105"
            style={{ backgroundColor: iconBgColor, color: iconColor }}
          >
            {icon}
          </div>
        )}
      </div>
    </Card>
  );
};
