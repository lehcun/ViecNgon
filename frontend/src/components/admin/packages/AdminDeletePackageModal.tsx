"use client";

import React from "react";
import { AlertTriangle, EyeOff, Loader2, ShieldAlert, Trash2, X } from "lucide-react";
import type { AdminPackageItem } from "@viecngon/types";

interface AdminDeletePackageModalProps {
  pkg: AdminPackageItem | null;
  activePackagesCount: number;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirmDelete: () => void;
  onSwitchToHide: () => void;
}

export default function AdminDeletePackageModal({
  pkg,
  activePackagesCount,
  isSubmitting,
  onClose,
  onConfirmDelete,
  onSwitchToHide,
}: AdminDeletePackageModalProps) {
  if (!pkg) return null;

  const isActive = pkg.trangThai === "HOATDONG";
  const hasPurchases = pkg.purchasesCount > 0;
  const isLastActive = isActive && activePackagesCount <= 1;

  const blockers: string[] = [];
  if (hasPurchases) {
    blockers.push(
      `Gói đã phát sinh ${pkg.purchasesCount} lượt mua trong lịch sử giao dịch. Không thể xóa để giữ toàn vẹn hóa đơn — hãy dùng chức năng "Ẩn gói" nếu muốn ngừng bán.`,
    );
  }
  if (isLastActive) {
    blockers.push(
      "Đây là gói dịch vụ đang mở bán cuối cùng trên hệ thống. Vui lòng tạo hoặc mở bán ít nhất 1 gói khác trước khi xóa.",
    );
  }

  const isBlocked = blockers.length > 0;
  const canSwitchToHide = isBlocked && isActive && activePackagesCount > 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Xóa gói dịch vụ"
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
            <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-danger-light text-danger-text">
              <Trash2 size={16} />
            </span>
            <h3 className="text-base font-bold text-text-primary">
              Xóa gói dịch vụ
            </h3>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-muted transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4 text-sm text-text-secondary leading-relaxed">
          <div className="p-3.5 rounded-xl bg-surface-page border border-border-default flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold text-text-primary truncate">
                {pkg.tieuDe}
              </p>
              <p className="text-xs text-text-muted mt-0.5">
                Lượt mua ghi nhận: <strong>{pkg.purchasesCount}</strong>
              </p>
            </div>
            <span
              className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold ${
                isActive
                  ? "bg-success-soft text-success-text border border-success-border"
                  : "bg-surface-muted text-text-muted border border-border-default"
              }`}
            >
              {isActive ? "Mở bán" : "Đã ẩn"}
            </span>
          </div>

          {isBlocked ? (
            <div className="p-3.5 rounded-xl bg-danger-soft border border-danger-border text-danger-text space-y-2">
              <div className="flex items-center gap-2 font-semibold text-xs uppercase tracking-wide">
                <ShieldAlert size={15} />
                Không thể xóa gói dịch vụ này
              </div>
              <ul className="list-disc pl-4 space-y-1.5 text-xs leading-relaxed">
                {blockers.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-warning-soft border border-warning-border text-warning-text text-xs leading-relaxed">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              <p>
                Gói <strong>{pkg.tieuDe}</strong> chưa phát sinh giao dịch nào và
                sẽ bị xóa vĩnh viễn khỏi hệ thống. Hành động này không thể hoàn
                tác.
              </p>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-border-default bg-surface-page flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="h-10 px-4 rounded-lg border border-border-default bg-surface-card hover:bg-surface-muted text-sm font-semibold text-text-secondary transition-colors"
          >
            Đóng
          </button>

          {canSwitchToHide && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onSwitchToHide}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-warning hover:bg-warning-hover text-white text-sm font-semibold transition-colors"
            >
              <EyeOff size={15} />
              Chuyển sang Ẩn gói
            </button>
          )}

          <button
            type="button"
            disabled={isBlocked || isSubmitting}
            onClick={onConfirmDelete}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-danger hover:bg-danger-hover text-white text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isSubmitting && <Loader2 size={15} className="animate-spin" />}
            Xác nhận xóa
          </button>
        </div>
      </div>
    </div>
  );
}
