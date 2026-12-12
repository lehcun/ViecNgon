"use client";

import React from "react";
import Image from "next/image";
import type {
  AdminCompanyItem,
  AdminCompanySummary,
  CompanyKybStatus,
} from "@viecngon/types";
import {
  AlertCircle,
  Building2,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileCheck2,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  COMPANY_KYB_META,
  formatCompanyDate,
  isValidCompanyMediaUrl,
} from "./adminCompaniesMeta";

interface AdminCompaniesTableProps {
  items: AdminCompanyItem[];
  summary?: AdminCompanySummary;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  searchText: string;
  kybStatus: CompanyKybStatus | "ALL";
  isLoading: boolean;
  isFetching: boolean;
  isSubmitting?: boolean;
  isError: boolean;
  errorMessage?: string;
  onSearchChange: (val: string) => void;
  onStatusChange: (status: CompanyKybStatus | "ALL") => void;
  onPageChange: (page: number) => void;
  onRetry: () => void;
  onInspect: (company: AdminCompanyItem) => void;
  onApproveKyb: (company: AdminCompanyItem) => void;
  onOpenSuspend: (company: AdminCompanyItem) => void;
}

const STATUS_TABS: Array<{
  key: CompanyKybStatus | "ALL";
  label: string;
  summaryKey: keyof AdminCompanySummary;
}> = [
  { key: "ALL", label: "Tất cả", summaryKey: "all" },
  { key: "CHO_XAC_THUC", label: "Chờ xác thực", summaryKey: "pending" },
  { key: "DA_XAC_THUC", label: "Đã xác thực", summaryKey: "verified" },
  { key: "TU_CHOI", label: "Từ chối", summaryKey: "rejected" },
  { key: "BI_DINH_CHI", label: "Bị đình chỉ", summaryKey: "suspended" },
];

