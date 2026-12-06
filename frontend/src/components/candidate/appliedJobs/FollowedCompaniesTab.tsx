"use client";

import React from "react";
import Link from "next/link";
import { Building2, ChevronRight, Loader2, MapPin } from "lucide-react";
import { CompanyLogo } from "@/components/ui/CompanyLogo";
import {
  CompanyCardSkeleton,
  EmptyState,
  ErrorState,
} from "@/components/ui/StateViews";
import {
  useFollowedCompanies,
  useUnfollowCompany,
} from "@/hooks/candidate/useFollowedCompanies";

export default function FollowedCompaniesTab() {
  const {
    data: companies,
    isLoading,
    isError,
    refetch,
  } = useFollowedCompanies();
  const { mutate: unfollow, isPending, variables } = useUnfollowCompany();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <CompanyCardSkeleton />
        <CompanyCardSkeleton />
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        title="Không thể tải danh sách công ty theo dõi"
        onRetry={() => void refetch()}
      />
    );
  }

  if (!companies || companies.length === 0) {
    return (
      <EmptyState
        icon={<Building2 size={24} />}
        title="Bạn chưa theo dõi công ty nào"
        description="Theo dõi các doanh nghiệp IT yêu thích để nhận thông báo ngay khi họ có việc làm mới được duyệt."
        actionLabel="Khám phá Công ty IT"
        actionHref="/companies"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {companies.map((company) => {
        const isRemoving = isPending && variables === company.companyId;
        return (
          <article
            key={company.companyId}
            className="rounded-xl border border-border-default bg-surface-page p-5 flex flex-col justify-between gap-4"
          >
            <div className="flex items-start gap-3.5">
              <CompanyLogo
                src={company.logo}
                name={company.name}
                size="md"
              />
              <div className="min-w-0 flex-1">
                <Link
                  href={`/company/${company.slug}`}
                  className="text-base font-bold text-text-main hover:text-primary transition-colors line-clamp-1"
                >
                  {company.name}
                </Link>
                {company.city && (
                  <p className="text-xs text-text-muted mt-1 inline-flex items-center gap-1">
                    <MapPin size={12} />
                    <span>{company.city}</span>
                  </p>
                )}
                <p className="text-xs font-semibold text-success-text mt-1.5">
                  {company.activeJobCount} việc làm đang tuyển
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-border-default flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={isRemoving}
                onClick={() => unfollow(company.companyId)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-default bg-surface-card text-xs font-semibold text-text-secondary hover:border-danger hover:text-danger-text transition-colors cursor-pointer disabled:opacity-50"
              >
                {isRemoving && <Loader2 size={13} className="animate-spin" />}
                <span>Bỏ theo dõi</span>
              </button>

              <Link
                href={`/company/${company.slug}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <span>Xem công ty</span>
                <ChevronRight size={14} />
              </Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}
