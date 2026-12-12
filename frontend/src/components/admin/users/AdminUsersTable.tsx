"use client";

import React from "react";
import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Lock,
  Shield,
  Trash2,
  Unlock,
} from "lucide-react";
import type {
  AdminUserListItem,
  AdminUserProvider,
  AdminUserRole,
  AdminUserStatus,
  AdminUserSummaryStats,
} from "@viecngon/types";
import {
  ROLE_META,
  STATUS_META,
  formatDateVi,
  getInitials,
  isValidImageSrc,
} from "./adminUsersMeta";
import AdminUsersTableToolbar from "./AdminUsersTableToolbar";
import {
  AdminUsersColGroup,
  AdminUsersEmptyState,
  AdminUsersErrorState,
  AdminUsersTableSkeleton,
} from "./AdminUsersTableStates";

export { ROLE_META, STATUS_META };

interface AdminUsersTableProps {
  items: AdminUserListItem[];
  summary?: AdminUserSummaryStats;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  currentAdminId?: string;
  searchText: string;
  roleFilter: AdminUserRole | "ALL";
  statusFilter: AdminUserStatus | "ALL";
  providerFilter: AdminUserProvider | "ALL";
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  errorMessage?: string;
  onSearchChange: (value: string) => void;
  onRoleFilterChange: (value: AdminUserRole | "ALL") => void;
  onStatusFilterChange: (value: AdminUserStatus | "ALL") => void;
  onProviderFilterChange: (value: AdminUserProvider | "ALL") => void;
  onResetFilters: () => void;
  onPageChange: (nextPage: number) => void;
  onRetry: () => void;
  onViewDetail: (user: AdminUserListItem) => void;
  onRequestLock: (user: AdminUserListItem) => void;
  onRequestActivate: (user: AdminUserListItem) => void;
  onRequestChangeRole: (user: AdminUserListItem) => void;
  onRequestDelete: (user: AdminUserListItem) => void;
}

