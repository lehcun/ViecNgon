"use client";

import React from "react";
import Link from "next/link";
import { ChevronLeft, Info, UserCheck, Users } from "lucide-react";
import type { EmployerCompanyRole, EmployerScope } from "@viecngon/types";
import { EmployerRoleBadge } from "@/components/employer/dashboard/EmployerRoleBadge";

export function ApplicationsListSkeleton() {
  return (
    <div className="max-w-7xl mx-auto p-6 md:p-8 space-y-5 pb-10">
      <div className="space-y-2 animate-pulse">
        <div className="h-4 w-36 bg-surface-subtle rounded" />
        <div className="h-8 w-72 bg-surface-subtle rounded-lg" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 animate-pulse">
        <div className="h-20 bg-surface-card border border-border-default rounded-xl" />
        <div className="h-20 bg-surface-card border border-border-default rounded-xl" />
        <div className="h-20 bg-surface-card border border-border-default rounded-xl" />
      </div>
      <div className="bg-surface-card border border-border-default rounded-xl p-4 space-y-3 animate-pulse">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-20 bg-surface-muted rounded-xl" />
        ))}
      </div>
    </div>
  );
}

interface ApplicationsPageHeaderProps {
  totalCount: number;
  isLoading: boolean;
  isError: boolean;
  companyRole: EmployerCompanyRole;
  companyName?: string | null;
  isOwner: boolean;
  currentScope: EmployerScope;
  includeInactiveJobs: boolean;
  onScopeChange: (scope: EmployerScope) => void;
}

export function ApplicationsPageHeader({
  totalCount,
  isLoading,
  isError,
  companyRole,
  companyName,
  isOwner,
  currentScope,
  includeInactiveJobs,
  onScopeChange,
}: ApplicationsPageHeaderProps) {
  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/employer-dashboard"
            className="inline-flex items-center gap-1 text-sm text-text-muted hover:text-primary mb-2 transition-colors"
          >
            <ChevronLeft size={16} /> Quay lại Tổng quan
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-text-primary">
              Quản lý ứng viên nộp đơn
            </h1>
            {!isLoading && !isError && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-light text-primary border border-primary/20 tabular-nums">
                {totalCount} hồ sơ
              </span>
            )}
            <EmployerRoleBadge
              role={companyRole}
              companyName={companyName}
              variant="light"
            />
          </div>
          <p className="text-sm text-text-muted mt-1">
            {includeInactiveJobs
              ? "Đang hiển thị cả ứng viên thuộc tin đã đóng hoặc hết hạn."
              : "Mặc định chỉ hiển thị ứng viên thuộc các tin đang tuyển để dễ rà soát."}
          </p>
        </div>

        {isOwner && (
          <div
            className="inline-flex items-center p-1 rounded-lg bg-surface-subtle border border-border-default self-start sm:self-auto"
            role="group"
            aria-label="Phạm vi hồ sơ ứng viên"
          >
            <button
              type="button"
              onClick={() => onScopeChange("mine")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                currentScope === "mine"
                  ? "bg-surface-card text-text-primary shadow-xs"
                  : "text-text-muted hover:text-text-primary"
              }`}
            >
              <UserCheck size={14} />
              <span>Ứng viên của tôi</span>
            </button>
            <button
              type="button"
              onClick={() => onScopeChange("company")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                currentScope === "company"
                  ? "bg-surface-card text-primary shadow-xs"
                  : "text-text-muted hover:text-text-primary"
              }`}
            >
              <Users size={14} />
              <span>Toàn công ty</span>
            </button>
          </div>
        )}
      </div>

      {isOwner && currentScope === "company" && (
        <div className="flex items-start gap-3 px-4 py-3 rounded-xl bg-info-soft border border-info-border text-xs text-info-text">
          <Info size={16} className="shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Bạn đang xem hồ sơ ứng tuyển toàn công ty. Các hồ sơ thuộc tin do HR khác phụ trách đang ở{" "}
            <strong>chế độ Chỉ đọc</strong> — nhấn <strong>Bàn giao tin</strong> nếu cần chuyển quyền phụ trách trước khi xử lý.
          </p>
        </div>
      )}
    </>
  );
}
