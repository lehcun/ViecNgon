"use client";

import React, { useState } from "react";
import { Loader2, Trash2, X } from "lucide-react";

interface AdminAuditCleanupModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (retentionDays: number) => void;
}

export default function AdminAuditCleanupModal({
  isOpen,
  isSubmitting,
  onClose,
  onConfirm,
}: AdminAuditCleanupModalProps) {
  const [retentionDays, setRetentionDays] = useState(180);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Dọn dẹp nhật ký hệ thống cũ"
    >
      <div
        className="fixed inset-0"
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md bg-surface-card border border-border-default rounded-2xl shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border-default flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-warning-soft text-warning-text flex items-center justify-center">
              <Trash2 size={16} />
            </span>
            <h3 className="text-base font-bold text-text-primary">
              Dọn dẹp nhật ký hệ thống cũ
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Đóng hộp thoại"
            className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-muted"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-text-secondary">
            Xóa các bản ghi Audit Log cũ hơn ngưỡng lưu trữ để giữ hiệu năng cơ
            sở dữ liệu SQL Server. Hệ thống tự động dọn định kỳ mỗi ngày với
            ngưỡng 180 ngày.
          </p>

          <div className="space-y-1.5">
            <label
              htmlFor="audit-retention-days"
              className="block text-xs font-semibold text-text-primary"
            >
              Giữ lại dữ liệu trong vòng
            </label>
            <select
              id="audit-retention-days"
              value={retentionDays}
              onChange={(e) => setRetentionDays(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-primary"
            >
              <option value={90}>90 ngày gần nhất</option>
              <option value={180}>180 ngày gần nhất (Khuyến nghị)</option>
              <option value={365}>365 ngày (1 năm)</option>
            </select>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-border-default bg-surface-page flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="h-10 px-4 rounded-lg border border-border-default bg-surface-card hover:bg-surface-muted text-sm font-semibold text-text-secondary"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onConfirm(retentionDays)}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-warning text-white hover:opacity-90 text-sm font-semibold disabled:opacity-50"
          >
            {isSubmitting && <Loader2 size={15} className="animate-spin" />}
            Xác nhận dọn dẹp
          </button>
        </div>
      </div>
    </div>
  );
}
