"use client";

import React, { useState } from "react";
import type { UpdateApplicationStatusPayload } from "@viecngon/types";
import { AlertTriangle, CheckCircle2, Mail, X, XCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { getDecisionEmailTemplate } from "@/lib/application-status";

export type DecisionTargetStatus = "DUOC_NHAN" | "BI_LOAI";

interface StatusDecisionModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetStatus: DecisionTargetStatus | null;
  applicationId: string;
  candidateName: string;
  candidateEmail?: string;
  jobTitle: string;
  companyName?: string;
  isPending: boolean;
  onConfirm: (payload: UpdateApplicationStatusPayload) => void;
}

interface DecisionFormProps {
  onClose: () => void;
  targetStatus: DecisionTargetStatus;
  applicationId: string;
  candidateName: string;
  candidateEmail?: string;
  jobTitle: string;
  companyName?: string;
  isPending: boolean;
  onConfirm: (payload: UpdateApplicationStatusPayload) => void;
}

function StatusDecisionForm({
  onClose,
  targetStatus,
  applicationId,
  candidateName,
  candidateEmail,
  jobTitle,
  companyName,
  isPending,
  onConfirm,
}: DecisionFormProps) {
  const initialTemplate = getDecisionEmailTemplate({
    targetStatus,
    candidateName,
    jobTitle,
    companyName,
  });

  const [sendEmail, setSendEmail] = useState(true);
  const [subject, setSubject] = useState(initialTemplate.subject);
  const [content, setContent] = useState(initialTemplate.content);
  const [validationError, setValidationError] = useState<string | null>(null);

  const isHired = targetStatus === "DUOC_NHAN";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (sendEmail && (!subject.trim() || !content.trim())) {
      setValidationError(
        "Vui lòng nhập đầy đủ tiêu đề và nội dung email hoặc bỏ chọn gửi email.",
      );
      return;
    }

    setValidationError(null);
    onConfirm({
      maDon: applicationId,
      status: targetStatus,
      sendEmail,
      ...(sendEmail
        ? {
            emailSubject: subject.trim(),
            emailContent: content.trim(),
          }
        : {}),
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-surface-card border border-border-default rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
    >
      <div className="px-6 py-4 border-b border-border-default bg-surface-muted flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          {isHired ? (
            <CheckCircle2 size={20} className="text-success-text shrink-0" />
          ) : (
            <XCircle size={20} className="text-danger-text shrink-0" />
          )}
          <h2 className="text-base sm:text-lg font-bold text-text-primary">
            {isHired
              ? "Xác nhận đánh dấu trúng tuyển"
              : "Xác nhận hồ sơ chưa phù hợp"}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={isPending}
          aria-label="Đóng hộp thoại"
          className="text-text-muted hover:text-text-primary p-1.5 rounded-full hover:bg-surface-subtle transition-colors disabled:opacity-50 cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>

      <div className="p-6 space-y-4 overflow-y-auto">
        <div className="p-3.5 rounded-xl bg-warning-light border border-warning-border flex items-start gap-2.5 text-xs sm:text-sm text-warning-text">
          <AlertTriangle size={18} className="shrink-0 mt-0.5" />
          <p>
            Bạn đang chốt kết quả cho ứng viên{" "}
            <strong className="font-semibold">{candidateName}</strong> tại vị
            trí <strong className="font-semibold">{jobTitle}</strong>. Sau khi
            xác nhận, trạng thái hồ sơ sẽ được khóa cố định và không thể hoàn
            tác.
          </p>
        </div>

        <label className="flex items-start gap-2.5 cursor-pointer select-none p-3 rounded-xl bg-surface-subtle border border-border-default">
          <input
            type="checkbox"
            checked={sendEmail}
            onChange={(e) => setSendEmail(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-border-strong text-primary focus:ring-primary cursor-pointer"
          />
          <div className="text-sm">
            <span className="font-semibold text-text-primary flex items-center gap-1.5">
              <Mail size={15} className="text-primary" />
              Gửi email thông báo kết quả cho ứng viên
            </span>
            {candidateEmail && (
              <p className="text-xs text-text-muted mt-0.5">
                Người nhận: {candidateEmail}
              </p>
            )}
          </div>
        </label>

        {sendEmail && (
          <div className="space-y-3">
            <div>
              <label
                htmlFor="decision-email-subject"
                className="block text-xs font-semibold text-text-secondary mb-1.5"
              >
                Tiêu đề email
              </label>
              <input
                id="decision-email-subject"
                type="text"
                value={subject}
                maxLength={200}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full h-10 px-3 text-sm text-text-primary bg-surface-page border border-border-default rounded-lg outline-none focus:bg-surface-card focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </div>

            <div>
              <label
                htmlFor="decision-email-content"
                className="block text-xs font-semibold text-text-secondary mb-1.5"
              >
                Nội dung email (có thể chỉnh sửa trước khi gửi)
              </label>
              <textarea
                id="decision-email-content"
                rows={7}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full p-3 text-sm text-text-primary bg-surface-page border border-border-default rounded-lg outline-none focus:bg-surface-card focus:border-primary focus:ring-2 focus:ring-primary/15 leading-relaxed resize-y"
              />
            </div>
          </div>
        )}

        {validationError && (
          <p className="text-xs font-medium text-danger-text bg-danger-light border border-danger-border rounded-lg px-3 py-2">
            {validationError}
          </p>
        )}
      </div>

      <div className="px-6 py-4 border-t border-border-default bg-surface-muted flex items-center justify-end gap-2.5">
        <Button
          type="button"
          variant="secondary"
          size="md"
          onClick={onClose}
          disabled={isPending}
        >
          Hủy
        </Button>
        <Button
          type="submit"
          variant={isHired ? "primary" : "danger"}
          size="md"
          isLoading={isPending}
          loadingText="Đang xử lý..."
        >
          {isHired ? "Xác nhận trúng tuyển" : "Xác nhận chưa phù hợp"}
        </Button>
      </div>
    </form>
  );
}

export default function StatusDecisionModal({
  isOpen,
  onClose,
  targetStatus,
  applicationId,
  candidateName,
  candidateEmail,
  jobTitle,
  companyName,
  isPending,
  onConfirm,
}: StatusDecisionModalProps) {
  if (!isOpen || !targetStatus) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <StatusDecisionForm
        key={`${applicationId}-${targetStatus}`}
        onClose={onClose}
        targetStatus={targetStatus}
        applicationId={applicationId}
        candidateName={candidateName}
        candidateEmail={candidateEmail}
        jobTitle={jobTitle}
        companyName={companyName}
        isPending={isPending}
        onConfirm={onConfirm}
      />
    </div>
  );
}
