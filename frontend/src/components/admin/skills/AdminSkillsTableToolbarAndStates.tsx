"use client";

import { AlertCircle, Code2, Plus, RefreshCw, RotateCcw, Search } from "lucide-react";
import type {
  AdminSkillSortBy,
  AdminSkillStatusFilter,
  AdminSkillUsageFilter,
} from "@viecngon/types";

export function FixedSkillsColGroup() {
  return (
    <colgroup>
      <col className="w-[34%]" />
      <col className="w-[15%]" />
      <col className="w-[15%]" />
      <col className="w-[18%]" />
      <col className="w-[18%]" />
    </colgroup>
  );
}

interface AdminSkillsTableToolbarProps {
  searchText: string;
  usageFilter: AdminSkillUsageFilter;
  statusFilter: AdminSkillStatusFilter;
  pendingCount: number;
  sortBy: AdminSkillSortBy;
  hasActiveFilters: boolean;
  isFetching: boolean;
  onSearchChange: (value: string) => void;
  onUsageFilterChange: (value: AdminSkillUsageFilter) => void;
  onStatusFilterChange: (value: AdminSkillStatusFilter) => void;
  onSortByChange: (value: AdminSkillSortBy) => void;
  onResetFilters: () => void;
  onRetry: () => void;
  onRequestCreate: () => void;
}

const STATUS_TABS: Array<{ key: AdminSkillStatusFilter; label: string }> = [
  { key: "ALL", label: "Tất cả" },
  { key: "DA_DUYET", label: "Đã duyệt chuẩn" },
  { key: "CHO_DUYET", label: "Chờ duyệt (AI)" },
];

export function AdminSkillsTableToolbar({
  searchText,
  usageFilter,
  statusFilter,
  pendingCount,
  sortBy,
  hasActiveFilters,
  isFetching,
  onSearchChange,
  onUsageFilterChange,
  onStatusFilterChange,
  onSortByChange,
  onResetFilters,
  onRetry,
  onRequestCreate,
}: AdminSkillsTableToolbarProps) {
  return (
    <div className="p-4 border-b border-border-default space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {STATUS_TABS.map((tab) => {
          const isActive = statusFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onStatusFilterChange(tab.key)}
              className={`inline-flex items-center gap-2 h-8 px-3 rounded-lg text-xs font-semibold transition-colors ${
                isActive
                  ? "bg-primary text-white shadow-xs"
                  : "bg-surface-page text-text-secondary hover:bg-surface-muted border border-border-default"
              }`}
            >
              <span>{tab.label}</span>
              {tab.key === "CHO_DUYET" && pendingCount > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] tabular-nums ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-warning-soft text-warning-text"
                  }`}
                >
                  {pendingCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col xl:flex-row gap-3 xl:items-center xl:justify-between">
      <div className="relative w-full xl:w-80 shrink-0">
        <Search
          size={16}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-placeholder pointer-events-none"
        />
        <input
          type="text"
          value={searchText}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Tìm kỹ năng (ReactJS, NestJS, Docker...)"
          aria-label="Tìm kiếm kỹ năng IT"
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
          value={usageFilter}
          onChange={(e) =>
            onUsageFilterChange(e.target.value as AdminSkillUsageFilter)
          }
          aria-label="Lọc trạng thái sử dụng"
          className="h-10 w-44 px-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-primary shrink-0"
        >
          <option value="ALL">Tất cả kỹ năng</option>
          <option value="IN_USE">Đang sử dụng</option>
          <option value="UNUSED">Chưa sử dụng</option>
        </select>

        <select
          value={sortBy}
          onChange={(e) => onSortByChange(e.target.value as AdminSkillSortBy)}
          aria-label="Sắp xếp danh sách kỹ năng"
          className="h-10 w-44 px-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-primary shrink-0"
        >
          <option value="tenKyNang">Sắp xếp: Tên A-Z</option>
          <option value="jobsCount">Nhiều tin tuyển nhất</option>
          <option value="candidatesCount">Nhiều ứng viên nhất</option>
        </select>

        <button
          type="button"
          onClick={onRetry}
          disabled={isFetching}
          title="Tải lại"
          aria-label="Tải lại danh sách kỹ năng"
          className="inline-flex items-center justify-center h-10 w-10 rounded-lg border border-border-default bg-surface-card hover:bg-surface-muted text-text-secondary disabled:opacity-50 transition-colors shrink-0"
        >
          <RefreshCw size={15} className={isFetching ? "animate-spin" : ""} />
        </button>

        <button
          type="button"
          onClick={onRequestCreate}
          className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold shadow-xs transition-colors shrink-0"
        >
          <Plus size={16} />
          Thêm kỹ năng
        </button>
      </div>
      </div>
    </div>
  );
}

export function AdminSkillsTableSkeleton() {
  return (
    <div className="overflow-x-auto">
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
        <tbody className="divide-y divide-border-default">
          {Array.from({ length: 6 }).map((_, idx) => (
            <tr key={idx} className="h-[60px] animate-pulse">
              <td className="px-4"><div className="h-4 w-36 bg-surface-subtle rounded" /></td>
              <td className="px-4"><div className="h-4 w-12 bg-surface-muted rounded" /></td>
              <td className="px-4"><div className="h-4 w-12 bg-surface-muted rounded" /></td>
              <td className="px-4"><div className="h-6 w-24 bg-surface-subtle rounded-full" /></td>
              <td className="px-4">
                <div className="flex justify-end gap-1.5">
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

export function AdminSkillsErrorState({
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
        Không thể tải từ điển kỹ năng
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

export function AdminSkillsEmptyState() {
  return (
    <div className="p-12 text-center">
      <div className="w-12 h-12 rounded-full bg-surface-muted text-text-muted flex items-center justify-center mx-auto mb-3">
        <Code2 size={22} />
      </div>
      <h3 className="text-base font-semibold text-text-primary">
        Không có kỹ năng nào phù hợp
      </h3>
      <p className="text-sm text-text-muted mt-1">
        Thử đổi từ khóa tìm kiếm hoặc bấm &ldquo;Thêm kỹ năng&rdquo; mới.
      </p>
    </div>
  );
}
