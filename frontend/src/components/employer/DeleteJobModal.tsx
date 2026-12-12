"use client";

import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, Trash2, Loader2 } from "lucide-react";
import { useEmployerJobDeleteCheck } from "@/hooks/recruiter/useEmployerJobs";

interface DeleteJobModalProps {
  isOpen: boolean;
  jobId: string;
  jobTitle: string;
  isLoading: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function DeleteJobModal(props: DeleteJobModalProps) {
  if (!props.isOpen) return null;
  return <DeleteJobModalContent key={props.jobId} {...props} />;
}

function DeleteJobModalContent({
  isOpen,
  jobId,
  jobTitle,
  isLoading,
  onClose,
  onConfirm,
}: DeleteJobModalProps) {
  const [isChecked, setIsChecked] = useState(false);
  const {
    data: deleteCheck,
    isLoading: isCheckingDelete,
  } = useEmployerJobDeleteCheck(jobId, isOpen);

  const isDeleteBlocked = Boolean(deleteCheck && !deleteCheck.canDelete);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-surface-card rounded-2xl w-full max-w-md shadow-2xl overflow-hidden border border-border-default animate-in zoom-in-95 duration-150">
        <div className="p-6 text-center border-b border-border-default bg-danger-soft/60">
          <div className="w-14 h-14 bg-danger-light text-danger-text rounded-full flex items-center justify-center mx-auto mb-3 shadow-inner">
            <AlertTriangle size={28} />
          </div>
          <h3 className="text-lg font-bold text-text-primary mb-1">
            Xác nhận xóa tin tuyển dụng
          </h3>
          <p className="text-xs text-text-muted">
            Hệ thống kiểm tra ràng buộc ứng tuyển trước khi gỡ tin
          </p>
        </div>

        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          <div className="p-3.5 rounded-xl bg-surface-page border border-border-default">
            <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider block mb-1">
              Tin sẽ bị xóa
            </span>
            <p className="text-sm font-semibold text-text-primary line-clamp-2">
              {jobTitle}
            </p>
          </div>

          {isCheckingDelete && (
            <div className="rounded-xl border border-border-default p-4 space-y-2.5 animate-pulse">
              <div className="h-4 w-44 rounded bg-surface-muted" />
              <div className="h-3.5 w-full rounded bg-surface-muted" />
              <div className="h-3.5 w-3/4 rounded bg-surface-muted" />
            </div>
          )}

          {!isCheckingDelete && isDeleteBlocked && deleteCheck && (
            <div className="rounded-xl border border-warning-border bg-warning-soft p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  size={17}
                  className="text-warning-text shrink-0 mt-0.5"
                />
                <div className="text-xs text-warning-text">
                  <p className="font-bold">
                    Không thể xóa vì tin đang có ràng buộc hoạt động
                  </p>
                  <p className="text-text-secondary mt-0.5">
                    Bạn nên dùng tính năng <strong>Tạm ẩn tin</strong> để ngừng
                    nhận hồ sơ mới mà vẫn bảo toàn dữ liệu ứng viên:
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
                    <p className="text-text-secondary mt-1">{blocker.detail}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {!isCheckingDelete && deleteCheck?.canDelete && (
            <div className="rounded-xl border border-success-border bg-success-soft px-3.5 py-2.5 flex items-center gap-2 text-xs font-medium text-success-text">
              <CheckCircle2 size={15} className="shrink-0" />
              <span>Không có ràng buộc đang hoạt động — Có thể xóa an toàn.</span>
            </div>
          )}

          {!isDeleteBlocked && (
            <label className="flex items-start gap-2.5 p-3 rounded-lg bg-warning-soft/60 border border-warning-border cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isChecked}
                onChange={(e) => setIsChecked(e.target.checked)}
                className="mt-0.5 rounded text-danger focus:ring-danger cursor-pointer"
              />
              <span className="text-xs text-warning-text font-medium">
                Tôi hiểu rằng việc xóa tin này sẽ gỡ tin tuyển dụng khỏi danh
                sách quản lý của công ty.
              </span>
            </label>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border-default">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="px-4 py-2.5 text-xs font-semibold text-text-secondary hover:bg-surface-muted rounded-lg transition-colors cursor-pointer"
            >
              {isDeleteBlocked ? "Đóng" : "Hủy bỏ"}
            </button>
            <button
              type="button"
              disabled={!isChecked || isLoading || isCheckingDelete || isDeleteBlocked}
              onClick={onConfirm}
              className="px-5 py-2.5 text-xs font-bold text-white bg-danger hover:bg-danger-hover active:scale-95 rounded-lg transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Trash2 size={15} />
              )}
              <span>Xác nhận xóa</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
