import React from 'react';

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = '' }: SkeletonProps) {
  return <div aria-hidden="true" className={`apple-skeleton rounded-xl ${className}`} />;
}

export function StatGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="glass-light-card rounded-[24px] p-4 sm:p-5 border border-white/90 space-y-3 min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-3.5 w-16 sm:w-32 rounded-full flex-1 max-w-[120px]" />
            <Skeleton className="w-9 h-9 rounded-2xl shrink-0" />
          </div>
          <Skeleton className="h-7 w-16 sm:w-20 rounded-lg" />
          <Skeleton className="h-3 w-20 max-w-full rounded-full" />
        </div>
      ))}
    </div>
  );
}

/**
 * Dual-layout skeleton: sleek touch cards on phones (< md) and structured rows on desktop (md+).
 */
export function RowsListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading records">
      {/* Mobile Phone Card Skeletons */}
      <div className="md:hidden divide-y divide-slate-100 p-3 space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="bg-white/80 rounded-2xl p-4 border border-slate-200/70 space-y-3 shadow-2xs"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Skeleton className="h-6 w-12 rounded-full" />
                <Skeleton className="h-4 w-24 rounded-full" />
              </div>
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="h-5 w-44 rounded-lg" />
            <div className="flex flex-wrap gap-1.5">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-5 w-24 rounded-full" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Skeleton className="h-10 w-full rounded-full" />
              <Skeleton className="h-10 w-full rounded-full" />
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table Row Skeletons */}
      <div className="hidden md:block divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="px-4 py-4 flex items-center justify-between gap-4">
            <Skeleton className="h-6 w-20 rounded-full shrink-0" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-4 w-48 rounded-lg" />
              <Skeleton className="h-3 w-32 rounded-full" />
            </div>
            <div className="hidden lg:flex items-center gap-1.5">
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
            <Skeleton className="h-6 w-24 rounded-full shrink-0" />
            <div className="flex items-center gap-1.5 shrink-0">
              <Skeleton className="h-8 w-20 rounded-full" />
              <Skeleton className="h-8 w-16 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="glass-light-surface rounded-[28px] p-6 sm:p-8 border border-white/90 space-y-4">
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-6 w-56 rounded-full" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
        <Skeleton className="h-8 w-72 sm:w-96 rounded-xl" />
        <Skeleton className="h-4 w-full max-w-xl rounded-full" />
        <div className="flex flex-wrap gap-3 pt-1">
          <Skeleton className="h-10 w-44 rounded-full" />
          <Skeleton className="h-10 w-44 rounded-full" />
        </div>
      </div>

      <StatGridSkeleton count={4} />

      <div className="glass-light-surface rounded-[28px] p-5 sm:p-6 border border-white/90 space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-44 rounded-lg" />
          <Skeleton className="h-8 w-32 rounded-full" />
        </div>
        <RowsListSkeleton rows={5} />
      </div>
    </div>
  );
}

export function WorkstationSkeleton() {
  return (
    <div className="space-y-4 max-w-7xl mx-auto pb-12">
      <div className="glass-light-surface rounded-[28px] p-5 border border-white/90 flex flex-col sm:flex-row justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-7 w-60 rounded-xl" />
          <Skeleton className="h-4 w-80 max-w-full rounded-full" />
        </div>
        <Skeleton className="h-11 w-40 rounded-full self-start sm:self-center" />
      </div>

      <div className="glass-panel rounded-2xl p-3.5 border border-slate-200/80 flex flex-wrap gap-3 items-center justify-between">
        <Skeleton className="h-10 flex-1 min-w-[200px] rounded-full" />
        <Skeleton className="h-10 w-56 rounded-full" />
      </div>

      <div className="glass-panel rounded-3xl border border-slate-200/80 overflow-hidden">
        <RowsListSkeleton rows={6} />
      </div>
    </div>
  );
}

