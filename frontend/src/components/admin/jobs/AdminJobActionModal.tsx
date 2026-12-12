"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  EyeOff,
  Loader2,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import type { AdminJobListItem } from "@viecngon/types";
import { useAdminJobDeleteCheck } from "@/hooks/admin/useAdminJobs";

export type AdminJobModalMode = "approve" | "reject" | "hide" | "delete";

interface AdminJobActionModalProps {
  mode: AdminJobModalMode;
  job: AdminJobListItem;
  isSubmitting: boolean;
  onClose: () => void;
  onSwitchToHide?: () => void;
  onConfirmApprove: () => void;
  onConfirmReject: (reason: string) => void;
  onConfirmHide: (reason: string) => void;
  onConfirmDelete: (reason: string) => void;
}

export default function AdminJobActionModal({
  mode,
  job,
  isSubmitting,
  onClose,
  onSwitchToHide,
  onConfirmApprove,
  onConfirmReject,
  onConfirmHide,
  onConfirmDelete,
}: AdminJobActionModalProps) {
  const [reason, setReason] = useState("");
  const trimmedReason = reason.trim();
  const isRejectMissingReason = mode === "reject" && !trimmedReason;

  const {
    data: deleteCheck,
    isLoading: isCheckingDelete,
    isError: isCheckError,
  } = useAdminJobDeleteCheck(job.maCongViec, mode === "delete");

  const isDeleteBlocked =
    mode === "delete" && Boolean(deleteCheck && !deleteCheck.canDelete);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isRejectMissingReason) return;

    if (mode === "approve") {
      onConfirmApprove();
    } else if (mode === "reject") {
      onConfirmReject(trimmedReason);
    } else if (mode === "hide") {
      onConfirmHide(trimmedReason);
    } else {
      if (isCheckingDelete || isDeleteBlocked) return;
      onConfirmDelete(trimmedReason);
    }
  };

  const title =
    mode === "approve"
      ? "Duyệt tin tuyển dụng"
      : mode === "reject"
        ? "Từ chối tin tuyển dụng"
        : mode === "hide"
          ? "Ẩn tin tuyển dụng"
          : "Xóa tin tuyển dụng";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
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
            {mode === "approve" && (
              <span className="w-8 h-8 rounded-lg bg-success-light text-success-text flex items-center justify-center">
                <CheckCircle2 size={16} />
              </span>
            )}
            {mode === "reject" && (
              <span className="w-8 h-8 rounded-lg bg-danger-light text-danger-text flex items-center justify-center">
                <XCircle size={16} />
              </span>
            )}
            {mode === "hide" && (
              <span className="w-8 h-8 rounded-lg bg-warning-light text-warning-text flex items-center justify-center">
                <EyeOff size={16} />
              </span>
            )}
            {mode === "delete" && (
              <span className="w-8 h-8 rounded-lg bg-danger-light text-danger-text flex items-center justify-center">
                <Trash2 size={16} />
              </span>
            )}
            <h3 className="text-base font-bold text-text-primary">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Đóng hộp thoại"
            className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-muted transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          <div className="bg-surface-page border border-border-default rounded-xl p-3.5 text-sm">
            <p className="font-semibold text-text-primary line-clamp-2">
              {job.tenCongViec}
            </p>
            <p className="text-xs text-text-muted mt-1">
              {job.company.tenCongTy} · {job.recruiter.email}
            </p>
          </div>

          {mode === "delete" && isCheckingDelete && (
            <div className="rounded-xl border border-border-default p-4 space-y-2.5 animate-pulse">
              <div className="h-4 w-48 rounded bg-surface-muted" />
              <div className="h-3.5 w-full rounded bg-surface-muted" />
              <div className="h-3.5 w-4/5 rounded bg-surface-muted" />
            </div>
          )}

          {mode === "delete" &&
            !isCheckingDelete &&
            isDeleteBlocked &&
            deleteCheck && (
              <div className="rounded-xl border border-warning-border bg-warning-soft p-4 space-y-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle
                    size={18}
                    className="text-warning-text shrink-0 mt-0.5"
                  />
                  <div className="text-xs sm:text-sm text-warning-text">
                    <p className="font-bold">
                      Không thể xóa vì tin tuyển dụng đang có ràng buộc hoạt động
                    </p>
                    <p className="text-text-secondary mt-0.5 text-xs">
                      Hãy xử lý xong các mục sau hoặc{" "}
                      <strong>Ẩn tin tuyển dụng</strong> để ngừng nhận hồ sơ
                      mới mà vẫn bảo toàn dữ liệu:
                    </p>
                  </div>
                </div>

                <ul className="space-y-2">
                  {deleteCheck.blockers.map((blocker) => (
                    <li
                      key={blocker.code}
                      className="rounded-lg bg-surface-card border border-warning-border/70 p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-text-primary">
                          {blocker.label}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-warning-light text-warning-text font-bold tabular-nums shrink-0">
                          {blocker.count}
                        </span>
                      </div>
                      <p className="text-text-secondary mt-1">
                        {blocker.detail}
                      </p>
                    </li>
                  ))}
                </ul>

                {!deleteCheck.suggestHide && (
                  <p className="text-xs text-text-muted italic">
                    Tin tuyển dụng này hiện đã được ẩn khỏi trang tìm việc.
                  </p>
                )}
              </div>
            )}

          {mode === "delete" &&
            !isCheckingDelete &&
            deleteCheck?.canDelete && (
              <div className="rounded-xl border border-success-border bg-success-soft px-3.5 py-2.5 flex items-center gap-2 text-xs font-medium text-success-text">
                <CheckCircle2 size={15} className="shrink-0" />
                <span>Không có ràng buộc đang hoạt động — Có thể xóa an toàn.</span>
              </div>
            )}

          {mode === "delete" && !isCheckingDelete && isCheckError && (
            <p className="text-xs text-warning-text">
              Không thể kiểm tra trước ràng buộc. Hệ thống vẫn sẽ xác thực an
              toàn khi bạn bấm Xác nhận xóa.
            </p>
          )}

          {mode === "approve" ? (
            <p className="text-sm text-text-secondary">
              Tin tuyển dụng này sẽ được chuyển sang trạng thái{" "}
              <strong className="text-success-text">Đang tuyển</strong> và hiển
              thị công khai với toàn bộ ứng viên trên ViecNgon.
            </p>
          ) : (
            (mode !== "delete" || !isDeleteBlocked) && (
              <div className="space-y-2">
                <p className="text-sm text-text-secondary">
                  {mode === "reject"
                    ? "Vui lòng nhập lý do từ chối rõ ràng để Nhà tuyển dụng biết cách chỉnh sửa và gửi duyệt lại."
                    : mode === "hide"
                      ? "Tin tuyển dụng sẽ bị ẩn khỏi trang tìm việc công khai nhưng vẫn giữ nguyên lịch sử ứng tuyển."
                      : "Tin tuyển dụng sẽ bị gỡ khỏi danh sách quản lý và gửi thông báo tới Nhà tuyển dụng."}
                </p>
                <label
                  htmlFor="admin-job-reason"
                  className="block text-xs font-semibold text-text-primary"
                >
                  {mode === "reject"
                    ? "Lý do từ chối (bắt buộc)"
                    : mode === "hide"
                      ? "Lý do ẩn tin (khuyến nghị)"
                      : "Lý do xóa tin (khuyến nghị)"}
                </label>
                <textarea
                  id="admin-job-reason"
                  rows={3}
                  maxLength={500}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={
                    mode === "reject"
                      ? "VD: Tin đăng thiếu mô tả công việc, mức lương không minh bạch..."
                      : "VD: Vi phạm quy chuẩn đăng tin tuyển dụng của ViecNgon..."
                  }
                  className="w-full rounded-lg border border-border-default bg-surface-card p-3 text-sm text-text-primary placeholder:text-text-placeholder focus:outline-none focus:border-primary resize-none"
                />
                <p className="text-[11px] text-text-muted text-right">
                  {reason.length}/500 ký tự
                </p>
              </div>
            )
          )}
        </div>

        <div className="px-6 py-4 border-t border-border-default bg-surface-page flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="h-10 px-4 rounded-lg border border-border-default bg-surface-card hover:bg-surface-muted text-sm font-semibold text-text-secondary transition-colors"
          >
            {isDeleteBlocked ? "Đóng" : "Hủy"}
          </button>

          {isDeleteBlocked && deleteCheck?.suggestHide && onSwitchToHide && (
            <button
              type="button"
              onClick={onSwitchToHide}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-warning hover:bg-warning-hover text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <EyeOff size={15} />
              <span>Chuyển sang Ẩn tin</span>
            </button>
          )}

          <button
            type="submit"
            disabled={
              isSubmitting ||
              isRejectMissingReason ||
              isCheckingDelete ||
              isDeleteBlocked
            }
            className={`inline-flex items-center gap-2 h-10 px-4 rounded-lg text-white text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${
              mode === "approve"
                ? "bg-success hover:bg-success-hover"
                : mode === "hide"
                  ? "bg-warning hover:bg-warning-hover"
                  : "bg-danger hover:bg-danger-hover"
            }`}
          >
            {isSubmitting && <Loader2 size={15} className="animate-spin" />}
            {mode === "approve"
              ? "Xác nhận duyệt"
              : mode === "reject"
                ? "Xác nhận từ chối"
                : mode === "hide"
                  ? "Xác nhận ẩn tin"
                  : "Xác nhận xóa"}
          </button>
        </div>
      </form>
    </div>
  );
}
