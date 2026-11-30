"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CompanyLogo } from "@/components/ui/CompanyLogo";
import { formatRelativeTimeVN } from "@/lib/formatters";
import type { useRelatedJobs } from "@/hooks/job/useJobDetail";

interface JobDetailRelatedSectionProps {
  relatedJobs: ReturnType<typeof useRelatedJobs>["relatedJobs"];
  isRelatedLoading: boolean;
}

export default function JobDetailRelatedSection({
  relatedJobs,
  isRelatedLoading,
}: JobDetailRelatedSectionProps) {
  return (
    <div className="mt-2">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg sm:text-xl font-bold text-slate-900">
          Việc làm tương tự dành cho bạn
        </h2>
        <Link
          href="/job-it"
          className="text-xs sm:text-sm font-semibold text-primary hover:underline inline-flex items-center gap-1"
        >
          <span>Xem tất cả</span>
          <ChevronRight size={14} />
        </Link>
      </div>

      {isRelatedLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-pulse">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="bg-surface-card rounded-xl border border-border-default p-5 space-y-3"
            >
              <div className="h-5 bg-surface-subtle rounded w-3/4" />
              <div className="h-4 bg-surface-muted rounded w-1/2" />
              <div className="h-4 bg-surface-muted rounded w-1/3" />
            </div>
          ))}
        </div>
      ) : relatedJobs && relatedJobs.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {relatedJobs.slice(0, 4).map((item) => (
            <Link
              key={item.id}
              href={`/jobs/${item.slug}`}
              className="group bg-surface-card rounded-xl border border-border-default p-5 hover:border-primary/50 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start gap-3">
                  <CompanyLogo
                    src={item.company?.logo}
                    name={item.company?.name}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-sm sm:text-base text-text-primary group-hover:text-primary transition-colors line-clamp-1">
                      {item.title}
                    </h3>
                    <p className="text-xs text-text-muted mt-0.5 line-clamp-1">
                      {item.company?.name}
                    </p>
                  </div>
                </div>

                <div className="mt-3 text-xs font-bold text-success-text tabular-nums">
                  {item.salaryDisplay || "Thỏa thuận"}
                </div>

                <div className="flex flex-wrap gap-1.5 mt-3">
                  {item.location && (
                    <span className="text-[11px] font-medium text-text-secondary bg-surface-muted px-2 py-0.5 rounded">
                      {item.location}
                    </span>
                  )}
                  {item.skills?.slice(0, 3).map((sk) => (
                    <span
                      key={sk}
                      className="text-[11px] font-medium text-text-secondary bg-surface-page border border-border-default px-2 py-0.5 rounded"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-border-default text-xs text-text-muted flex items-center justify-between">
                <span>Đăng {formatRelativeTimeVN(item.postedAt)}</span>
                <span className="text-primary font-semibold group-hover:underline">
                  Chi tiết &rsaquo;
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="bg-surface-card rounded-xl border border-border-default p-8 text-center text-text-muted text-sm">
          Hiện chưa có việc làm tương tự nào khác.
        </div>
      )}
    </div>
  );
}
