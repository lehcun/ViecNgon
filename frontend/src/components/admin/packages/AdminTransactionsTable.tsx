"use client";

import React from "react";
import Image from "next/image";
import { CheckCircle2, ChevronLeft, ChevronRight, Eye } from "lucide-react";
import type {
  AdminPackageItem,
  AdminTransactionItem,
  AdminTransactionStatus,
} from "@viecngon/types";
import { formatVnd } from "./AdminPackagesTable";
import {
  AdminTransactionsEmptyState,
  AdminTransactionsErrorState,
  AdminTransactionsTableSkeleton,
  AdminTransactionsTableToolbar,
  FixedTxColGroup,
  TX_STATUS_META,
  formatDateTimeVi,
  isValidImageSrc,
} from "./AdminTransactionsTableToolbarAndStates";

export { TX_STATUS_META };

interface AdminTransactionsTableProps {
  items: AdminTransactionItem[];
  packages: AdminPackageItem[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary?: {
    totalCount: number;
    successCount: number;
    pendingCount: number;
    failedCount: number;
    totalSuccessRevenue: number;
  };
  searchText: string;
  statusFilter: AdminTransactionStatus | "ALL";
  packageFilter: string;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  errorMessage?: string;
  isConfirming: boolean;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: AdminTransactionStatus | "ALL") => void;
  onPackageFilterChange: (value: string) => void;
  onResetFilters: () => void;
  onPageChange: (nextPage: number) => void;
  onRetry: () => void;
  onViewDetail: (tx: AdminTransactionItem) => void;
  onConfirmPayment: (tx: AdminTransactionItem) => void;
}