export default function AdminUsersTable({
  items,
  summary,
  pagination,
  currentAdminId,
  searchText,
  roleFilter,
  statusFilter,
  providerFilter,
  isLoading,
  isFetching,
  isError,
  errorMessage,
  onSearchChange,
  onRoleFilterChange,
  onStatusFilterChange,
  onProviderFilterChange,
  onResetFilters,
  onPageChange,
  onRetry,
  onViewDetail,
  onRequestLock,
  onRequestActivate,
  onRequestChangeRole,
  onRequestDelete,
}: AdminUsersTableProps) {
  const hasActiveFilters =
    Boolean(searchText.trim()) ||
    roleFilter !== "ALL" ||
    statusFilter !== "ALL" ||
    providerFilter !== "ALL";

  const currentPage = pagination?.page ?? 1;
  const totalPages = pagination?.totalPages ?? 1;
  const totalItems = pagination?.total ?? 0;

  return (
    <div className="bg-surface-card border border-border-default rounded-xl shadow-xs overflow-hidden">
      <AdminUsersTableToolbar
        searchText={searchText}
        roleFilter={roleFilter}
        statusFilter={statusFilter}
        providerFilter={providerFilter}
        hasActiveFilters={hasActiveFilters}
        isFetching={isFetching}
        onSearchChange={onSearchChange}
        onRoleFilterChange={onRoleFilterChange}
        onStatusFilterChange={onStatusFilterChange}
        onProviderFilterChange={onProviderFilterChange}
        onResetFilters={onResetFilters}
        onRetry={onRetry}
      />

      {isError ? (
        <AdminUsersErrorState errorMessage={errorMessage} onRetry={onRetry} />
      ) : isLoading ? (
        <AdminUsersTableSkeleton />
      ) : items.length === 0 ? (
        <AdminUsersEmptyState
          hasActiveFilters={hasActiveFilters}
          onResetFilters={onResetFilters}
        />
      ) : (
        <div
          className={`overflow-x-auto transition-opacity ${isFetching ? "opacity-75" : "opacity-100"}`}
        >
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
            <tbody className="divide-y divide-border-default text-sm">
              {items.map((user) => {
                const roleInfo = ROLE_META[user.vaiTro] ?? {
                  label: user.vaiTro,
                  badgeClass:
                    "bg-surface-muted text-text-secondary border border-border-default",
                };
                const statusInfo = STATUS_META[user.trangThai] ?? {
                  label: user.trangThai,
                  badgeClass:
                    "bg-surface-muted text-text-secondary border border-border-default",
                  dotClass: "bg-text-muted",
                };
                const isSelf = currentAdminId === user.maTaiKhoan;

                return (
                  <tr
                    key={user.maTaiKhoan}
                    className="h-[70px] hover:bg-surface-page/80 transition-colors"
                  >
                    <td className="px-4">
                      <div className="flex items-center gap-3 min-w-0">
                        {isValidImageSrc(user.avatarUrl) ? (
                          <div className="relative w-10 h-10 rounded-full overflow-hidden border border-border-default shrink-0 bg-surface-muted">
                            <Image
                              src={user.avatarUrl}
                              alt={user.tenNguoiDung}
                              fill
                              unoptimized
                              sizes="40px"
                              className="object-cover"
                            />
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-primary-light text-primary font-bold text-xs flex items-center justify-center shrink-0 border border-primary-subtle">
                            {getInitials(user.tenNguoiDung, user.email)}
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => onViewDetail(user)}
                              title={user.tenNguoiDung}
                              className="font-semibold text-text-primary hover:text-primary truncate transition-colors text-left"
                            >
                              {user.tenNguoiDung}
                            </button>
                            {isSelf && (
                              <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-primary-light text-primary shrink-0">
                                Bạn
                              </span>
                            )}
                          </div>
                          <p
                            className="text-xs text-text-muted truncate"
                            title={user.email}
                          >
                            {user.email}
                          </p>
                          {user.companyName && (
                            <p
                              className="text-xs text-text-secondary truncate"
                              title={user.companyName}
                            >
                              {user.companyName}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${roleInfo.badgeClass}`}
                      >
                        {roleInfo.label}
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

                    <td className="px-4 whitespace-nowrap">
                      <span className="text-xs font-medium text-text-secondary bg-surface-muted px-2 py-1 rounded-md">
                        {user.provider === "GOOGLE" ? "Google" : "Email"}
                      </span>
                    </td>

                    <td className="px-4 whitespace-nowrap text-xs text-text-muted tabular-nums">
                      {formatDateVi(user.ngayTao)}
                    </td>

                    <td className="px-4 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onViewDetail(user)}
                          title="Xem chi tiết"
                          aria-label={`Xem chi tiết ${user.email}`}
                          className="p-2 rounded-lg border border-border-default bg-surface-card hover:bg-surface-muted text-text-secondary hover:text-primary transition-colors"
                        >
                          <Eye size={15} />
                        </button>

                        {user.vaiTro === "NHATUYENDUNG" && (
                          <button
                            type="button"
                            onClick={() => onRequestChangeRole(user)}
                            title="Đổi chức vụ trong công ty (Owner / HR)"
                            aria-label={`Đổi chức vụ công ty ${user.email}`}
                            className="p-2 rounded-lg border border-border-default bg-surface-card hover:bg-ai-light text-text-secondary hover:text-ai transition-colors"
                          >
                            <Shield size={15} />
                          </button>
                        )}

                        {user.trangThai === "HOATDONG" ? (
                          <button
                            type="button"
                            onClick={() => onRequestLock(user)}
                            disabled={isSelf}
                            title={
                              isSelf
                                ? "Không thể tự khóa tài khoản của bạn"
                                : "Khóa tài khoản vi phạm"
                            }
                            aria-label={`Khóa tài khoản ${user.email}`}
                            className="p-2 rounded-lg border border-danger-border bg-danger-soft hover:bg-danger-light text-danger-text disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                          >
                            <Lock size={15} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onRequestActivate(user)}
                            title="Kích hoạt tài khoản"
                            aria-label={`Kích hoạt tài khoản ${user.email}`}
                            className="p-2 rounded-lg border border-success-border bg-success-soft hover:bg-success-light text-success-text transition-colors"
                          >
                            <Unlock size={15} />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onRequestDelete(user)}
                          disabled={isSelf}
                          title={
                            isSelf
                              ? "Không thể tự xóa tài khoản của bạn"
                              : "Xóa tài khoản"
                          }
                          aria-label={`Xóa tài khoản ${user.email}`}
                          className="p-2 rounded-lg border border-danger-border bg-surface-card hover:bg-danger-soft text-danger-text disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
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
            tài khoản
          </span>
          {summary && (
            <>
              <span className="text-border-strong">•</span>
              <span className="tabular-nums">Hoạt động: <strong className="text-success-text">{summary.active}</strong></span>
              <span className="tabular-nums">Đã khóa: <strong className="text-danger-text">{summary.locked}</strong></span>
              <span className="tabular-nums">Chưa kích hoạt: <strong className="text-warning-text">{summary.unactivated}</strong></span>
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
