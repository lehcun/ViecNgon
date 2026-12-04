"use client";

import React from "react";
import {
  ArrowDown,
  ArrowUp,
  BadgeCheck,
  Briefcase,
  Clock,
  Hourglass,
  TrendingUp,
  Users,
} from "lucide-react";
import type { EmployerDashboardOverviewResponse } from "@viecngon/types";
import { StatusBadge } from "@/components/ui/StatusBadge";

interface EmployerKpiGridProps {
  kpis: EmployerDashboardOverviewResponse["kpis"];
}

export function EmployerKpiGrid({ kpis }: EmployerKpiGridProps) {
  const appsChange = kpis.totalApplications.percentChangeThisWeek;

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="bg-surface-card rounded-xl p-5 border border-border-default hover:border-border-strong transition-colors flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-text-muted font-bold uppercase tracking-wider">
            Tổng số tin đăng
          </span>
          <div className="w-9 h-9 rounded-lg bg-primary-light flex items-center justify-center text-primary shrink-0">
            <Briefcase size={18} />
          </div>
        </div>
        <div className="mt-4 flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-bold text-text-primary tracking-tight tabular-nums">
              {kpis.totalJobs.count}
            </span>
            <span className="text-xs text-text-muted font-medium">tin</span>
          </div>
          {kpis.totalJobs.changeThisMonth > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success-light text-success-text text-xs font-semibold tabular-nums">
              <TrendingUp size={12} />+{kpis.totalJobs.changeThisMonth} tháng này
            </span>
          )}
        </div>
      </div>

      <div className="bg-surface-card rounded-xl p-5 border border-border-default hover:border-border-strong transition-colors flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-text-muted font-bold uppercase tracking-wider">
            Đang hiển thị
          </span>
          <div className="w-9 h-9 rounded-lg bg-success-light flex items-center justify-center text-success-text shrink-0">
            <BadgeCheck size={18} />
          </div>
        </div>
        <div className="mt-4 flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-bold text-text-primary tracking-tight tabular-nums">
              {kpis.activeJobs.count}
            </span>
            <span className="text-xs text-text-muted font-medium">vị trí</span>
          </div>
          <StatusBadge type="custom" tone="success" label="Hoạt động" />
        </div>
      </div>

      <div className="bg-surface-card rounded-xl p-5 border border-border-default hover:border-border-strong transition-colors flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-text-muted font-bold uppercase tracking-wider">
            Chờ kiểm duyệt
          </span>
          <div className="w-9 h-9 rounded-lg bg-warning-light flex items-center justify-center text-warning-text shrink-0">
            <Hourglass size={18} />
          </div>
        </div>
        <div className="mt-4 flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-bold text-text-primary tracking-tight tabular-nums">
              {kpis.pendingJobs.count}
            </span>
            <span className="text-xs text-text-muted font-medium">tin</span>
          </div>
          <div className="flex items-center gap-1 text-text-muted text-xs font-medium">
            <Clock size={12} />
            <span>{kpis.pendingJobs.avgReviewTimeText}</span>
          </div>
        </div>
      </div>

      <div className="bg-surface-card rounded-xl p-5 border border-border-default hover:border-border-strong transition-colors flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-text-muted font-bold uppercase tracking-wider">
            Tổng hồ sơ ứng tuyển
          </span>
          <div className="w-9 h-9 rounded-lg bg-info-light flex items-center justify-center text-info-text shrink-0">
            <Users size={18} />
          </div>
        </div>
        <div className="mt-4 flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-bold text-text-primary tracking-tight tabular-nums">
              {kpis.totalApplications.count}
            </span>
            <span className="text-xs text-text-muted font-medium">CV</span>
          </div>
          {appsChange !== 0 && (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold tabular-nums ${
                appsChange > 0
                  ? "bg-success-light text-success-text"
                  : "bg-danger-light text-danger-text"
              }`}
            >
              {appsChange > 0 ? <ArrowUp size={12} /> : <ArrowDown size={12} />}
              {appsChange > 0 ? `+${appsChange}%` : `${appsChange}%`} tuần này
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
