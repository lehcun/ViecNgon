"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, ChevronRight } from "lucide-react";
import type { DashboardActionQueue, EmployerScope } from "@viecngon/types";

interface EmployerActionQueueCardProps {
  queue: DashboardActionQueue;
  effectiveScope?: EmployerScope;
  canSwitchScope?: boolean;
}

export function EmployerActionQueueCard({
  queue,
  effectiveScope,
  canSwitchScope = false,
}: EmployerActionQueueCardProps) {
  const companyQuery =
    canSwitchScope && effectiveScope === "company" ? "&scope=company" : "";
  const jobsScopeQuery =
    canSwitchScope && effectiveScope === "company" ? "?scope=company" : "";
  const interviewSubtitle =
    queue.todayInterviewsCount > 0
      ? `${queue.todayInterviewTimes.slice(0, 3).join(" & ") || "Trong hôm nay"} • ${
          queue.hasOnlineInterviewToday ? "Google Meet" : "Trực tiếp"
        }`
      : "Chưa có lịch phỏng vấn nào trong hôm nay";

  const expiringSubtitle =
    queue.expiringJobsCount > 0 && queue.nearestExpiringJob
      ? `Còn ${queue.nearestExpiringJob.daysLeft} ngày • ${queue.nearestExpiringJob.title}`
      : "Không có tin nào hết hạn trong 3 ngày tới";

  const unreviewedSubtitle =
    queue.unreviewedApplicationsCount > 0
      ? queue.highMatchUnreviewedCount > 0
        ? `AI gợi ý ${queue.highMatchUnreviewedCount} ứng viên ≥ 85% phù hợp`
        : "Kiểm tra và phản hồi sớm để tăng tỷ lệ nhận việc"
      : "Tất cả hồ sơ mới đã được kiểm tra";

  const items = [
    {
      id: "unreviewed",
      href: `/applications?status=CHO_DUYET&quick=unreviewed${companyQuery}`,
      count: queue.unreviewedApplicationsCount,
      title: `${queue.unreviewedApplicationsCount} hồ sơ mới chưa xem`,
      subtitle: unreviewedSubtitle,
      dotClass: "bg-ai",
    },
    {
      id: "interviews",
      href: `/applications?quick=interviews${companyQuery}`,
      count: queue.todayInterviewsCount,
      title: `${queue.todayInterviewsCount} lịch phỏng vấn hôm nay`,
      subtitle: interviewSubtitle,
      dotClass: "bg-primary",
    },
    {
      id: "expiring",
      href: `/employer-jobs${jobsScopeQuery}`,
      count: queue.expiringJobsCount,
      title: `${queue.expiringJobsCount} tin tuyển dụng sắp hết hạn`,
      subtitle: expiringSubtitle,
      dotClass: "bg-warning",
    },
  ];

  return (
    <div className="xl:col-span-1 bg-surface-card rounded-xl border border-border-default p-5 md:p-6 flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-bold text-text-primary">
          Cần xử lý hôm nay
        </h2>
      </div>

      <div className="flex flex-col gap-3 flex-1 justify-center">
        {items.map((item) => {
          const isZero = item.count === 0;
          return (
            <Link
              key={item.id}
              href={item.href}
              className={`group rounded-xl border p-4 flex items-center justify-between gap-3 transition-colors ${
                isZero
                  ? "bg-success-soft/60 border-success-border/70 hover:bg-success-soft"
                  : "bg-surface-page/70 border-border-default hover:border-primary/40 hover:bg-primary-light/30"
              }`}
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <span
                  className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                    isZero ? "bg-success" : item.dotClass
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-text-primary leading-snug">
                      {item.title}
                    </p>
                    {isZero && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-light text-success-text text-[11px] font-semibold">
                        <CheckCircle2 size={11} />
                        Không có việc tồn
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-text-muted mt-1 line-clamp-1">
                    {item.subtitle}
                  </p>
                </div>
              </div>
              <ChevronRight
                size={16}
                className="text-text-placeholder group-hover:text-primary transition-colors shrink-0"
              />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
