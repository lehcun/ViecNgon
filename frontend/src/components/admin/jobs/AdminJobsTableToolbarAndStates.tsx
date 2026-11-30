"use client";

import { AlertCircle, Briefcase, RefreshCw, RotateCcw, Search } from "lucide-react";
import type { AdminJobStatus } from "@viecngon/types";

export function FixedJobsColGroup() {
  return (
    <colgroup>
      <col className="w-[34%]" />
      <col className="w-[15%]" />
      <col className="w-[13%]" />
      <col className="w-[12%]" />
      <col className="w-[10%]" />
      <col className="w-[16%]" />
    </colgroup>
  );
}

interface AdminJobsTableToolbarProps {
  searchText: string;
  statusFilter: AdminJobStatus | "ALL";
  cityFilter: string;
  hasActiveFilters: boolean;
  isFetching: boolean;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: AdminJobStatus | "ALL") => void;
  onCityFilterChange: (value: string) => void;
  onResetFilters: () => void;
  onRetry: () => void;
}

export function AdminJobsTableToolbar({
  searchText,
  statusFilter,
  cityFilter,
  hasActiveFilters,
  isFetching,
  onSearchChange,
  onStatusFilterChange,
  onCityFilterChange,
  onResetFilters,
  onRetry,
}: AdminJobsTableToolbarProps) {
  return (
    <div className="p-4 border-b border-border-default flex flex-col xl:flex-row gap-3 xl:items-center xl:justify-between">
      <div className="relative w-full xl:w-80 shrink-0">
        <Search
          size={16}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-placeholder pointer-events-none"
        />
        <input
          type="text"
          value={searchText}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Tìm theo tên vị trí, công ty hoặc email HR..."
          aria-label="Tìm kiếm tin tuyển dụng"
          className="w-full h-10 pl-10 pr-4 rounded-lg border border-border-default bg-surface-page text-sm text-text-primary placeholder:text-text-placeholder focus:outline-none focus:border-primary focus:bg-surface-card transition-colors"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onResetFilters}
          disabled={!hasActiveFilters}
          title="Xóa toàn bộ bộ lọc hiện tại"
          className="inline-flex items-center justify-center gap-1.5 h-10 w-[112px] rounded-lg border border-border-default bg-surface-muted hover:bg-surface-subtle text-xs font-semibold text-text-secondary disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
        >
          <RotateCcw size={14} />
          Xóa bộ lọc
        </button>

        <select
          value={statusFilter}
          onChange={(e) =>
            onStatusFilterChange(e.target.value as AdminJobStatus | "ALL")
          }
          aria-label="Lọc theo trạng thái tin"
          className="h-10 w-44 px-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-primary shrink-0"
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="CHO_DUYET">Chờ duyệt</option>
          <option value="DA_DUYET">Đang tuyển</option>
          <option value="TU_CHOI">Từ chối</option>
          <option value="DA_AN">Đã ẩn</option>
          <option value="HET_HAN">Hết hạn</option>
        </select>

        <select
          value={cityFilter}
          onChange={(e) => onCityFilterChange(e.target.value)}
          aria-label="Lọc theo khu vực"
          className="h-10 w-44 px-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-primary shrink-0"
        >
          <option value="ALL">Tất cả khu vực</option>
          <option value="Hồ Chí Minh">TP. Hồ Chí Minh</option>
          <option value="Hà Nội">Hà Nội</option>
          <option value="Đà Nẵng">Đà Nẵng</option>
        </select>

        <button
          type="button"
          onClick={onRetry}
          disabled={isFetching}
          title="Tải lại danh sách"
          aria-label="Tải lại danh sách"
          className="inline-flex items-center justify-center h-10 w-10 rounded-lg border border-border-default bg-surface-card hover:bg-surface-muted text-text-secondary hover:text-text-primary disabled:opacity-50 transition-colors shrink-0"
        >
          <RefreshCw size={15} className={isFetching ? "animate-spin" : ""} />
        </button>
      </div>
    </div>
  );
}

export function AdminJobsTableSkeleton() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[980px] table-fixed text-left border-collapse">
        <FixedJobsColGroup />
        <thead>
          <tr className="bg-surface-page border-b border-border-default text-xs font-semibold uppercase tracking-wider text-text-muted">
            <th className="py-3.5 px-4">Tin tuyển dụng &amp; Công ty</th>
            <th className="py-3.5 px-4">Mức lương</th>
            <th className="py-3.5 px-4">Trạng thái</th>
            <th className="py-3.5 px-4">Khu vực</th>
            <th className="py-3.5 px-4">Ngày đăng</th>
            <th className="py-3.5 px-4 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border-default">
          {Array.from({ length: 6 }).map((_, idx) => (
            <tr key={idx} className="h-[74px] animate-pulse">
              <td className="px-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-surface-subtle shrink-0" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-48 bg-surface-subtle rounded" />
                    <div className="h-3 w-36 bg-surface-muted rounded" />
                  </div>
                </div>
              </td>
              <td className="px-4">
                <div className="h-4 w-24 bg-surface-subtle rounded" />
              </td>
              <td className="px-4">
                <div className="h-6 w-24 bg-surface-subtle rounded-full" />
              </td>
              <td className="px-4">
                <div className="h-4 w-20 bg-surface-muted rounded" />
              </td>
              <td className="px-4">
                <div className="h-4 w-20 bg-surface-muted rounded" />
              </td>
              <td className="px-4">
                <div className="flex justify-end gap-1.5">
                  <div className="h-8 w-8 bg-surface-muted rounded-lg" />
                  <div className="h-8 w-8 bg-surface-muted rounded-lg" />
                  <div className="h-8 w-8 bg-surface-muted rounded-lg" />
                  <div className="h-8 w-8 bg-surface-muted rounded-lg" />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AdminJobsErrorState({
  errorMessage,
  onRetry,
}: {
  errorMessage?: string;
  onRetry: () => void;
}) {
  return (
    <div className="p-12 text-center">
      <div className="w-12 h-12 rounded-full bg-danger-soft text-danger-text flex items-center justify-center mx-auto mb-3">
        <AlertCircle size={22} />
      </div>
      <h3 className="text-base font-semibold text-text-primary">
        Không thể tải danh sách tin tuyển dụng
      </h3>
      <p className="text-sm text-text-muted mt-1 max-w-md mx-auto">
        {errorMessage || "Vui lòng kiểm tra kết nối và thử lại."}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold transition-colors"
      >
        <RefreshCw size={15} />
        Thử lại
      </button>
    </div>
  );
}

export function AdminJobsEmptyState({
  hasActiveFilters,
  onResetFilters,
}: {
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}) {
  return (
    <div className="p-12 text-center">
      <div className="w-12 h-12 rounded-full bg-surface-muted text-text-muted flex items-center justify-center mx-auto mb-3">
        <Briefcase size={22} />
      </div>
      <h3 className="text-base font-semibold text-text-primary">
        Không có tin tuyển dụng nào phù hợp
      </h3>
      <p className="text-sm text-text-muted mt-1">
        Thử đổi từ khóa tìm kiếm hoặc điều chỉnh bộ lọc trạng thái, khu vực.
      </p>
      {hasActiveFilters && (
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-4 inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-border-default bg-surface-card hover:bg-surface-muted text-sm font-semibold text-text-primary transition-colors"
        >
          <RotateCcw size={15} />
          Đặt lại bộ lọc
        </button>
      )}
    </div>
  );
}
