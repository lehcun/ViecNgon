"use client";

import React from "react";
import Link from "next/link";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  CircleDollarSign,
  Crown,
  Flame,
  Heart,
  MapPin,
} from "lucide-react";
import type { CompanyActiveJobItem } from "@viecngon/types";
import { EmptyState } from "@/components/ui/StateViews";
import { formatRelativeTimeVN, stripHtmlTags } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface CompanyDetailJobsTabProps {
  activeJobs: CompanyActiveJobItem[];
  savedJobIds: Set<string>;
  onToggleSaveJob: (jobId: string) => void;
}

export function CompanyDetailJobsTab({
  activeJobs,
  savedJobIds,
  onToggleSaveJob,
}: CompanyDetailJobsTabProps) {
  if (activeJobs.length === 0) {
    return (
      <div className="bg-surface-card rounded-xl border border-border-default p-6">
        <EmptyState
          icon={<Briefcase size={22} />}
          title="Chưa có vị trí đang tuyển"
          description="Hiện tại doanh nghiệp này chưa có tin tuyển dụng mở. Hãy theo dõi để nhận email khi có tin mới."
          actionLabel="Xem việc làm khác"
          actionHref="/jobs"
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {activeJobs.map((job) => {
        const badge =
          job.promotionBadge ??
          ((job.priorityLevel ?? 0) >= 4
            ? "DIAMOND"
            : (job.priorityLevel ?? 0) === 3
              ? "SUPER_HOT"
              : (job.priorityLevel ?? 0) === 2
                ? "HOT"
                : null);
        const isWarm =
          badge === "SUPER_HOT" || badge === "DIAMOND" || badge === "HOT";
        const highlights =
          job.highlights && job.highlights.length > 0
            ? job.highlights
            : job.benefits
              ? stripHtmlTags(job.benefits)
                  .split(/[;\n•]+/)
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .slice(0, 3)
              : [];
        const isSaved = savedJobIds.has(job.id);

        return (
          <article
            key={job.id}
            className={cn(
              "relative rounded-xl border p-5 sm:p-6 transition-all hover:shadow-md hover:border-primary/50",
              isWarm
                ? "bg-[#FFF5EE] border-vip-border"
                : "bg-surface-card border-border-default",
            )}
          >
            <div className="absolute top-3 -right-1.5 z-10 select-none">
              <div
                className={cn(
                  "inline-flex items-center gap-1 px-2.5 py-1 rounded-l-md rounded-tr-md text-[11px] font-bold tracking-wide uppercase shadow-xs",
                  badge === "DIAMOND"
                    ? "bg-ai text-white"
                    : badge === "SUPER_HOT"
                      ? "bg-danger text-white"
                      : badge === "HOT"
                        ? "bg-vip text-white"
                        : "bg-primary text-white",
                )}
              >
                {badge === "DIAMOND" && <Crown size={11} />}
                {badge === "SUPER_HOT" && (
                  <Flame size={11} className="fill-warning-light" />
                )}
                {badge === "HOT" && <Flame size={11} />}
                <span>
                  {badge === "DIAMOND"
                    ? "DIAMOND"
                    : badge === "SUPER_HOT"
                      ? "SUPER HOT"
                      : badge === "HOT"
                        ? "HOT"
                        : "MỚI ĐĂNG"}
                </span>
              </div>
              <span
                aria-hidden="true"
                className={cn(
                  "block ml-auto w-0 h-0 border-t-[6px] border-r-[6px] border-r-transparent",
                  badge === "DIAMOND"
                    ? "border-t-indigo-900"
                    : badge === "SUPER_HOT"
                      ? "border-t-danger-hover"
                      : badge === "HOT"
                        ? "border-t-orange-800"
                        : "border-t-primary-active",
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              <div
                className={cn(
                  "min-w-0",
                  highlights.length > 0 ? "md:col-span-7" : "md:col-span-12",
                )}
              >
                <p className="text-xs text-text-muted mb-1.5 pr-28">
                  Đăng {formatRelativeTimeVN(job.postedAt)}
                </p>
                <Link
                  href={`/jobs/${job.slug}`}
                  className="text-lg font-bold text-text-primary hover:text-primary transition-colors line-clamp-2 leading-snug block pr-20 md:pr-4"
                >
                  {job.title}
                </Link>
                <div className="mt-2.5 flex items-center gap-1.5 text-sm font-bold text-success-text tabular-nums">
                  <CircleDollarSign size={16} className="text-success shrink-0" />
                  <span>{job.salaryDisplay || "Thỏa thuận"}</span>
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-text-secondary">
                  {job.level && (
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Briefcase size={13} className="text-text-placeholder shrink-0" />
                      <span className="underline decoration-border-strong underline-offset-2">
                        {job.level}
                      </span>
                    </span>
                  )}
                  {job.level && job.workModel && (
                    <span className="text-text-placeholder">•</span>
                  )}
                  {job.workModel && (
                    <span className="inline-flex items-center gap-1 font-medium">
                      <Building2 size={13} className="text-text-placeholder shrink-0" />
                      <span>{job.workModel}</span>
                    </span>
                  )}
                </div>
                {job.skills.length > 0 && (
                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {job.skills.slice(0, 4).map((skill) => (
                      <span
                        key={skill}
                        className="text-xs font-medium bg-surface-card text-text-secondary border border-border-default px-2.5 py-0.5 rounded-full"
                      >
                        {skill}
                      </span>
                    ))}
                    {job.skills.length > 4 && (
                      <span className="text-xs font-medium bg-surface-card text-text-muted border border-border-default px-2 py-0.5 rounded-full">
                        +{job.skills.length - 4}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {highlights.length > 0 && (
                <div className="md:col-span-5 md:pt-7 md:border-l md:border-dashed md:border-border-default md:pl-5 flex flex-col justify-center gap-2">
                  {highlights.map((item, idx) => (
                    <div
                      key={`${job.id}-hl-${idx}`}
                      className="flex items-start gap-2 text-xs text-text-secondary leading-relaxed"
                    >
                      <CheckCircle2 size={14} className="text-primary shrink-0 mt-0.5" />
                      <span className="line-clamp-2">{item}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-border-default/80 flex items-center justify-between gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 text-text-secondary font-medium">
                <MapPin size={13} className="text-text-placeholder shrink-0" />
                <span>{job.location || "Việt Nam"}</span>
              </span>
              <button
                type="button"
                onClick={() => onToggleSaveJob(job.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 font-medium transition-colors",
                  isSaved ? "text-danger" : "text-text-muted hover:text-danger",
                )}
              >
                <span>{isSaved ? "Đã lưu" : "Lưu việc này"}</span>
                <Heart size={15} fill={isSaved ? "currentColor" : "none"} />
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
