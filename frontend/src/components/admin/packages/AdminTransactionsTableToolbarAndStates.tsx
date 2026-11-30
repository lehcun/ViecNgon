"use client";

import { AlertCircle, Receipt, RefreshCw, RotateCcw, Search } from "lucide-react";
import type { AdminPackageItem, AdminTransactionStatus } from "@viecngon/types";

export const TX_STATUS_META: Record<
  AdminTransactionStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  THANH_CONG: {
    label: "Thành công",
    dotClass: "bg-success",
    badgeClass:
      "bg-success-soft text-success-text border border-success-border",
  },
  CHO_THANH_TOAN: {
    label: "Chờ thanh toán",
    dotClass: "bg-warning",
    badgeClass:
      "bg-warning-soft text-warning-text border border-warning-border",
  },
  THAT_BAI: {
    label: "Thất bại",
    dotClass: "bg-danger",
    badgeClass: "bg-danger-soft text-danger-text border border-danger-border",
  },
};

export function formatDateTimeVi(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function isValidImageSrc(url: string | null | undefined): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/")
  );
}

export function FixedTxColGroup() {
  return (
    <colgroup>
      <col className="w-[17%]" />
      <col className="w-[24%]" />
      <col className="w-[15%]" />
      <col className="w-[13%]" />
      <col className="w-[13%]" />
      <col className="w-[10%]" />
      <col className="w-[8%]" />
    </colgroup>
  );
}

interface AdminTransactionsTableToolbarProps {
  packages: AdminPackageItem[];
  searchText: string;
  statusFilter: AdminTransactionStatus | "ALL";
  packageFilter: string;
  hasActiveFilters: boolean;
  isFetching: boolean;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: AdminTransactionStatus | "ALL") => void;
  onPackageFilterChange: (value: string) => void;
  onResetFilters: () => void;
  onRetry: () => void;
}

export function AdminTransactionsTableToolbar({
  packages,
  searchText,
  statusFilter,
  packageFilter,
  hasActiveFilters,
  isFetching,
  onSearchChange,
  onStatusFilterChange,
  onPackageFilterChange,
  onResetFilters,
  onRetry,
}: AdminTransactionsTableToolbarProps) {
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
          placeholder="Tìm mã giao dịch, công ty, email HR..."
          aria-label="Tìm kiếm giao dịch thanh toán"
          className="w-full h-10 pl-10 pr-4 rounded-lg border border-border-default bg-surface-page text-sm text-text-primary placeholder:text-text-placeholder focus:outline-none focus:border-primary focus:bg-surface-card transition-colors"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onResetFilters}
          disabled={!hasActiveFilters}
          className="inline-flex items-center justify-center gap-1.5 h-10 w-[112px] rounded-lg border border-border-default bg-surface-muted hover:bg-surface-subtle text-xs font-semibold text-text-secondary disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
        >
          <RotateCcw size={14} />
          Xóa bộ lọc
        </button>

        <select
          value={statusFilter}
          onChange={(e) =>
            onStatusFilterChange(
              e.target.value as AdminTransactionStatus | "ALL",
            )
          }
          aria-label="Lọc trạng thái giao dịch"
          className="h-10 w-44 px-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-primary shrink-0"
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="THANH_CONG">Thành công</option>
          <option value="CHO_THANH_TOAN">Chờ thanh toán</option>
          <option value="THAT_BAI">Thất bại</option>
        </select>

        <select
          value={packageFilter}
          onChange={(e) => onPackageFilterChange(e.target.value)}
          aria-label="Lọc theo gói dịch vụ"
          className="h-10 w-48 px-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-primary shrink-0"
        >
          <option value="ALL">Tất cả gói dịch vụ</option>
          {packages.map((pkg) => (
            <option key={pkg.maGoi} value={pkg.maGoi}>
              {pkg.tieuDe}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={onRetry}
          disabled={isFetching}
          title="Tải lại"
          aria-label="Tải lại lịch sử giao dịch"
          className="inline-flex items-center justify-center h-10 w-10 rounded-lg border border-border-default bg-surface-card hover:bg-surface-muted text-text-secondary disabled:opacity-50 transition-colors shrink-0"
        >
          <RefreshCw size={15} className={isFetching ? "animate-spin" : ""} />
        </button>
      </div>
    </div>
  );
}

export function AdminTransactionsTableSkeleton() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[980px] table-fixed text-left border-collapse">
        <FixedTxColGroup />
        <thead>
          <tr className="bg-surface-page border-b border-border-default text-xs font-semibold uppercase tracking-wider text-text-muted">
            <th className="py-3.5 px-4">Mã giao dịch</th>
            <th className="py-3.5 px-4">Doanh nghiệp &amp; HR</th>
            <th className="py-3.5 px-4">Gói dịch vụ</th>
            <th className="py-3.5 px-4">Số tiền</th>
            <th className="py-3.5 px-4">Trạng thái</th>
            <th className="py-3.5 px-4">Thời gian</th>
            <th className="py-3.5 px-4 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border-default">
          {Array.from({ length: 5 }).map((_, idx) => (
            <tr key={idx} className="h-[72px] animate-pulse">
              <td className="px-4"><div className="h-4 w-28 bg-surface-subtle rounded" /></td>
              <td className="px-4">
                <div className="h-4 w-36 bg-surface-subtle rounded mb-2" />
                <div className="h-3 w-44 bg-surface-muted rounded" />
              </td>
              <td className="px-4"><div className="h-4 w-28 bg-surface-subtle rounded" /></td>
              <td className="px-4"><div className="h-4 w-24 bg-surface-subtle rounded" /></td>
              <td className="px-4"><div className="h-6 w-24 bg-surface-subtle rounded-full" /></td>
              <td className="px-4"><div className="h-4 w-20 bg-surface-muted rounded" /></td>
              <td className="px-4"><div className="h-8 w-8 bg-surface-muted rounded-lg ml-auto" /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AdminTransactionsErrorState({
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
        Không thể tải lịch sử giao dịch
      </h3>
      <p className="text-sm text-text-muted mt-1">
        {errorMessage || "Vui lòng thử lại sau."}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold"
      >
        <RefreshCw size={15} />
        Thử lại
      </button>
    </div>
  );
}

export function AdminTransactionsEmptyState() {
  return (
    <div className="p-12 text-center">
      <div className="w-12 h-12 rounded-full bg-surface-muted text-text-muted flex items-center justify-center mx-auto mb-3">
        <Receipt size={22} />
      </div>
      <h3 className="text-base font-semibold text-text-primary">
        Không có giao dịch nào phù hợp
      </h3>
      <p className="text-sm text-text-muted mt-1">
        Thử thay đổi từ khóa hoặc đặt lại bộ lọc trạng thái, gói dịch vụ.
      </p>
    </div>
  );
}
