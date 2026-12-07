"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Search,
  ShieldCheck,
  Star,
  Users,
} from "lucide-react";
import type { CompanyDirectoryQuery } from "@viecngon/types";
import { CompanyLogo } from "@/components/ui/CompanyLogo";
import {
  CompanyCardSkeleton,
  EmptyState,
  ErrorState,
} from "@/components/ui/StateViews";
import { useCompaniesDirectory } from "@/hooks/company/useCompaniesDirectory";
import { cn } from "@/lib/utils";

const CITY_OPTIONS = [
  { value: "", label: "Tất cả thành phố" },
  { value: "TP.HCM", label: "TP.HCM" },
  { value: "Hà Nội", label: "Hà Nội" },
  { value: "Đà Nẵng", label: "Đà Nẵng" },
  { value: "Cần Thơ", label: "Cần Thơ" },
  { value: "Hải Phòng", label: "Hải Phòng" },
  { value: "Bình Dương", label: "Bình Dương" },
  { value: "Khác", label: "Khác" },
];

const MODEL_OPTIONS = [
  { value: "", label: "Tất cả mô hình" },
  { value: "Product", label: "Product" },
  { value: "Outsource", label: "Outsource" },
];

function CompaniesDirectorySkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: 6 }).map((_, idx) => (
        <CompanyCardSkeleton key={idx} />
      ))}
    </div>
  );
}

function CompaniesDirectoryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const filters = useMemo<CompanyDirectoryQuery>(
    () => ({
      q: searchParams.get("q") || undefined,
      thanhPho: searchParams.get("thanhPho") || undefined,
      moHinhCongTy: searchParams.get("moHinhCongTy") || undefined,
      hasActiveJobs: searchParams.get("hasActiveJobs") === "true" ? true : undefined,
      page: Number(searchParams.get("page")) || 1,
      limit: 12,
    }),
    [searchParams],
  );

  const [keywordInput, setKeywordInput] = useState(filters.q || "");
  const urlHasActiveJobs = Boolean(filters.hasActiveJobs);
  const [prevUrlHasActiveJobs, setPrevUrlHasActiveJobs] =
    useState(urlHasActiveJobs);
  const [activeJobsChecked, setActiveJobsChecked] = useState(urlHasActiveJobs);
  if (urlHasActiveJobs !== prevUrlHasActiveJobs) {
    setPrevUrlHasActiveJobs(urlHasActiveJobs);
    setActiveJobsChecked(urlHasActiveJobs);
  }
  const { data, isLoading, isError, refetch } = useCompaniesDirectory(filters);

  const pushFilters = (next: Partial<CompanyDirectoryQuery>) => {
    const merged: CompanyDirectoryQuery = { ...filters, ...next };
    const params = new URLSearchParams();
    if (merged.q?.trim()) params.set("q", merged.q.trim());
    if (merged.thanhPho?.trim()) params.set("thanhPho", merged.thanhPho.trim());
    if (merged.moHinhCongTy?.trim()) {
      params.set("moHinhCongTy", merged.moHinhCongTy.trim());
    }
    if (merged.hasActiveJobs) params.set("hasActiveJobs", "true");
    if (merged.page && Number(merged.page) > 1) {
      params.set("page", String(merged.page));
    }
    const qs = params.toString();
    router.push(qs ? `/companies?${qs}` : "/companies");
  };

  const handleSubmitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    pushFilters({ q: keywordInput, page: 1 });
  };

  const handleReset = () => {
    setKeywordInput("");
    setActiveJobsChecked(false);
    router.push("/companies");
  };

  const companies = data?.data ?? [];
  const meta = data?.meta;

  return (
    <div className="min-h-screen bg-surface-page pb-20">
      <section className="bg-linear-to-br from-primary-dark via-primary-active to-primary pt-28 pb-12 px-4 sm:px-6 lg:px-8 text-white">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Khám phá Công ty IT hàng đầu
          </h1>
          <p className="text-sm sm:text-base text-slate-200 mt-2 max-w-2xl">
            Tìm hiểu văn hóa, mô hình hoạt động, đánh giá thực tế và các vị trí công nghệ đang tuyển tại doanh nghiệp IT uy tín.
          </p>

          <form
            onSubmit={handleSubmitSearch}
            className="mt-6 bg-surface-card rounded-xl p-2 shadow-lg grid grid-cols-1 md:grid-cols-12 gap-2 text-text-primary"
          >
            <div className="md:col-span-5 flex items-center gap-2 px-3 border-b md:border-b-0 md:border-r border-border-default">
              <Search size={18} className="text-text-placeholder shrink-0" />
              <input
                type="text"
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                placeholder="Tên công ty, công nghệ, lĩnh vực..."
                className="w-full h-10 bg-transparent outline-none text-sm font-medium placeholder:text-text-placeholder"
              />
            </div>

            <div className="md:col-span-3 px-2 border-b md:border-b-0 md:border-r border-border-default">
              <select
                aria-label="Lọc theo thành phố"
                value={filters.thanhPho || ""}
                onChange={(e) =>
                  pushFilters({ thanhPho: e.target.value || undefined, page: 1 })
                }
                className="w-full h-10 bg-transparent outline-none text-sm font-medium cursor-pointer"
              >
                {CITY_OPTIONS.map((city) => (
                  <option key={city.value} value={city.value}>
                    {city.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2 px-2">
              <select
                aria-label="Lọc theo mô hình công ty"
                value={filters.moHinhCongTy || ""}
                onChange={(e) =>
                  pushFilters({
                    moHinhCongTy: e.target.value || undefined,
                    page: 1,
                  })
                }
                className="w-full h-10 bg-transparent outline-none text-sm font-medium cursor-pointer"
              >
                {MODEL_OPTIONS.map((model) => (
                  <option key={model.value} value={model.value}>
                    {model.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="md:col-span-2 h-10 px-5 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold transition-colors"
            >
              Tìm công ty
            </button>
          </form>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <p className="text-sm text-text-secondary">
            {meta ? (
              <>
                Hiển thị <strong className="text-text-primary">{meta.total}</strong> công ty công nghệ
              </>
            ) : (
              "Danh bạ công ty IT"
            )}
          </p>

          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-text-secondary cursor-pointer select-none bg-surface-card border border-border-default rounded-lg px-3.5 py-2">
              <input
                type="checkbox"
                checked={activeJobsChecked}
                onChange={(e) => {
                  const nextChecked = e.target.checked;
                  setActiveJobsChecked(nextChecked);
                  pushFilters({
                    hasActiveJobs: nextChecked ? true : undefined,
                    page: 1,
                  });
                }}
                className="rounded border-border-strong text-primary focus:ring-primary"
              />
              <span>Chỉ công ty đang tuyển</span>
            </label>

            {(filters.q ||
              filters.thanhPho ||
              filters.moHinhCongTy ||
              filters.hasActiveJobs) && (
              <button
                type="button"
                onClick={handleReset}
                className="text-xs font-semibold text-primary hover:underline px-2 py-1"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>
        </div>

        {isLoading ? (
          <CompaniesDirectorySkeleton />
        ) : isError ? (
          <ErrorState
            title="Không thể tải danh bạ công ty"
            onRetry={() => void refetch()}
          />
        ) : companies.length === 0 ? (
          <EmptyState
            icon={<Building2 size={24} />}
            title="Không tìm thấy công ty phù hợp"
            description="Thử thay đổi từ khóa tìm kiếm, khu vực hoặc bỏ bớt điều kiện lọc."
            actionLabel="Đặt lại bộ lọc"
            onAction={handleReset}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {companies.map((company) => (
                <Link
                  key={company.maCongTy}
                  href={`/company/${company.slug}`}
                  className="group bg-surface-card rounded-xl border border-border-default p-5 hover:border-primary/50 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start gap-4">
                      <CompanyLogo
                        src={company.logoUrl}
                        name={company.tenCongTy}
                        size="lg"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h2 className="font-bold text-base text-text-primary group-hover:text-primary transition-colors line-clamp-1">
                            {company.tenCongTy}
                          </h2>
                          {(company.isVerified || company.verified) && (
                            <span
                              title="Doanh nghiệp đã xác thực"
                              aria-label="Doanh nghiệp đã xác thực"
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-success-soft text-success-text border border-success-border text-[10px] font-semibold shrink-0"
                            >
                              <ShieldCheck size={12} />
                              <span>Đã xác thực</span>
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-text-muted mt-1 line-clamp-1">
                          {company.linhVuc || company.chuyenMon || "Công nghệ thông tin"}
                        </p>
                        <div className="mt-2 inline-flex items-center gap-1.5 text-xs">
                          <Star
                            size={13}
                            className={cn(
                              company.rating !== null && company.reviewCount > 0
                                ? "text-warning fill-warning"
                                : "text-text-placeholder",
                            )}
                          />
                          <span className="font-medium text-text-secondary">
                            {company.rating !== null && company.reviewCount > 0
                              ? `${company.rating.toFixed(1)} (${company.reviewCount} đánh giá)`
                              : "Chưa có đánh giá"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-border-default flex flex-wrap gap-2 text-xs text-text-secondary">
                      {company.thanhPho && (
                        <span className="inline-flex items-center gap-1 bg-surface-page border border-border-default px-2.5 py-1 rounded-md">
                          <MapPin size={12} className="text-text-placeholder" />
                          <span>{company.thanhPho}</span>
                        </span>
                      )}
                      {company.moHinhCongTy && (
                        <span className="inline-flex items-center gap-1 bg-surface-page border border-border-default px-2.5 py-1 rounded-md">
                          <Building2 size={12} className="text-text-placeholder" />
                          <span>{company.moHinhCongTy}</span>
                        </span>
                      )}
                      {company.quyMo && (
                        <span className="inline-flex items-center gap-1 bg-surface-page border border-border-default px-2.5 py-1 rounded-md">
                          <Users size={12} className="text-text-placeholder" />
                          <span>{company.quyMo}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-border-default flex items-center justify-between text-xs">
                    <span
                      className={cn(
                        "font-semibold px-2.5 py-1 rounded-full",
                        company.jobCount > 0
                          ? "bg-success-light text-success-text"
                          : "bg-surface-muted text-text-muted",
                      )}
                    >
                      {company.jobCount > 0
                        ? `${company.jobCount} việc làm đang tuyển`
                        : "Chưa mở tuyển"}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-primary group-hover:underline">
                      <span>Xem công ty</span>
                      <ChevronRight size={14} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>

            {meta && meta.totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={meta.page <= 1}
                  onClick={() => pushFilters({ page: meta.page - 1 })}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-border-default bg-surface-card text-sm font-medium text-text-secondary hover:border-primary disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft size={16} />
                  <span>Trước</span>
                </button>
                <span className="text-sm font-medium text-text-secondary">
                  Trang {meta.page} / {meta.totalPages}
                </span>
                <button
                  type="button"
                  disabled={meta.page >= meta.totalPages}
                  onClick={() => pushFilters({ page: meta.page + 1 })}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-border-default bg-surface-card text-sm font-medium text-text-secondary hover:border-primary disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <span>Sau</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function CompaniesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-surface-page pt-28 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <CompaniesDirectorySkeleton />
        </div>
      }
    >
      <CompaniesDirectoryContent />
    </Suspense>
  );
}
