"use client";

import React from "react";
import { MetricCardSkeleton } from "@/components/ui/StateViews";

export function EmployerDashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <div className="h-36 bg-primary-dark/90 border border-slate-800 rounded-2xl animate-pulse" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCardSkeleton />
        <MetricCardSkeleton />
        <MetricCardSkeleton />
        <MetricCardSkeleton />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 h-88 bg-surface-card border border-border-default rounded-xl p-6 animate-pulse flex flex-col justify-between">
          <div className="h-5 w-48 bg-surface-muted rounded" />
          <div className="h-44 w-full bg-surface-muted rounded-lg" />
          <div className="grid grid-cols-4 gap-3">
            <div className="h-16 bg-surface-muted rounded-xl" />
            <div className="h-16 bg-surface-muted rounded-xl" />
            <div className="h-16 bg-surface-muted rounded-xl" />
            <div className="h-16 bg-surface-muted rounded-xl" />
          </div>
        </div>
        <div className="xl:col-span-1 h-88 bg-surface-card border border-border-default rounded-xl p-6 animate-pulse flex flex-col gap-3">
          <div className="h-5 w-40 bg-surface-muted rounded mb-2" />
          <div className="h-20 bg-surface-muted rounded-xl" />
          <div className="h-20 bg-surface-muted rounded-xl" />
          <div className="h-20 bg-surface-muted rounded-xl" />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 h-72 bg-surface-card border border-border-default rounded-xl animate-pulse" />
        <div className="xl:col-span-1 h-72 bg-surface-card border border-border-default rounded-xl animate-pulse" />
      </div>
    </div>
  );
}