export function PatientsSkeleton() {
  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-12">
      <div className="glass-light-surface rounded-[28px] p-5 border border-white/90 flex flex-col sm:flex-row justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-7 w-64 rounded-xl" />
          <Skeleton className="h-4 w-72 max-w-full rounded-full" />
        </div>
        <Skeleton className="h-11 w-48 rounded-full self-start sm:self-center" />
      </div>

      <div className="glass-light-surface rounded-[28px] p-5 border border-white/90 flex flex-col md:flex-row gap-3 items-center">
        <Skeleton className="h-11 flex-1 w-full rounded-full" />
        <Skeleton className="h-11 w-36 rounded-full" />
      </div>

      <div className="glass-light-surface rounded-[28px] border border-white/85 overflow-hidden">
        <RowsListSkeleton rows={6} />
      </div>
    </div>
  );
}

export function OrderBuilderSkeleton() {
  return (
    <div className="space-y-3 max-w-7xl mx-auto pb-8">
      <div className="glass-light-surface rounded-3xl p-4 border border-white/85 grid grid-cols-1 lg:grid-cols-12 gap-3">
        <Skeleton className="lg:col-span-4 h-24 rounded-2xl" />
        <Skeleton className="lg:col-span-5 h-24 rounded-2xl" />
        <Skeleton className="lg:col-span-3 h-24 rounded-2xl" />
      </div>
      <div className="flex flex-col lg:flex-row gap-3">
        <div className="w-full lg:w-96 glass-light-surface rounded-3xl p-4 border border-white/85 space-y-3">
          <Skeleton className="h-7 w-40 rounded-lg" />
          <Skeleton className="h-14 w-full rounded-2xl" />
          <Skeleton className="h-14 w-full rounded-2xl" />
          <Skeleton className="h-11 w-full rounded-full" />
        </div>
        <div className="flex-1 glass-light-surface rounded-3xl p-4 border border-white/85 space-y-4">
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-10 flex-1 min-w-[200px] rounded-xl" />
            <Skeleton className="h-10 w-44 rounded-full" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {Array.from({ length: 8 }).map((_, idx) => (
              <Skeleton key={idx} className="h-20 rounded-2xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function DetailPageSkeleton() {
  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-12">
      <div className="glass-light-surface rounded-[28px] p-5 border border-white/90 space-y-3">
        <div className="flex justify-between items-center gap-3">
          <Skeleton className="h-7 w-56 rounded-xl" />
          <Skeleton className="h-9 w-28 rounded-full" />
        </div>
        <Skeleton className="h-4 w-72 max-w-full rounded-full" />
      </div>
      <StatGridSkeleton count={4} />
      <div className="glass-light-surface rounded-[28px] p-5 border border-white/85 space-y-3">
        <RowsListSkeleton rows={5} />
      </div>
    </div>
  );
}

export function ReportSkeleton() {
  return (
    <div className="space-y-5 max-w-4xl mx-auto pb-12">
      <div className="bg-white/90 p-4 rounded-xl border border-slate-200 flex flex-wrap justify-between items-center gap-3">
        <Skeleton className="h-9 w-28 rounded-lg" />
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-9 w-28 rounded-lg" />
          <Skeleton className="h-9 w-28 rounded-lg" />
        </div>
      </div>
      <div className="bg-white p-4 sm:p-10 rounded-2xl border border-slate-200 shadow-lg space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border-b border-slate-200 pb-4">
          <div className="space-y-2 w-full sm:w-auto min-w-0">
            <Skeleton className="h-7 w-full sm:w-64 rounded-lg" />
            <Skeleton className="h-5 w-48 max-w-full rounded-lg" />
          </div>
          <Skeleton className="h-14 w-full sm:w-36 rounded-lg shrink-0" />
        </div>
        <div className="grid grid-cols-1 min-[440px]:grid-cols-2 sm:grid-cols-4 gap-3">
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
        </div>
        <RowsListSkeleton rows={6} />
      </div>
    </div>
  );
}
