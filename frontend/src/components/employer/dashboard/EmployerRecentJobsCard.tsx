"use client";

import React from "react";
import Link from "next/link";
import { Briefcase, Sparkles } from "lucide-react";
import type { DashboardRecentJobItem } from "@viecngon/types";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/StateViews";

interface EmployerRecentJobsCardProps {
  jobs: DashboardRecentJobItem[];
}

export function EmployerRecentJobsCard({ jobs }: EmployerRecentJobsCardProps) {
  return (
    <div className="xl:col-span-2 bg-surface-card rounded-xl border border-border-default overflow-hidden flex flex-col">
      <div className="p-5 border-b border-border-default flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-text-primary">
          Tin tuyển dụng gần đây
        </h2>
        <Link
          href="/employer-jobs"
          className="text-sm font-semibold text-primary hover:text-primary-hover hover:underline"
        >
          Xem tất cả
        </Link>
      </div>

      <div className="divide-y divide-border-default flex-1">
        {jobs.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Briefcase size={22} />}
              title="Chưa có tin tuyển dụng nào"
              description="Tạo tin tuyển dụng đầu tiên để tiếp cận hàng nghìn ứng viên IT."
              actionLabel="Đăng tin ngay"
              actionHref="/post-job"
            />
          </div>
        ) : (
          jobs.map((job) => (
            <div
              key={job.id}
              className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-muted/50 transition-colors"
            >
              <div className="min-w-0 flex-1 flex items-center gap-2.5">
                <Link
                  href="/employer-jobs"
                  className="font-semibold text-text-primary hover:text-primary text-sm truncate"
                >
                  {job.title}
                </Link>
                {job.isVip && (
                  <StatusBadge
                    type="custom"
                    tone="vip"
                    label={job.adLabel === "DIAMOND" ? "Kim Cương" : "VIP"}
                  />
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-light text-primary border border-primary-subtle tabular-nums">
                  {job.applicationsCount} ứng viên
                </span>
                {job.highMatchCount > 0 && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-ai-light text-ai border border-ai-border tabular-nums">
                    <Sparkles size={11} />
                    {job.highMatchCount} phù hợp cao
                  </span>
                )}
                <StatusBadge type="job" status={job.status} />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
