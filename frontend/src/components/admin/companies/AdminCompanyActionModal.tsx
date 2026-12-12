"use client";

import React, { useState } from "react";
import { Loader2, ShieldAlert, X } from "lucide-react";

export type AdminCompanyModalState =
  | {
      type: "reject_kyb" | "revoke_kyb" | "suspend";
      companyId: string;
      companyName: string;
    }
  | {
      type: "hide_post";
      companyId: string;
      postId: string;
      postTitle: string;
    };

interface AdminCompanyActionModalProps {
  modal: AdminCompanyModalState;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

export default function AdminCompanyActionModal({
  modal,
  isSubmitting,
  onClose,
  onConfirm,
}: AdminCompanyActionModalProps) {
  const [reason, setReason] = useState("");
  const trimmed = reason.trim();

  const title =
    modal.type === "reject_kyb"
      ? "Từ chối hồ sơ KYB"
      : modal.type === "revoke_kyb"
        ? "Gỡ huy hiệu xác thực doanh nghiệp"
        : modal.type === "suspend"
          ? "Đình chỉ doanh nghiệp vi phạm"
          : "Ẩn bài viết doanh nghiệp";

  const targetLabel =
    modal.type === "hide_post" ? modal.postTitle : modal.companyName;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmed) return;
    onConfirm(trimmed);
  };

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="fixed inset-0"
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
        aria-hidden="true"
      />

      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-md bg-surface-card border border-border-default rounded-2xl shadow-xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-border-default flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-danger-soft text-danger-text flex items-center justify-center">
              <ShieldAlert size={16} />
            </span>
            <h3 className="text-base font-bold text-text-primary">{title}</h3>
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
            Đối tượng:{" "}
            <strong className="text-text-primary">{targetLabel}</strong>
          </p>

          {modal.type === "suspend" && (
            <div className="rounded-xl border border-danger-border bg-danger-soft p-3 text-xs text-danger-text">
              Hành động này sẽ ẩn công ty khỏi trang công khai, ẩn toàn bộ tin
              tuyển dụng đang chạy và gửi thông báo tới ứng viên đang ứng tuyển.
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="company-action-reason"
              className="block text-xs font-semibold text-text-primary"
            >
              Lý do thực hiện <span className="text-danger">*</span>
            </label>
            <textarea
              id="company-action-reason"
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Nhập lý do rõ ràng (sẽ lưu Audit Log và hiển thị cho doanh nghiệp)..."
              className="w-full p-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-primary"
            />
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
            type="submit"
            disabled={isSubmitting || !trimmed}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-danger hover:bg-danger-hover text-white text-sm font-semibold disabled:opacity-50"
          >
            {isSubmitting && <Loader2 size={15} className="animate-spin" />}
            Xác nhận
          </button>
        </div>
      </form>
    </div>
  );
}