export default function AdminTransactionsTable({
  items,
  packages,
  pagination,
  summary,
  searchText,
  statusFilter,
  packageFilter,
  isLoading,
  isFetching,
  isError,
  errorMessage,
  isConfirming,
  onSearchChange,
  onStatusFilterChange,
  onPackageFilterChange,
  onResetFilters,
  onPageChange,
  onRetry,
  onViewDetail,
  onConfirmPayment,
}: AdminTransactionsTableProps) {
  const hasActiveFilters =
    Boolean(searchText.trim()) ||
    statusFilter !== "ALL" ||
    packageFilter !== "ALL";

  const currentPage = pagination?.page ?? 1;
  const totalPages = pagination?.totalPages ?? 1;

  return (
    <div className="bg-surface-card border border-border-default rounded-xl shadow-xs overflow-hidden">
      <AdminTransactionsTableToolbar
        packages={packages}
        searchText={searchText}
        statusFilter={statusFilter}
        packageFilter={packageFilter}
        hasActiveFilters={hasActiveFilters}
        isFetching={isFetching}
        onSearchChange={onSearchChange}
        onStatusFilterChange={onStatusFilterChange}
        onPackageFilterChange={onPackageFilterChange}
        onResetFilters={onResetFilters}
        onRetry={onRetry}
      />

      {isError ? (
        <AdminTransactionsErrorState
          errorMessage={errorMessage}
          onRetry={onRetry}
        />
      ) : isLoading ? (
        <AdminTransactionsTableSkeleton />
      ) : items.length === 0 ? (
        <AdminTransactionsEmptyState />
      ) : (
        <div
          className={`overflow-x-auto transition-opacity ${isFetching ? "opacity-75" : "opacity-100"}`}
        >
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
            <tbody className="divide-y divide-border-default text-sm">
              {items.map((tx) => {
                const statusInfo = TX_STATUS_META[tx.trangThaiTT] ?? {
                  label: tx.trangThaiTT,
                  badgeClass:
                    "bg-surface-muted text-text-secondary border border-border-default",
                  dotClass: "bg-text-muted",
                };
                const isPending = tx.trangThaiTT === "CHO_THANH_TOAN";

                return (
                  <tr
                    key={tx.maThanhToan}
                    className="h-[72px] hover:bg-surface-page/80 transition-colors"
                  >
                    <td className="px-4">
                      <button
                        type="button"
                        onClick={() => onViewDetail(tx)}
                        title={tx.maGiaoDichDoiTac}
                        className="font-mono text-xs font-semibold text-primary hover:underline truncate block max-w-full text-left"
                      >
                        {tx.maGiaoDichDoiTac}
                      </button>
                      <p className="text-[11px] text-text-muted truncate mt-0.5">
                        {tx.phuongThucTT || "Chuyển khoản"}
                      </p>
                    </td>

                    <td className="px-4">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {isValidImageSrc(tx.company?.logoUrl) ? (
                          <div className="relative w-8 h-8 rounded-md overflow-hidden border border-border-default shrink-0 bg-surface-card">
                            <Image
                              src={tx.company.logoUrl}
                              alt={tx.company.tenCongTy}
                              fill
                              unoptimized
                              sizes="32px"
                              className="object-contain p-0.5"
                            />
                          </div>
                        ) : null}
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-text-primary text-xs truncate">
                            {tx.company?.tenCongTy || tx.recruiter.tenNguoiDung}
                          </p>
                          <p className="text-[11px] text-text-muted truncate">
                            {tx.recruiter.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4">
                      <p
                        className="text-xs font-semibold text-text-primary truncate"
                        title={tx.package.tieuDe}
                      >
                        {tx.package.tieuDe}
                      </p>
                      <p className="text-[11px] text-text-muted truncate">
                        Còn {tx.campaign.soLuotConLai ?? 0} lượt đăng
                      </p>
                    </td>

                    <td className="px-4 whitespace-nowrap">
                      <span className="text-xs font-bold text-success-text tabular-nums">
                        {formatVnd(tx.soTienThanhToan)}
                      </span>
                    </td>

                    <td className="px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${statusInfo.badgeClass}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${statusInfo.dotClass}`}
                        />
                        {statusInfo.label}
                      </span>
                    </td>

                    <td className="px-4 whitespace-nowrap text-[11px] text-text-muted tabular-nums">
                      {formatDateTimeVi(tx.ngayThanhToan)}
                    </td>

                    <td className="px-4 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onViewDetail(tx)}
                          title="Xem chi tiết hóa đơn"
                          aria-label={`Xem chi tiết ${tx.maGiaoDichDoiTac}`}
                          className="p-2 rounded-lg border border-border-default bg-surface-card hover:bg-surface-muted text-text-secondary hover:text-primary transition-colors"
                        >
                          <Eye size={15} />
                        </button>

                        {isPending && (
                          <button
                            type="button"
                            disabled={isConfirming}
                            onClick={() => onConfirmPayment(tx)}
                            title="Xác nhận đã thanh toán"
                            aria-label={`Xác nhận thanh toán ${tx.maGiaoDichDoiTac}`}
                            className="p-2 rounded-lg border border-success-border bg-success-soft hover:bg-success-light text-success-text disabled:opacity-50 transition-colors"
                          >
                            <CheckCircle2 size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="px-4 py-3 border-t border-border-default bg-surface-page/60 flex flex-col md:flex-row items-start md:items-center justify-between gap-2.5 text-xs text-text-muted">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            {hasActiveFilters ? "Kết quả lọc:" : "Tổng cộng:"}{" "}
            <strong className="text-text-primary tabular-nums">
              {summary?.totalCount ?? 0}
            </strong>{" "}
            giao dịch
          </span>
          {summary && (
            <>
              <span className="text-border-strong">•</span>
              <span>Thành công: <strong className="text-success-text">{summary.successCount}</strong></span>
              <span>Chờ TT: <strong className="text-warning-text">{summary.pendingCount}</strong></span>
              <span className="text-border-strong">•</span>
              <span>Doanh thu: <strong className="text-success-text tabular-nums">{formatVnd(summary.totalSuccessRevenue)}</strong></span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={currentPage <= 1 || isLoading}
            onClick={() => onPageChange(currentPage - 1)}
            className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-border-default bg-surface-card hover:bg-surface-muted text-text-primary font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft size={14} /> Trước
          </button>
          <span className="px-2 font-semibold text-text-primary tabular-nums">
            Trang {currentPage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={currentPage >= totalPages || isLoading}
            onClick={() => onPageChange(currentPage + 1)}
            className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-border-default bg-surface-card hover:bg-surface-muted text-text-primary font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Sau <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
