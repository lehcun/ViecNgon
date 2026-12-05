"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Briefcase,
  ChevronRight,
  Flame,
  MapPin,
  RefreshCw,
} from "lucide-react";
import type { JobSearchResultResponse } from "@viecngon/types";
import { CompanyLogo } from "@/components/ui/CompanyLogo";
import { formatRelativeTimeVN } from "@/lib/formatters";
import { API_BASE_URL } from "@/lib/env";
import { jobKeys } from "@/queries/queryKeys";
import { useAuthStore } from "@/store/authStore";

const INITIAL_VISIBLE_COUNT = 8;

function FeaturedJobsSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: 8 }).map((_, idx) => (
        <div
          key={idx}
          className="bg-surface-card rounded-xl border border-border-default p-4 shadow-xs animate-pulse space-y-3"
        >
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 bg-surface-subtle rounded-lg shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-surface-subtle rounded w-4/5" />
              <div className="h-3.5 bg-surface-muted rounded w-3/5" />
            </div>
          </div>
          <div className="h-4 bg-surface-subtle rounded w-2/5" />
          <div className="flex gap-1.5 pt-2 border-t border-border-default">
            <div className="h-5 w-14 bg-surface-muted rounded-full" />
            <div className="h-5 w-16 bg-surface-muted rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function FeaturedJobsSection() {
  const { isAuthenticated, user } = useAuthStore();
  const isCandidate = isAuthenticated && user?.role === "UNGVIEN";
  const [expanded, setExpanded] = useState(false);

  const { data, isLoading, isError, refetch } =
    useQuery<JobSearchResultResponse>({
      queryKey: jobKeys.featured(),
      enabled: !isCandidate,
      staleTime: 2 * 60 * 1000,
      queryFn: async () => {
        const res = await fetch(`${API_BASE_URL}/jobs?sortBy=NEWEST&limit=12`, {
          credentials: "include",
        });
        if (!res.ok) {
          throw new Error("Không thể tải danh sách việc làm nổi bật");
        }
        return res.json();
      },
    });

  if (isCandidate) {
    return null;
  }

  const jobs = (data?.data ?? []).slice(0, 12);
  const visibleJobs = expanded
    ? jobs
    : jobs.slice(0, INITIAL_VISIBLE_COUNT);
  const remainingCount = Math.max(0, jobs.length - INITIAL_VISIBLE_COUNT);

  return (
    <section
      id="featured-jobs"
      className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-light text-primary text-xs font-semibold mb-2">
            <Flame size={14} />
            <span>Cơ hội IT mới nhất</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-text-primary tracking-tight">
            Việc làm IT nổi bật
          </h2>
          <p className="text-sm text-text-muted mt-1">
            Các vị trí tuyển dụng chất lượng cao từ những doanh nghiệp công nghệ hàng đầu.
          </p>
        </div>

        <Link
          href="/jobs"
          className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:text-primary-hover shrink-0"
        >
          <span>Xem tất cả việc làm</span>
          <ChevronRight size={16} />
        </Link>
      </div>

      {isLoading ? (
        <FeaturedJobsSkeleton />
      ) : isError ? (
        <div className="bg-surface-card border border-border-default rounded-xl p-8 text-center">
          <p className="text-sm font-medium text-text-secondary mb-3">
            Không thể tải danh sách việc làm nổi bật lúc này.
          </p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors"
          >
            <RefreshCw size={15} />
            <span>Thử lại</span>
          </button>
        </div>
      ) : jobs.length === 0 ? (
        <div className="bg-surface-card border border-border-default rounded-xl p-8 text-center text-text-muted text-sm">
          Hiện chưa có việc làm nổi bật nào đang mở tuyển.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {visibleJobs.map((job) => (
              <Link
                key={job.id}
                href={`/jobs/${job.slug}`}
                className="group bg-surface-card rounded-xl border border-border-default p-4 hover:border-primary/50 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start gap-3">
                    <CompanyLogo
                      src={job.company?.logo}
                      name={job.company?.name}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-sm text-text-primary group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                        {job.title}
                      </h3>
                      <p className="text-xs text-text-muted mt-1 line-clamp-1">
                        {job.company?.name}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 text-sm font-bold text-success-text tabular-nums">
                    {job.salaryDisplay || "Thỏa thuận"}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 mt-2.5 text-xs text-text-secondary">
                    {job.location && (
                      <span className="inline-flex items-center gap-1 max-w-full truncate">
                        <MapPin size={12} className="text-text-placeholder shrink-0" />
                        <span className="truncate">{job.location}</span>
                      </span>
                    )}
                    {job.workModel && (
                      <span className="inline-flex items-center gap-1">
                        <Briefcase size={12} className="text-text-placeholder shrink-0" />
                        <span>{job.workModel}</span>
                      </span>
                    )}
                  </div>

                  {job.skills && job.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {job.skills.slice(0, 3).map((skill) => (
                        <span
                          key={skill}
                          className="px-2 py-0.5 text-[11px] font-medium rounded bg-surface-page border border-border-default text-text-secondary"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-3.5 pt-2.5 border-t border-border-default text-[11px] text-text-muted">
                  <span>Đăng {formatRelativeTimeVN(job.postedAt)}</span>
                </div>
              </Link>
            ))}
          </div>

          {!expanded && remainingCount > 0 && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className="inline-flex items-center gap-1.5 h-11 px-6 rounded-lg border border-primary/40 bg-surface-card hover:bg-primary-light text-primary text-sm font-semibold transition-colors"
              >
                <span>Xem thêm {remainingCount} công việc khác</span>
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
