"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useWithdrawApplication } from "@/hooks/candidate/useApplicationActions";

interface WithdrawApplicationModalProps {
  isOpen: boolean;
  applicationId: string;
  jobTitle: string;
  onClose: () => void;
}

export default function WithdrawApplicationModal({
  isOpen,
  applicationId,
  jobTitle,
  onClose,
}: WithdrawApplicationModalProps) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const { mutate: withdraw, isPending } = useWithdrawApplication();

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isPending) onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isOpen, isPending, onClose]);

  if (!isOpen) return null;

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed) {
      setError("Vui lòng nhập lý do rút đơn.");
      return;
    }
    setError("");
    withdraw(
      { applicationId, payload: { reason: trimmed } },
      { onSuccess: () => onClose() },
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Xác nhận rút đơn ứng tuyển"
      className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-primary-dark/50 backdrop-blur-xs"
      onClick={() => !isPending && onClose()}
    >
      <div
        className="bg-surface-card rounded-2xl w-full max-w-md shadow-xl border border-border-default p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-full bg-warning-light text-warning-text border border-warning-border flex items-center justify-center shrink-0">
            <AlertTriangle size={20} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-bold text-text-main">
              Rút đơn ứng tuyển
            </h3>
            <p className="text-xs sm:text-sm text-text-secondary mt-1 leading-relaxed">
              Bạn xác nhận rút đơn khỏi vị trí{" "}
              <strong className="text-text-main">{jobTitle}</strong>? Sau khi
              rút, bạn chỉ có thể nộp lại vị trí này sau{" "}
              <strong className="text-warning-text font-bold bg-warning-light px-1.5 py-0.5 rounded-md border border-warning-border whitespace-nowrap">
                30 ngày
              </strong>
              .
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng"
            disabled={isPending}
            onClick={onClose}
            className="text-text-subtle hover:text-text-main p-1 rounded-full cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleConfirm} noValidate className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="withdraw-reason"
              className="block text-xs font-semibold text-text-secondary mb-1.5"
            >
              Lý do rút đơn <span className="text-danger">*</span>
            </label>
            <textarea
              id="withdraw-reason"
              rows={3}
              maxLength={500}
              required
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error && e.target.value.trim()) setError("");
              }}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "withdraw-reason-error" : undefined}
              placeholder="VD: Đã tìm được cơ hội phù hợp hơn, thay đổi định hướng..."
              className={`w-full rounded-xl border bg-surface-page px-3.5 py-2.5 text-sm text-text-main outline-none resize-none ${
                error
                  ? "border-danger focus:border-danger"
                  : "border-border-default focus:border-primary"
              }`}
            />
            {error && (
              <p
                id="withdraw-reason-error"
                role="alert"
                className="text-xs text-danger mt-1.5"
              >
                {error}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={isPending}
            >
              Đóng
            </Button>
            <Button
              type="submit"
              variant="danger"
              isLoading={isPending}
              loadingText="Đang rút đơn..."
            >
              Xác nhận rút đơn
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
