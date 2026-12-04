"use client";

import React from "react";
import type { AdminAuditLogItem } from "@viecngon/types";
import { ChevronLeft, ChevronRight, Eye, ScrollText } from "lucide-react";
import { StatusBadge, type BadgeTone } from "@/components/ui/StatusBadge";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";

interface AdminAuditLogsTableProps {
  items: AdminAuditLogItem[];
  total: number;
  page: number;
  totalPages: number;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry: () => void;
  onPageChange: (nextPage: number) => void;
  onSelectItem: (item: AdminAuditLogItem) => void;
}

const SEVERITY_TONES: Record<string, BadgeTone> = {
  INFO: "info",
  WARN: "warning",
  CRITICAL: "danger",
};

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "ADMIN",
  NHATUYENDUNG: "NTD",
  UNGVIEN: "Ứng viên",
  SYSTEM: "Hệ thống",
};

function formatAuditDateTime(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function AdminAuditLogsTable({
  items,
  total,
  page,
  totalPages,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  onPageChange,
  onSelectItem,
}: AdminAuditLogsTableProps) {
  if (isLoading) {
    return (
      <div className="bg-surface-card border border-border-default rounded-xl overflow-hidden shadow-xs">
        <div className="divide-y divide-border-subtle">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="px-5 py-4 animate-pulse grid grid-cols-12 gap-4 items-center"
            >
              <div className="col-span-2 h-4 bg-surface-subtle rounded" />
              <div className="col-span-1 h-5 bg-surface-subtle rounded-full" />
              <div className="col-span-2 h-4 bg-surface-subtle rounded" />
              <div className="col-span-2 h-4 bg-surface-subtle rounded" />
              <div className="col-span-3 h-4 bg-surface-subtle rounded" />
              <div className="col-span-2 h-4 bg-surface-subtle rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        title="Không thể tải nhật ký hoạt động"
        message={errorMessage}
        onRetry={onRetry}
      />
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<ScrollText size={24} />}
        title="Không có bản ghi nhật ký phù hợp"
        description="Thử thay đổi từ khóa tìm kiếm, khoảng thời gian hoặc đặt lại bộ lọc để xem toàn bộ hoạt động hệ thống."
      />
    );
  }

  return (
    <div className="bg-surface-card border border-border-default rounded-xl overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[920px]">
          <thead>
            <tr className="bg-surface-muted border-b border-border-default text-xs font-semibold text-text-muted uppercase tracking-wider">
              <th className="py-3.5 px-4">Thời gian</th>
              <th className="py-3.5 px-3">Mức độ</th>
              <th className="py-3.5 px-3">Người thực hiện</th>
              <th className="py-3.5 px-3">Module / Hành động</th>
              <th className="py-3.5 px-3">Mô tả</th>
              <th className="py-3.5 px-3">IP</th>
              <th className="py-3.5 px-4 text-right">Kết quả</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle text-sm">
            {items.map((item) => (
              <tr
                key={item.id}
                onClick={() => onSelectItem(item)}
                className="hover:bg-surface-subtle/70 transition-colors cursor-pointer group"
              >
                <td className="py-3.5 px-4 text-xs text-text-secondary whitespace-nowrap tabular-nums">
                  {formatAuditDateTime(item.createdAt)}
                </td>
                <td className="py-3.5 px-3 whitespace-nowrap">
                  <StatusBadge
                    type="custom"
                    tone={SEVERITY_TONES[item.severity] ?? "neutral"}
                    label={item.severity}
                  />
                </td>
                <td className="py-3.5 px-3">
                  <div className="flex flex-col min-w-0">
                    <span className="font-semibold text-text-primary truncate max-w-[190px]">
                      {item.actorEmail || "Hệ thống / Ẩn danh"}
                    </span>
                    <span className="text-xs text-text-muted">
                      {ROLE_LABELS[item.actorRole] ?? item.actorRole}
                    </span>
                  </div>
                </td>
                <td className="py-3.5 px-3">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-primary">
                      {item.module}
                    </span>
                    <span className="text-xs font-mono text-text-secondary truncate max-w-[190px]">
                      {item.action}
                    </span>
                  </div>
                </td>
                <td className="py-3.5 px-3">
                  <p className="text-xs sm:text-sm text-text-primary line-clamp-2 max-w-sm">
                    {item.summary}
                  </p>
                </td>
                <td className="py-3.5 px-3 text-xs font-mono text-text-muted whitespace-nowrap">
                  {item.ipAddress || "—"}
                </td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-2">
                    <StatusBadge
                      type="custom"
                      tone={item.status === "SUCCESS" ? "success" : "danger"}
                      label={item.status === "SUCCESS" ? "Thành công" : "Thất bại"}
                    />
                    <Eye
                      size={15}
                      className="text-text-subtle group-hover:text-primary transition-colors"
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="px-4 py-3 border-t border-border-default bg-surface-muted flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-text-muted">
        <span className="tabular-nums">
          Tổng <strong className="text-text-primary">{total.toLocaleString("vi-VN")}</strong>{" "}
          bản ghi • Trang <strong className="text-text-primary">{page}</strong> /{" "}
          {totalPages}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-border-default bg-surface-card text-text-primary font-medium hover:bg-surface-subtle disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft size={14} />
            Trước
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-border-default bg-surface-card text-text-primary font-medium hover:bg-surface-subtle disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            Sau
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
