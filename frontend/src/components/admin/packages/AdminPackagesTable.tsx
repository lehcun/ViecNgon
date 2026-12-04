"use client";

import React from "react";
import { Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import type { AdminPackageItem, AdminPackageStatus } from "@viecngon/types";
import {
  AdminPackagesEmptyState,
  AdminPackagesErrorState,
  AdminPackagesTableSkeleton,
  AdminPackagesTableToolbar,
  BADGE_META,
  FixedPackagesColGroup,
  formatVnd,
} from "./AdminPackagesTableToolbarAndStates";

export { BADGE_META, formatVnd };

interface AdminPackagesTableProps {
  items: AdminPackageItem[];
  summary?: { total: number; active: number; hidden: number };
  searchText: string;
  statusFilter: AdminPackageStatus | "ALL";
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  errorMessage?: string;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: AdminPackageStatus | "ALL") => void;
  onResetFilters: () => void;
  onRetry: () => void;
  onCreateNew: () => void;
  onEdit: (pkg: AdminPackageItem) => void;
  onToggleStatus: (pkg: AdminPackageItem) => void;
  onDelete: (pkg: AdminPackageItem) => void;
}

export default function AdminPackagesTable({
  items,
  summary,
  searchText,
  statusFilter,
  isLoading,
  isFetching,
  isError,
  errorMessage,
  onSearchChange,
  onStatusFilterChange,
  onResetFilters,
  onRetry,
  onCreateNew,
  onEdit,
  onToggleStatus,
  onDelete,
}: AdminPackagesTableProps) {
  const hasActiveFilters = Boolean(searchText.trim()) || statusFilter !== "ALL";

  return (
    <div className="bg-surface-card border border-border-default rounded-xl shadow-xs overflow-hidden">
      <AdminPackagesTableToolbar
        searchText={searchText}
        statusFilter={statusFilter}
        hasActiveFilters={hasActiveFilters}
        isFetching={isFetching}
        onSearchChange={onSearchChange}
        onStatusFilterChange={onStatusFilterChange}
        onResetFilters={onResetFilters}
        onRetry={onRetry}
        onCreateNew={onCreateNew}
      />

      {isError ? (
        <AdminPackagesErrorState
          errorMessage={errorMessage}
          onRetry={onRetry}
        />
      ) : isLoading ? (
        <AdminPackagesTableSkeleton />
      ) : items.length === 0 ? (
        <AdminPackagesEmptyState />
      ) : (
        <div
          className={`overflow-x-auto transition-opacity ${isFetching ? "opacity-75" : "opacity-100"}`}
        >
          <table className="w-full min-w-[960px] table-fixed text-left border-collapse">
            <FixedPackagesColGroup />
            <thead>
              <tr className="bg-surface-page border-b border-border-default text-xs font-semibold uppercase tracking-wider text-text-muted">
                <th className="py-3.5 px-4">Tên gói &amp; Quyền lợi</th>
                <th className="py-3.5 px-4">Giá bán</th>
                <th className="py-3.5 px-4">Định mức</th>
                <th className="py-3.5 px-4">Huy hiệu</th>
                <th className="py-3.5 px-4">Lượt mua</th>
                <th className="py-3.5 px-4">Trạng thái</th>
                <th className="py-3.5 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-default text-sm">
              {items.map((pkg) => {
                const badge = pkg.loaiHuyHieu
                  ? BADGE_META[pkg.loaiHuyHieu]
                  : null;
                const isActive = pkg.trangThai === "HOATDONG";

                return (
                  <tr
                    key={pkg.maGoi}
                    className="h-[74px] hover:bg-surface-page/80 transition-colors"
                  >
                    <td className="px-4">
                      <p
                        className="font-semibold text-text-primary truncate"
                        title={pkg.tieuDe}
                      >
                        {pkg.tieuDe}
                      </p>
                      <p
                        className="text-xs text-text-muted truncate mt-0.5"
                        title={pkg.moTaNgan || ""}
                      >
                        {pkg.moTaNgan || `${pkg.quyenLoi.length} quyền lợi`}
                      </p>
                    </td>

                    <td className="px-4 whitespace-nowrap">
                      <span className="font-bold text-success-text tabular-nums">
                        {formatVnd(pkg.gia)}
                      </span>
                      <p className="text-[11px] text-text-muted">
                        Ưu tiên cấp {pkg.capDoUuTien}
                      </p>
                    </td>

                    <td className="px-4 whitespace-nowrap text-xs text-text-secondary">
                      <p className="font-semibold text-text-primary">
                        {pkg.soLuotDangTin} lượt đăng
                      </p>
                      <p className="text-text-muted">
                        Hiệu lực {pkg.thoiGianHieuLuc} ngày
                      </p>
                    </td>

                    <td className="px-4 whitespace-nowrap">
                      {badge ? (
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${badge.badgeClass}`}
                        >
                          {badge.label}
                        </span>
                      ) : (
                        <span className="text-xs text-text-muted">—</span>
                      )}
                    </td>

                    <td className="px-4 whitespace-nowrap">
                      <p className="font-semibold text-text-primary tabular-nums">
                        {pkg.purchasesCount}
                      </p>
                      <p className="text-[11px] text-text-muted tabular-nums">
                        {formatVnd(pkg.totalRevenue)}
                      </p>
                    </td>

                    <td className="px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                          isActive
                            ? "bg-success-soft text-success-text border border-success-border"
                            : "bg-surface-muted text-text-muted border border-border-default"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isActive ? "bg-success" : "bg-text-placeholder"
                          }`}
                        />
                        {isActive ? "Mở bán" : "Đã ẩn"}
                      </span>
                    </td>

                    <td className="px-4 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEdit(pkg)}
                          title="Chỉnh sửa gói"
                          aria-label={`Chỉnh sửa ${pkg.tieuDe}`}
                          className="p-2 rounded-lg border border-border-default bg-surface-card hover:bg-surface-muted text-text-secondary hover:text-primary transition-colors"
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleStatus(pkg)}
                          title={
                            isActive
                              ? "Ẩn gói khỏi trang bảng giá"
                              : "Hiển thị lại gói"
                          }
                          aria-label={
                            isActive
                              ? `Ẩn gói ${pkg.tieuDe}`
                              : `Hiện gói ${pkg.tieuDe}`
                          }
                          className={`p-2 rounded-lg border transition-colors ${
                            isActive
                              ? "border-warning-border bg-warning-soft hover:bg-warning-light text-warning-text"
                              : "border-success-border bg-success-soft hover:bg-success-light text-success-text"
                          }`}
                        >
                          {isActive ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>

                        <button
                          type="button"
                          onClick={() => onDelete(pkg)}
                          title="Xóa gói dịch vụ"
                          aria-label={`Xóa gói ${pkg.tieuDe}`}
                          className="p-2 rounded-lg border border-danger-border bg-danger-soft hover:bg-danger-light text-danger-text transition-colors"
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

      <div className="px-4 py-3 border-t border-border-default bg-surface-page/60 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-muted">
        <span>
          {hasActiveFilters ? "Kết quả lọc:" : "Tổng cộng:"}{" "}
          <strong className="text-text-primary tabular-nums">
            {summary?.total ?? items.length}
          </strong>{" "}
          gói dịch vụ
        </span>
        {summary && (
          <>
            <span className="text-border-strong">•</span>
            <span>
              Đang mở bán:{" "}
              <strong className="text-success-text">{summary.active}</strong>
            </span>
            <span>
              Đã ẩn:{" "}
              <strong className="text-text-secondary">{summary.hidden}</strong>
            </span>
          </>
        )}
      </div>
    </div>
  );
}
