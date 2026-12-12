"use client";

import React from "react";
import Image from "next/image";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Trash2,
  XCircle,
} from "lucide-react";
import type {
  AdminJobListItem,
  AdminJobStatus,
  AdminJobSummaryStats,
} from "@viecngon/types";
import {
  JOB_STATUS_META,
  formatDateVi,
  formatSalaryRange,
  isValidImageSrc,
} from "./adminJobsMeta";
import {
  AdminJobsEmptyState,
  AdminJobsErrorState,
  AdminJobsTableSkeleton,
  AdminJobsTableToolbar,
  FixedJobsColGroup,
} from "./AdminJobsTableToolbarAndStates";

export { JOB_STATUS_META, formatSalaryRange };

interface AdminJobsTableProps {
  items: AdminJobListItem[];
  summary?: AdminJobSummaryStats;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  searchText: string;
  statusFilter: AdminJobStatus | "ALL";
  cityFilter: string;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  errorMessage?: string;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: AdminJobStatus | "ALL") => void;
  onCityFilterChange: (value: string) => void;
  onResetFilters: () => void;
  onPageChange: (nextPage: number) => void;
  onRetry: () => void;
  onViewDetail: (job: AdminJobListItem) => void;
  onRequestApprove: (job: AdminJobListItem) => void;
  onRequestReject: (job: AdminJobListItem) => void;
  onRequestHide: (job: AdminJobListItem) => void;
  onRequestDelete: (job: AdminJobListItem) => void;
}

