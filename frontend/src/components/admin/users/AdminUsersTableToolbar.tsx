"use client";

import { RefreshCw, RotateCcw, Search } from "lucide-react";
import type {
  AdminUserProvider,
  AdminUserRole,
  AdminUserStatus,
} from "@viecngon/types";

interface AdminUsersTableToolbarProps {
  searchText: string;
  roleFilter: AdminUserRole | "ALL";
  statusFilter: AdminUserStatus | "ALL";
  providerFilter: AdminUserProvider | "ALL";
  hasActiveFilters: boolean;
  isFetching: boolean;
  onSearchChange: (value: string) => void;
  onRoleFilterChange: (value: AdminUserRole | "ALL") => void;
  onStatusFilterChange: (value: AdminUserStatus | "ALL") => void;
  onProviderFilterChange: (value: AdminUserProvider | "ALL") => void;
  onResetFilters: () => void;
  onRetry: () => void;
}

export default function AdminUsersTableToolbar({
  searchText,
  roleFilter,
  statusFilter,
  providerFilter,
  hasActiveFilters,
  isFetching,
  onSearchChange,
  onRoleFilterChange,
  onStatusFilterChange,
  onProviderFilterChange,
  onResetFilters,
  onRetry,
}: AdminUsersTableToolbarProps) {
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
          placeholder="Tìm theo tên, email, SĐT hoặc công ty..."
          aria-label="Tìm kiếm tài khoản người dùng"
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
          value={roleFilter}
          onChange={(e) =>
            onRoleFilterChange(e.target.value as AdminUserRole | "ALL")
          }
          aria-label="Lọc theo vai trò"
          className="h-10 w-40 px-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-primary shrink-0"
        >
          <option value="ALL">Tất cả vai trò</option>
          <option value="UNGVIEN">Ứng viên</option>
          <option value="NHATUYENDUNG">Nhà tuyển dụng</option>
          <option value="ADMIN">Quản trị viên</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) =>
            onStatusFilterChange(e.target.value as AdminUserStatus | "ALL")
          }
          aria-label="Lọc theo trạng thái"
          className="h-10 w-44 px-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-primary shrink-0"
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="HOATDONG">Hoạt động</option>
          <option value="KHOA">Đã khóa</option>
          <option value="CHUAKICHHOAT">Chưa kích hoạt</option>
        </select>

        <select
          value={providerFilter}
          onChange={(e) =>
            onProviderFilterChange(e.target.value as AdminUserProvider | "ALL")
          }
          aria-label="Lọc theo phương thức đăng nhập"
          className="h-10 w-40 px-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-primary shrink-0"
        >
          <option value="ALL">Mọi phương thức</option>
          <option value="LOCAL">Email / Mật khẩu</option>
          <option value="GOOGLE">Google</option>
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
