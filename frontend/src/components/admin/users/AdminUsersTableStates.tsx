"use client";

import { AlertCircle, RefreshCw, RotateCcw, Users } from "lucide-react";

export function AdminUsersColGroup() {
  return (
    <colgroup>
      <col className="w-[34%]" />
      <col className="w-[13%]" />
      <col className="w-[14%]" />
      <col className="w-[11%]" />
      <col className="w-[10%]" />
      <col className="w-[18%]" />
    </colgroup>
  );
}

export function AdminUsersTableSkeleton() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[960px] table-fixed text-left border-collapse">
        <AdminUsersColGroup />
        <thead>
          <tr className="bg-surface-page border-b border-border-default text-xs font-semibold uppercase tracking-wider text-text-muted">
            <th className="py-3.5 px-4">Người dùng</th>
            <th className="py-3.5 px-4">Vai trò</th>
            <th className="py-3.5 px-4">Trạng thái</th>
            <th className="py-3.5 px-4">Phương thức</th>
            <th className="py-3.5 px-4">Ngày tạo</th>
            <th className="py-3.5 px-4 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border-default">
          {Array.from({ length: 6 }).map((_, idx) => (
            <tr key={idx} className="h-[70px] animate-pulse">
              <td className="px-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-surface-subtle shrink-0" />
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="h-4 w-36 bg-surface-subtle rounded" />
                    <div className="h-3 w-48 bg-surface-muted rounded" />
                  </div>
                </div>
              </td>
              <td className="px-4">
                <div className="h-6 w-24 bg-surface-subtle rounded-full" />
              </td>
              <td className="px-4">
                <div className="h-6 w-24 bg-surface-subtle rounded-full" />
              </td>
              <td className="px-4">
                <div className="h-5 w-16 bg-surface-muted rounded" />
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

export function AdminUsersErrorState({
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
        Không thể tải danh sách người dùng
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

export function AdminUsersEmptyState({
  hasActiveFilters,
  onResetFilters,
}: {
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}) {
  return (
    <div className="p-12 text-center">
      <div className="w-12 h-12 rounded-full bg-surface-muted text-text-muted flex items-center justify-center mx-auto mb-3">
        <Users size={22} />
      </div>
      <h3 className="text-base font-semibold text-text-primary">
        Không tìm thấy tài khoản phù hợp
      </h3>
      <p className="text-sm text-text-muted mt-1">
        Thử thay đổi từ khóa tìm kiếm hoặc điều chỉnh bộ lọc vai trò, trạng
        thái.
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