export default function AdminJobsTable({
  items,
  summary,
  pagination,
  searchText,
  statusFilter,
  cityFilter,
  isLoading,
  isFetching,
  isError,
  errorMessage,
  onSearchChange,
  onStatusFilterChange,
  onCityFilterChange,
  onResetFilters,
  onPageChange,
  onRetry,
  onViewDetail,
  onRequestApprove,
  onRequestReject,
  onRequestHide,
  onRequestDelete,
}: AdminJobsTableProps) {
  const hasActiveFilters =
    Boolean(searchText.trim()) ||
    statusFilter !== "ALL" ||
    cityFilter !== "ALL";

  const currentPage = pagination?.page ?? 1;
  const totalPages = pagination?.totalPages ?? 1;
  const totalItems = pagination?.total ?? 0;

  return (
    <div className="bg-surface-card border border-border-default rounded-xl shadow-xs overflow-hidden">
      <AdminJobsTableToolbar
        searchText={searchText}
        statusFilter={statusFilter}
        cityFilter={cityFilter}
        hasActiveFilters={hasActiveFilters}
        isFetching={isFetching}
        onSearchChange={onSearchChange}
        onStatusFilterChange={onStatusFilterChange}
        onCityFilterChange={onCityFilterChange}
        onResetFilters={onResetFilters}
        onRetry={onRetry}
      />

      {isError ? (
        <AdminJobsErrorState errorMessage={errorMessage} onRetry={onRetry} />
      ) : isLoading ? (
        <AdminJobsTableSkeleton />
      ) : items.length === 0 ? (
        <AdminJobsEmptyState
          hasActiveFilters={hasActiveFilters}
          onResetFilters={onResetFilters}
        />
      ) : (
        <div
          className={`overflow-x-auto transition-opacity ${isFetching ? "opacity-75" : "opacity-100"}`}
        >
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
            <tbody className="divide-y divide-border-default text-sm">
              {items.map((job) => {
                const statusInfo = JOB_STATUS_META[job.trangThai] ?? {
                  label: job.trangThai,
                  badgeClass:
                    "bg-surface-muted text-text-secondary border border-border-default",
                  dotClass: "bg-text-muted",
                };
                const canApprove =
                  job.trangThai === "CHO_DUYET" ||
                  job.trangThai === "TU_CHOI" ||
                  job.trangThai === "DA_AN";
                const canReject = job.trangThai === "CHO_DUYET";
                const canHide = job.trangThai === "DA_DUYET";

                return (
                  <tr
                    key={job.maCongViec}
                    className="h-[74px] hover:bg-surface-page/80 transition-colors"
                  >
                    <td className="px-4">
                      <div className="flex items-center gap-3 min-w-0">
                        {isValidImageSrc(job.company.logoUrl) ? (
                          <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-border-default shrink-0 bg-surface-card">
                            <Image
                              src={job.company.logoUrl}
                              alt={job.company.tenCongTy}
                              fill
                              unoptimized
                              sizes="40px"
                              className="object-contain p-1"
                            />
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-primary-light text-primary font-bold text-xs flex items-center justify-center shrink-0 border border-primary-subtle">
                            {job.company.tenCongTy.slice(0, 2).toUpperCase()}
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => onViewDetail(job)}
                            title={job.tenCongViec}
                            className="font-semibold text-text-primary hover:text-primary truncate block max-w-full text-left transition-colors"
                          >
                            {job.tenCongViec}
                          </button>
                          <p
                            className="text-xs text-text-muted truncate"
                            title={`${job.company.tenCongTy} · ${job.recruiter.email}`}
                          >
                            {job.company.tenCongTy} · {job.recruiter.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 whitespace-nowrap">
                      <span className="text-xs font-semibold text-success-text tabular-nums">
                        {formatSalaryRange(
                          job.mucLuongToiThieu,
                          job.mucLuongToiDa,
                        )}
                      </span>
                      <p className="text-[11px] text-text-muted truncate">
                        {job.capBac || job.loaiHinh}
                      </p>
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

                    <td className="px-4 whitespace-nowrap">
                      <span className="text-xs text-text-secondary truncate block">
                        {job.thanhPho || "Toàn quốc"}
                      </span>
                      <span className="text-[11px] text-text-muted">
                        {job.hinhThucLamViec || job.loaiHinh}
                      </span>
                    </td>

                    <td className="px-4 whitespace-nowrap text-xs text-text-muted tabular-nums">
                      {formatDateVi(job.ngayDang)}
                    </td>

                    <td className="px-4 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onViewDetail(job)}
                          title="Xem chi tiết tin"
                          aria-label={`Xem chi tiết ${job.tenCongViec}`}
                          className="p-2 rounded-lg border border-border-default bg-surface-card hover:bg-surface-muted text-text-secondary hover:text-primary transition-colors"
                        >
                          <Eye size={15} />
                        </button>

                        {canApprove && (
                          <button
                            type="button"
                            onClick={() => onRequestApprove(job)}
                            title="Duyệt hiển thị công khai"
                            aria-label={`Duyệt tin ${job.tenCongViec}`}
                            className="p-2 rounded-lg border border-success-border bg-success-soft hover:bg-success-light text-success-text transition-colors"
                          >
                            <CheckCircle2 size={15} />
                          </button>
                        )}

                        {canReject && (
                          <button
                            type="button"
                            onClick={() => onRequestReject(job)}
                            title="Từ chối tin"
                            aria-label={`Từ chối tin ${job.tenCongViec}`}
                            className="p-2 rounded-lg border border-danger-border bg-danger-soft hover:bg-danger-light text-danger-text transition-colors"
                          >
                            <XCircle size={15} />
                          </button>
                        )}

                        {canHide && (
                          <button
                            type="button"
                            onClick={() => onRequestHide(job)}
                            title="Ẩn tin khỏi công khai"
                            aria-label={`Ẩn tin ${job.tenCongViec}`}
                            className="p-2 rounded-lg border border-warning-border bg-warning-soft hover:bg-warning-light text-warning-text transition-colors"
                          >
                            <EyeOff size={15} />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onRequestDelete(job)}
                          title="Xóa tin tuyển dụng"
                          aria-label={`Xóa tin ${job.tenCongViec}`}
                          className="p-2 rounded-lg border border-danger-border bg-surface-card hover:bg-danger-soft text-danger-text transition-colors"
                        >
                          <Trash2 size={15} />
                        </button>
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
              {totalItems.toLocaleString("vi-VN")}
            </strong>{" "}
            tin
          </span>
          {summary && (
            <>
              <span className="text-border-strong">•</span>
              <span className="tabular-nums">Chờ duyệt: <strong className="text-warning-text">{summary.pending}</strong></span>
              <span className="tabular-nums">Đang tuyển: <strong className="text-success-text">{summary.approved}</strong></span>
              <span className="tabular-nums">Từ chối: <strong className="text-danger-text">{summary.rejected}</strong></span>
              <span className="tabular-nums">Đã ẩn: <strong className="text-text-secondary">{summary.hidden}</strong></span>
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
