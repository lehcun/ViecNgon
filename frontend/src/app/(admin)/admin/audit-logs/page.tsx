"use client";

import React, { useEffect, useState } from "react";
import type {
  AdminAuditLogItem,
  AuditLogExportFormat,
} from "@viecngon/types";
import { AlertTriangle, ScrollText, Trash2 } from "lucide-react";
import AdminAuditLogsKpiBar from "@/components/admin/audit-logs/AdminAuditLogsKpiBar";
import AdminAuditLogsFilterBar, {
  type AuditLogFiltersState,
} from "@/components/admin/audit-logs/AdminAuditLogsFilterBar";
import AdminAuditLogsTable from "@/components/admin/audit-logs/AdminAuditLogsTable";
import AdminAuditLogDetailDrawer from "@/components/admin/audit-logs/AdminAuditLogDetailDrawer";
import AdminAuditCleanupModal from "@/components/admin/audit-logs/AdminAuditCleanupModal";
import {
  type ExportAuditLogsResult,
  useAdminAuditLogs,
  useCleanupAdminAuditLogs,
  useExportAdminAuditLogs,
} from "@/hooks/admin/useAdminAuditLogs";

const INITIAL_FILTERS: AuditLogFiltersState = {
  q: "",
  actorRole: "ALL",
  module: "ALL",
  severity: "ALL",
  status: "ALL",
  fromDate: "",
  toDate: "",
};

export default function AdminAuditLogsPage() {
  const [filters, setFilters] = useState<AuditLogFiltersState>(INITIAL_FILTERS);
  const [debouncedQ, setDebouncedQ] = useState("");
  const [page, setPage] = useState(1);
  const [selectedLog, setSelectedLog] = useState<AdminAuditLogItem | null>(
    null,
  );
  const [exportingFormat, setExportingFormat] =
    useState<AuditLogExportFormat | null>(null);
  const [cleanupOpen, setCleanupOpen] = useState(false);
  const [truncationNotice, setTruncationNotice] =
    useState<ExportAuditLogsResult | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQ(filters.q.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [filters.q]);

  const queryParams = {
    page,
    limit: 20,
    q: debouncedQ || undefined,
    actorRole: filters.actorRole,
    module: filters.module,
    severity: filters.severity,
    status: filters.status,
    fromDate: filters.fromDate || undefined,
    toDate: filters.toDate || undefined,
  };

  const { data, isLoading, isError, error, refetch } =
    useAdminAuditLogs(queryParams);
  const exportMutation = useExportAdminAuditLogs();
  const cleanupMutation = useCleanupAdminAuditLogs();

  const handleChangeFilter = <K extends keyof AuditLogFiltersState>(
    key: K,
    value: AuditLogFiltersState[K],
  ) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setDebouncedQ("");
    setPage(1);
  };

  const handleExport = (format: AuditLogExportFormat) => {
    setExportingFormat(format);
    setTruncationNotice(null);
    exportMutation.mutate(
      { params: queryParams, format },
      {
        onSuccess: (res) => {
          if (res.truncated) {
            setTruncationNotice(res);
          }
        },
        onSettled: () => setExportingFormat(null),
      },
    );
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-primary-light text-primary border border-primary-subtle flex items-center justify-center shrink-0">
            <ScrollText size={22} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-text-primary tracking-tight">
              Nhật ký hoạt động hệ thống
            </h1>
            <p className="text-xs sm:text-sm text-text-muted mt-0.5">
              Theo dõi toàn bộ thao tác nghiệp vụ &amp; bảo mật (append-only),
              hỗ trợ lọc đa chiều và xuất báo cáo Excel/CSV.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCleanupOpen(true)}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-border-default bg-surface-card hover:bg-surface-muted text-xs font-semibold text-text-primary shrink-0"
        >
          <Trash2 size={14} className="text-warning" />
          Dọn nhật ký cũ
        </button>
      </div>

      {truncationNotice && (
        <div
          role="status"
          className="rounded-xl border border-warning-border bg-warning-soft px-4 py-3 text-xs text-warning-text flex items-start gap-2.5"
        >
          <AlertTriangle size={16} className="shrink-0 mt-0.5 text-warning" />
          <span>
            Kết quả lọc hiện có{" "}
            <strong>
              {truncationNotice.totalMatching.toLocaleString("vi-VN")}
            </strong>{" "}
            bản ghi, vượt giới hạn xuất{" "}
            <strong>
              {truncationNotice.maxRows.toLocaleString("vi-VN")}
            </strong>{" "}
            dòng/file. File{" "}
            <span className="font-mono font-semibold">
              {truncationNotice.filename}
            </span>{" "}
            chỉ chứa {truncationNotice.maxRows.toLocaleString("vi-VN")} dòng mới
            nhất — vui lòng thu hẹp bộ lọc ngày nếu cần xuất toàn bộ.
          </span>
        </div>
      )}

      <AdminAuditLogsKpiBar summary={data?.summary} isLoading={isLoading} />

      <AdminAuditLogsFilterBar
        filters={filters}
        onChangeFilter={handleChangeFilter}
        onResetFilters={handleResetFilters}
        onExport={handleExport}
        exportingFormat={exportingFormat}
      />

      <AdminAuditLogsTable
        items={data?.items ?? []}
        total={data?.total ?? 0}
        page={data?.page ?? page}
        totalPages={data?.totalPages ?? 1}
        isLoading={isLoading}
        isError={isError}
        errorMessage={error?.message}
        onRetry={() => void refetch()}
        onPageChange={setPage}
        onSelectItem={setSelectedLog}
      />

      <AdminAuditLogDetailDrawer
        item={selectedLog}
        onClose={() => setSelectedLog(null)}
      />

      {cleanupOpen && (
        <AdminAuditCleanupModal
          isOpen={cleanupOpen}
          isSubmitting={cleanupMutation.isPending}
          onClose={() => setCleanupOpen(false)}
          onConfirm={(retentionDays) =>
            cleanupMutation.mutate(
              { retentionDays },
              { onSuccess: () => setCleanupOpen(false) },
            )
          }
        />
      )}
    </div>
  );
}
