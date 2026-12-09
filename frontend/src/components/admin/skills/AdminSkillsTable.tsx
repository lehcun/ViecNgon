"use client";

import React from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  GitMerge,
  Pencil,
  Trash2,
} from "lucide-react";
import type {
  AdminSkillItem,
  AdminSkillSortBy,
  AdminSkillStatusFilter,
  AdminSkillUsageFilter,
} from "@viecngon/types";
import {
  AdminSkillsEmptyState,
  AdminSkillsErrorState,
  AdminSkillsTableSkeleton,
  AdminSkillsTableToolbar,
  FixedSkillsColGroup,
} from "./AdminSkillsTableToolbarAndStates";

interface AdminSkillsTableProps {
  items: AdminSkillItem[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary?: {
    total: number;
    inUse: number;
    unused: number;
    pending: number;
  };
  searchText: string;
  usageFilter: AdminSkillUsageFilter;
  statusFilter: AdminSkillStatusFilter;
  sortBy: AdminSkillSortBy;
  isLoading: boolean;
  isFetching: boolean;
  isApproving?: boolean;
  isError: boolean;
  errorMessage?: string;
  onSearchChange: (value: string) => void;
  onUsageFilterChange: (value: AdminSkillUsageFilter) => void;
  onStatusFilterChange: (value: AdminSkillStatusFilter) => void;
  onSortByChange: (value: AdminSkillSortBy) => void;
  onResetFilters: () => void;
  onPageChange: (nextPage: number) => void;
  onRetry: () => void;
  onRequestCreate: () => void;
  onApprove: (skill: AdminSkillItem) => void;
  onRequestEdit: (skill: AdminSkillItem) => void;
  onRequestMerge: (skill: AdminSkillItem) => void;
  onRequestDelete: (skill: AdminSkillItem) => void;
}

export default function AdminSkillsTable({
  items,
  pagination,
  summary,
  searchText,
  usageFilter,
  statusFilter,
  sortBy,
  isLoading,
  isFetching,
  isApproving,
  isError,
  errorMessage,
  onSearchChange,
  onUsageFilterChange,
  onStatusFilterChange,
  onSortByChange,
  onResetFilters,
  onPageChange,
  onRetry,
  onRequestCreate,
  onApprove,
  onRequestEdit,
  onRequestMerge,
  onRequestDelete,
}: AdminSkillsTableProps) {
  const hasActiveFilters =
    Boolean(searchText.trim()) ||
    usageFilter !== "ALL" ||
    statusFilter !== "ALL" ||
    sortBy !== "tenKyNang";

  const currentPage = pagination?.page ?? 1;
  const totalPages = pagination?.totalPages ?? 1;

  return (
    <div className="bg-surface-card border border-border-default rounded-xl shadow-xs overflow-hidden">
      <AdminSkillsTableToolbar
        searchText={searchText}
        usageFilter={usageFilter}
        statusFilter={statusFilter}
        pendingCount={summary?.pending ?? 0}
        sortBy={sortBy}
        hasActiveFilters={hasActiveFilters}
        isFetching={isFetching}
        onSearchChange={onSearchChange}
        onUsageFilterChange={onUsageFilterChange}
        onStatusFilterChange={onStatusFilterChange}
        onSortByChange={onSortByChange}
        onResetFilters={onResetFilters}
        onRetry={onRetry}
        onRequestCreate={onRequestCreate}
      />

      {isError ? (
        <AdminSkillsErrorState errorMessage={errorMessage} onRetry={onRetry} />
      ) : isLoading ? (
        <AdminSkillsTableSkeleton />
      ) : items.length === 0 ? (
        <AdminSkillsEmptyState />
      ) : (
        <div
          className={`overflow-x-auto transition-opacity ${isFetching ? "opacity-75" : "opacity-100"}`}
        >
          <table className="w-full min-w-[780px] table-fixed text-left border-collapse">
            <FixedSkillsColGroup />
            <thead>
              <tr className="bg-surface-page border-b border-border-default text-xs font-semibold uppercase tracking-wider text-text-muted">
                <th className="py-3.5 px-4">Tên kỹ năng</th>
                <th className="py-3.5 px-4">Tin tuyển dụng</th>
                <th className="py-3.5 px-4">Ứng viên</th>
                <th className="py-3.5 px-4">Trạng thái</th>
                <th className="py-3.5 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-default text-sm">
              {items.map((skill) => {
                const isInUse = skill.totalUsage > 0;
                const isPending = skill.trangThai === "CHO_DUYET";
                return (
                  <tr
                    key={skill.maKyNang}
                    className="min-h-16 hover:bg-surface-page/80 transition-colors"
                  >
                    <td className="py-2.5 px-4">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="w-7 h-7 rounded-md bg-primary-light text-primary flex items-center justify-center shrink-0 mt-0.5">
                          <Code2 size={14} />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className="font-semibold text-text-primary truncate"
                              title={skill.tenKyNang}
                            >
                              {skill.tenKyNang}
                            </span>
                            {isPending && (
                              <span className="px-1.5 py-0.5 rounded bg-warning-soft text-warning-text border border-warning-border text-[10px] font-semibold">
                                Chờ duyệt ({skill.nguonTao})
                              </span>
                            )}
                          </div>
                          {skill.aliases.length > 0 && (
                            <p className="text-[11px] text-text-muted truncate mt-0.5">
                              Alias:{" "}
                              {skill.aliases.map((a) => a.tenAlias).join(", ")}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 whitespace-nowrap text-xs font-semibold text-text-primary tabular-nums">
                      {skill.jobsCount} tin
                    </td>

                    <td className="px-4 whitespace-nowrap text-xs font-semibold text-text-primary tabular-nums">
                      {skill.candidatesCount} hồ sơ
                    </td>

                    <td className="px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                          isInUse
                            ? "bg-success-soft text-success-text border border-success-border"
                            : "bg-surface-muted text-text-muted border border-border-default"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isInUse ? "bg-success" : "bg-text-placeholder"
                          }`}
                        />
                        {isInUse ? "Đang sử dụng" : "Chưa sử dụng"}
                      </span>
                    </td>

                    <td className="px-4 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {isPending && (
                          <button
                            type="button"
                            disabled={isApproving}
                            onClick={() => onApprove(skill)}
                            title="Duyệt thành kỹ năng chuẩn"
                            aria-label={`Duyệt chuẩn ${skill.tenKyNang}`}
                            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-success text-white hover:opacity-90 text-xs font-semibold disabled:opacity-50"
                          >
                            <CheckCircle2 size={13} />
                            Duyệt
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onRequestEdit(skill)}
                          title="Đổi tên chuẩn hóa"
                          aria-label={`Đổi tên ${skill.tenKyNang}`}
                          className="p-2 rounded-lg border border-border-default bg-surface-card hover:bg-surface-muted text-text-secondary hover:text-primary transition-colors"
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          type="button"
                          onClick={() => onRequestMerge(skill)}
                          title="Gộp vào kỹ năng chuẩn khác"
                          aria-label={`Gộp kỹ năng ${skill.tenKyNang}`}
                          className="p-2 rounded-lg border border-border-default bg-surface-card hover:bg-ai-light text-text-secondary hover:text-ai transition-colors"
                        >
                          <GitMerge size={15} />
                        </button>

                        <button
                          type="button"
                          disabled={isInUse}
                          onClick={() => onRequestDelete(skill)}
                          title={
                            isInUse
                              ? "Đang được gắn trên Job/Ứng viên — hãy dùng nút Gộp kỹ năng"
                              : "Xóa kỹ năng chưa sử dụng"
                          }
                          aria-label={`Xóa kỹ năng ${skill.tenKyNang}`}
                          className="p-2 rounded-lg border border-danger-border bg-surface-card hover:bg-danger-soft text-danger-text disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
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

      {/* Footer thống kê gọn + Phân trang */}
      <div className="px-4 py-3 border-t border-border-default bg-surface-page/60 flex flex-col md:flex-row items-start md:items-center justify-between gap-2.5 text-xs text-text-muted">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            {hasActiveFilters ? "Kết quả lọc:" : "Tổng cộng:"}{" "}
            <strong className="text-text-primary tabular-nums">
              {summary?.total ?? 0}
            </strong>{" "}
            kỹ năng
          </span>
          {summary && (
            <>
              <span className="text-border-strong">•</span>
              <span>
                Đang sử dụng:{" "}
                <strong className="text-success-text">{summary.inUse}</strong>
              </span>
              <span>
                Chưa sử dụng:{" "}
                <strong className="text-text-secondary">
                  {summary.unused}
                </strong>
              </span>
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
            <ChevronLeft size={14} />
            Trước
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
            Sau
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