export default function AdminCompaniesTable({
  items,
  summary,
  pagination,
  searchText,
  kybStatus,
  isLoading,
  isFetching,
  isSubmitting = false,
  isError,
  errorMessage,
  onSearchChange,
  onStatusChange,
  onPageChange,
  onRetry,
  onInspect,
  onApproveKyb,
  onOpenSuspend,
}: AdminCompaniesTableProps) {
  const currentPage = pagination?.page ?? 1;
  const totalPages = pagination?.totalPages ?? 1;

  return (
    <div className="bg-surface-card border border-border-default rounded-xl shadow-xs overflow-hidden">
      <div className="p-4 border-b border-border-default space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_TABS.map((tab) => {
            const count = summary?.[tab.summaryKey];
            const isActive = kybStatus === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onStatusChange(tab.key)}
                className={`inline-flex items-center gap-2 h-9 px-3.5 rounded-lg text-xs font-semibold transition-colors ${
                  isActive
                    ? "bg-primary text-white shadow-xs"
                    : "bg-surface-page text-text-secondary hover:bg-surface-muted border border-border-default"
                }`}
              >
                <span>{tab.label}</span>
                {count !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] tabular-nums ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-surface-muted text-text-muted"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-96">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-placeholder pointer-events-none"
            />
            <input
              type="text"
              value={searchText}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Tìm tên công ty, tên pháp lý, mã số thuế..."
              aria-label="Tìm kiếm doanh nghiệp"
              className="w-full h-10 pl-10 pr-4 rounded-lg border border-border-default bg-surface-page text-sm text-text-primary placeholder:text-text-placeholder focus:outline-none focus:border-primary focus:bg-surface-card transition-colors"
            />
          </div>

          <button
            type="button"
            onClick={onRetry}
            disabled={isFetching}
            aria-label="Tải lại danh sách doanh nghiệp"
            className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-lg border border-border-default bg-surface-card hover:bg-surface-muted text-xs font-semibold text-text-secondary disabled:opacity-50"
          >
            <RefreshCw size={14} className={isFetching ? "animate-spin" : ""} />
            Làm mới
          </button>
        </div>
      </div>

      {isError ? (
        <div className="p-12 text-center">
          <div className="w-12 h-12 rounded-full bg-danger-soft text-danger-text flex items-center justify-center mx-auto mb-3">
            <AlertCircle size={22} />
          </div>
          <h3 className="text-base font-semibold text-text-primary">
            Không thể tải danh sách doanh nghiệp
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
      ) : isLoading ? (
        <div className="divide-y divide-border-default">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-16 px-4 flex items-center justify-between gap-4 animate-pulse"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-surface-subtle" />
                <div className="space-y-1.5">
                  <div className="h-4 w-48 bg-surface-subtle rounded" />
                  <div className="h-3 w-32 bg-surface-muted rounded" />
                </div>
              </div>
              <div className="h-6 w-24 bg-surface-subtle rounded-full" />
              <div className="h-8 w-24 bg-surface-muted rounded-lg" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="p-12 text-center">
          <div className="w-12 h-12 rounded-full bg-surface-muted text-text-muted flex items-center justify-center mx-auto mb-3">
            <Building2 size={22} />
          </div>
          <h3 className="text-base font-semibold text-text-primary">
            Không tìm thấy doanh nghiệp phù hợp
          </h3>
          <p className="text-sm text-text-muted mt-1">
            Thử đổi từ khóa tìm kiếm hoặc chọn tab trạng thái khác.
          </p>
        </div>
      ) : (
        <div
          className={`overflow-x-auto transition-opacity ${isFetching ? "opacity-75" : "opacity-100"}`}
        >
          <table className="w-full min-w-[880px] text-left border-collapse">
            <thead>
              <tr className="bg-surface-page border-b border-border-default text-xs font-semibold uppercase tracking-wider text-text-muted">
                <th className="py-3.5 px-4">Doanh nghiệp</th>
                <th className="py-3.5 px-4">MST &amp; GPKD</th>
                <th className="py-3.5 px-4">Trạng thái KYB</th>
                <th className="py-3.5 px-4">Tin / HR / Bài viết</th>
                <th className="py-3.5 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-default text-sm">
              {items.map((company) => {
                const meta = COMPANY_KYB_META[company.trangThaiXacThuc] ?? {
                  label: company.trangThaiXacThuc,
                  badgeClass:
                    "bg-surface-muted text-text-secondary border border-border-default",
                  dotClass: "bg-text-muted",
                };
                const hasLogo = isValidCompanyMediaUrl(company.logoUrl);

                return (
                  <tr
                    key={company.maCongTy}
                    className="hover:bg-surface-page/80 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg border border-border-default bg-surface-page flex items-center justify-center overflow-hidden shrink-0">
                          {hasLogo ? (
                            <Image
                              src={company.logoUrl as string}
                              alt={company.tenCongTy}
                              width={40}
                              height={40}
                              unoptimized
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Building2 size={18} className="text-text-muted" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-text-primary truncate max-w-xs">
                            {company.tenCongTy}
                          </p>
                          <p className="text-xs text-text-muted truncate max-w-xs">
                            {company.ownerEmail || company.slug} · Tạo{" "}
                            {formatCompanyDate(company.ngayTao)}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-xs">
                      <p className="font-mono font-semibold text-text-primary">
                        {company.maSoThue || "Chưa cập nhật MST"}
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 mt-1 ${
                          company.giayPhepKdUrl
                            ? "text-success-text"
                            : "text-text-muted"
                        }`}
                      >
                        <FileCheck2 size={12} />
                        {company.giayPhepKdUrl ? "Đã nộp GPKD" : "Thiếu GPKD"}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${meta.badgeClass}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`}
                        />
                        {meta.label}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-xs text-text-secondary tabular-nums whitespace-nowrap">
                      <span>{company.activeJobsCount} tin mở</span>
                      <span className="mx-1.5 text-border-strong">·</span>
                      <span>{company.hrCount} HR</span>
                      <span className="mx-1.5 text-border-strong">·</span>
                      <span>{company.postsCount} bài viết</span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onInspect(company)}
                          title="Xem hồ sơ KYB & Bài viết"
                          aria-label={`Chi tiết ${company.tenCongTy}`}
                          className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-border-default bg-surface-card hover:bg-surface-muted text-xs font-semibold text-text-primary"
                        >
                          <Eye size={14} />
                          Chi tiết
                        </button>

                        {company.trangThaiXacThuc !== "DA_XAC_THUC" &&
                          company.trangThaiXacThuc !== "BI_DINH_CHI" && (
                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={() => onApproveKyb(company)}
                              title="Duyệt KYB & Cấp tick xanh"
                              aria-label={`Duyệt KYB ${company.tenCongTy}`}
                              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-success text-white hover:opacity-90 text-xs font-semibold disabled:opacity-50"
                            >
                              <ShieldCheck size={14} />
                              Duyệt
                            </button>
                          )}

                        {company.trangThaiXacThuc !== "BI_DINH_CHI" && (
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => onOpenSuspend(company)}
                            title="Đình chỉ công ty"
                            aria-label={`Đình chỉ ${company.tenCongTy}`}
                            className="p-2 rounded-lg border border-danger-border bg-surface-card hover:bg-danger-soft text-danger-text disabled:opacity-50"
                          >
                            <ShieldAlert size={14} />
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

      <div className="px-4 py-3 border-t border-border-default bg-surface-page/60 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-text-muted">
        <span>
          Hiển thị{" "}
          <strong className="text-text-primary">{items.length}</strong> /{" "}
          <strong className="text-text-primary">
            {pagination?.total ?? 0}
          </strong>{" "}
          doanh nghiệp
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentPage <= 1 || isLoading}
            onClick={() => onPageChange(currentPage - 1)}
            className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-border-default bg-surface-card hover:bg-surface-muted text-text-primary font-medium disabled:opacity-40"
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
            className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-border-default bg-surface-card hover:bg-surface-muted text-text-primary font-medium disabled:opacity-40"
          >
            Sau
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
