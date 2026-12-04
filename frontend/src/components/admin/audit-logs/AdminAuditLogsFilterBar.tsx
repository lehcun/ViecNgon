"use client";

import React from "react";
import type { AuditLogExportFormat } from "@viecngon/types";
import { Download, FileSpreadsheet, RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";

export interface AuditLogFiltersState {
  q: string;
  actorRole: string;
  module: string;
  severity: string;
  status: string;
  fromDate: string;
  toDate: string;
}

interface AdminAuditLogsFilterBarProps {
  filters: AuditLogFiltersState;
  onChangeFilter: <K extends keyof AuditLogFiltersState>(
    key: K,
    value: AuditLogFiltersState[K],
  ) => void;
  onResetFilters: () => void;
  onExport: (format: AuditLogExportFormat) => void;
  exportingFormat: AuditLogExportFormat | null;
}

const SELECT_CLASS =
  "h-10 px-3 text-sm font-medium text-text-primary bg-surface-page border border-border-default rounded-lg outline-none focus:bg-surface-card focus:border-primary focus:ring-2 focus:ring-primary/15 transition-colors cursor-pointer";

export default function AdminAuditLogsFilterBar({
  filters,
  onChangeFilter,
  onResetFilters,
  onExport,
  exportingFormat,
}: AdminAuditLogsFilterBarProps) {
  const isExporting = exportingFormat !== null;

  return (
    <div className="bg-surface-card border border-border-default rounded-xl p-4 sm:p-5 shadow-xs space-y-3.5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 min-w-0">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
          />
          <input
            type="text"
            value={filters.q}
            onChange={(e) => onChangeFilter("q", e.target.value)}
            placeholder="Tìm theo email, hành động, mô tả, IP hoặc mã đối tượng..."
            aria-label="Tìm kiếm nhật ký hoạt động"
            className="w-full h-10 pl-10 pr-4 text-sm text-text-primary bg-surface-page border border-border-default rounded-lg outline-none focus:bg-surface-card focus:border-primary focus:ring-2 focus:ring-primary/15 transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="ghost"
            size="md"
            onClick={onResetFilters}
            title="Đặt lại toàn bộ bộ lọc"
          >
            <RotateCcw size={15} />
            Đặt lại
          </Button>

          <Button
            variant="secondary"
            size="md"
            disabled={isExporting}
            isLoading={exportingFormat === "csv"}
            loadingText="Đang xuất CSV..."
            onClick={() => onExport("csv")}
          >
            <Download size={15} />
            Xuất CSV
          </Button>

          <Button
            variant="primary"
            size="md"
            disabled={isExporting}
            isLoading={exportingFormat === "xlsx"}
            loadingText="Đang xuất Excel..."
            onClick={() => onExport("xlsx")}
          >
            <FileSpreadsheet size={15} />
            Xuất Excel (.xlsx)
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
        <select
          value={filters.actorRole}
          onChange={(e) => onChangeFilter("actorRole", e.target.value)}
          aria-label="Lọc theo vai trò"
          className={SELECT_CLASS}
        >
          <option value="ALL">Tất cả vai trò</option>
          <option value="ADMIN">ADMIN</option>
          <option value="NHATUYENDUNG">Nhà tuyển dụng</option>
          <option value="UNGVIEN">Ứng viên</option>
          <option value="SYSTEM">Hệ thống</option>
        </select>

        <select
          value={filters.module}
          onChange={(e) => onChangeFilter("module", e.target.value)}
          aria-label="Lọc theo module"
          className={SELECT_CLASS}
        >
          <option value="ALL">Tất cả module</option>
          <option value="AUTH">Bảo mật / Auth</option>
          <option value="USER">Người dùng</option>
          <option value="JOB">Tin tuyển dụng</option>
          <option value="APPLICATION">Đơn ứng tuyển</option>
          <option value="PACKAGE">Gói & Giao dịch</option>
          <option value="REVIEW">Đánh giá</option>
          <option value="SYSTEM">Hệ thống</option>
        </select>

        <select
          value={filters.severity}
          onChange={(e) => onChangeFilter("severity", e.target.value)}
          aria-label="Lọc theo mức độ"
          className={SELECT_CLASS}
        >
          <option value="ALL">Tất cả mức độ</option>
          <option value="INFO">INFO (Thông tin)</option>
          <option value="WARN">WARN (Cảnh báo)</option>
          <option value="CRITICAL">CRITICAL (Nghiêm trọng)</option>
        </select>

        <select
          value={filters.status}
          onChange={(e) => onChangeFilter("status", e.target.value)}
          aria-label="Lọc theo trạng thái"
          className={SELECT_CLASS}
        >
          <option value="ALL">Tất cả kết quả</option>
          <option value="SUCCESS">Thành công</option>
          <option value="FAILED">Thất bại</option>
        </select>

        <input
          type="date"
          value={filters.fromDate}
          onChange={(e) => onChangeFilter("fromDate", e.target.value)}
          aria-label="Từ ngày"
          title="Từ ngày"
          className={SELECT_CLASS}
        />

        <input
          type="date"
          value={filters.toDate}
          onChange={(e) => onChangeFilter("toDate", e.target.value)}
          aria-label="Đến ngày"
          title="Đến ngày"
          className={SELECT_CLASS}
        />
      </div>
    </div>
  );
}
