"use client";

import React from "react";
import Link from "next/link";
import { Briefcase, Heart, Loader2, MapPin } from "lucide-react";
import { CompanyLogo } from "@/components/ui/CompanyLogo";
import {
  EmptyState,
  ErrorState,
  JobCardSkeleton,
} from "@/components/ui/StateViews";
import {
  useSavedJobs,
  useToggleSaveJob,
} from "@/hooks/candidate/useSavedJobs";
import { formatRelativeTimeVN } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export default function SavedJobsTab() {
  const { data: savedJobs, isLoading, isError, refetch } = useSavedJobs();
  const { mutate: toggleSave, isPending, variables } = useToggleSaveJob();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <JobCardSkeleton />
        <JobCardSkeleton />
        <JobCardSkeleton />
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        title="Không thể tải danh sách việc làm đã lưu"
        onRetry={() => void refetch()}
      />
    );
  }

  if (!savedJobs || savedJobs.length === 0) {
    return (
      <EmptyState
        icon={<Briefcase size={24} />}
        title="Chưa có việc làm đã lưu"
        description="Bấm biểu tượng trái tim trên các việc làm IT bạn quan tâm để lưu lại và xem nhanh tại đây."
        actionLabel="Khám phá việc làm IT"
        actionHref="/jobs"
      />
    );
  }

  return (
    <div className="space-y-4">
      {savedJobs.map(({ job, savedAt, isActive }) => {
        const isRemoving = isPending && variables === job.id;
        return (
          <article
            key={job.id}
            className={cn(
              "rounded-xl border border-border-default bg-surface-page p-5 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4",
              !isActive && "opacity-75",
            )}
          >
            <div className="flex items-start gap-4 min-w-0 flex-1">
              <CompanyLogo
                src={job.company?.logo}
                name={job.company?.name}
                size="md"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/jobs/${job.slug}`}
                    className="text-base font-bold text-text-main hover:text-primary transition-colors line-clamp-1"
                  >
                    {job.title}
                  </Link>
                  {!isActive && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-surface-muted text-text-muted border border-border-default">
                      Đã đóng
                    </span>
                  )}
                </div>

                <p className="text-sm font-medium text-text-secondary line-clamp-1">
                  {job.company?.name || "Doanh nghiệp công nghệ"}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-text-muted">
                  <span className="font-bold text-success-text tabular-nums">
                    {job.salaryDisplay || "Thỏa thuận"}
                  </span>
                  {job.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={12} />
                      <span>{job.location}</span>
                    </span>
                  )}
                  <span>Lưu {formatRelativeTimeVN(savedAt)}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {isActive && (
                <Link
                  href={`/job-it/${job.slug}/job_applications`}
                  className="px-3.5 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold transition-colors"
                >
                  Ứng tuyển
                </Link>
              )}
              <button
                type="button"
                disabled={isRemoving}
                onClick={() => toggleSave(job.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {isRemoving ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Heart size={14} fill="currentColor" />
                )}
                <span>Bỏ lưu</span>
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
