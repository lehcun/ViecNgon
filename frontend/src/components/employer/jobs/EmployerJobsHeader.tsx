"use client";

import React from "react";
import Link from "next/link";
import { Info, Plus, UserCheck, Users, X } from "lucide-react";
import type { EmployerScope } from "@viecngon/types";
import { MetricCardSkeleton, TableRowSkeleton } from "@/components/ui/StateViews";

export function EmployerJobsSkeleton() {
  return (
    <div className="flex flex-col w-full gap-6 pb-12 p-6 md:p-8 max-w-7xl mx-auto">
      <div className="h-14 w-72 bg-surface-subtle rounded-xl animate-pulse" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCardSkeleton />
        <MetricCardSkeleton />
        <MetricCardSkeleton />
        <MetricCardSkeleton />
      </div>
      <div className="bg-surface-card rounded-xl border border-border-default p-6 space-y-3">
        <TableRowSkeleton />
        <TableRowSkeleton />
        <TableRowSkeleton />
        <TableRowSkeleton />
      </div>
    </div>
  );
}

interface EmployerJobsHeaderProps {
  isOwner: boolean;
  currentScope: EmployerScope;
  ownerHrId: string;
  resolvedOwnerHrName: string;
  onSelectMine: () => void;
  onSelectCompany: () => void;
  onClearOwnerHr: () => void;
}

export function EmployerJobsHeader({
  isOwner,
  currentScope,
  ownerHrId,
  resolvedOwnerHrName,
  onSelectMine,
  onSelectCompany,
  onClearOwnerHr,
}: EmployerJobsHeaderProps) {
  return (
    <>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            Quản lý bài đăng tuyển dụng
          </h1>
          <p className="text-sm text-text-muted mt-1">
            Theo dõi tình trạng kiểm duyệt, hạn nộp hồ sơ và hiệu suất tuyển dụng của các vị trí.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isOwner && (
            <div
              className="inline-flex items-center p-1 rounded-lg bg-surface-subtle border border-border-default"
              role="group"
              aria-label="Phạm vi tin tuyển dụng"
            >
              <button
                type="button"
                onClick={onSelectMine}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  currentScope === "mine"
                    ? "bg-surface-card text-text-primary shadow-xs"
                    : "text-text-muted hover:text-text-primary"
                }`}
              >
                <UserCheck size={14} />
                <span>Tin của tôi</span>
              </button>
              <button
                type="button"
                onClick={onSelectCompany}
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

          <Link
            href="/post-job"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors w-fit"
          >
            <Plus size={18} />
            <span>Tạo tin tuyển dụng</span>
          </Link>
        </div>
      </div>

      {isOwner && currentScope === "company" && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-info-soft border border-info-border text-xs text-info-text">
          <div className="flex items-start gap-2.5 flex-1 min-w-0">
            <Info size={16} className="shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Bạn đang xem toàn bộ tin tuyển dụng trong công ty. Với các tin do HR khác phụ trách, hệ thống áp dụng{" "}
              <strong>chế độ Chỉ đọc</strong> để tránh xung đột. Hãy nhấn nút{" "}
              <strong>Bàn giao</strong> nếu bạn muốn chuyển quyền phụ trách trước khi chỉnh sửa hoặc xử lý hồ sơ.
            </p>
          </div>
          {ownerHrId && (
            <button
              type="button"
              onClick={onClearOwnerHr}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-card border border-primary/30 text-primary font-semibold hover:bg-primary-light transition-colors cursor-pointer shrink-0"
            >
              <span>Đang lọc tin của HR: {resolvedOwnerHrName}</span>
              <X size={13} />
              <span className="sr-only">Bỏ lọc HR</span>
            </button>
          )}
        </div>
      )}
    </>
  );
}
