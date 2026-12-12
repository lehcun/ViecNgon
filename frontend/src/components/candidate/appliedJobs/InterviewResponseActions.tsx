"use client";

import React, { useState } from "react";
import { CalendarClock, CheckCircle2, Loader2, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import type { InterviewScheduleItem } from "@viecngon/types";
import { useRespondInterview } from "@/hooks/candidate/useApplicationActions";

interface InterviewResponseActionsProps {
  applicationId: string;
  interview: InterviewScheduleItem;
}

const RESPONDED_STATUSES = new Set([
  "DA_XAC_NHAN",
  "DE_XUAT_DOI_LICH",
  "TU_CHOI",
]);

function normalizeStatusKey(raw?: string | null): string {
  return (raw ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();
}

export function InterviewResponseActions({
  applicationId,
  interview,
}: InterviewResponseActionsProps) {
  const { mutate: respond, isPending } = useRespondInterview();
  const [mode, setMode] = useState<"NONE" | "RESCHEDULE" | "DECLINE">("NONE");
  const [proposedTime, setProposedTime] = useState("");
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");

  const [nowMs] = useState(() => Date.now());
  const normalizedKey = normalizeStatusKey(interview.status);
  const isCancelled =
    normalizedKey.includes("HUY") || normalizedKey.includes("CANCEL");
  const isAlreadyResponded = RESPONDED_STATUSES.has(normalizedKey);
  const scheduledDate = interview.scheduledAt
    ? new Date(interview.scheduledAt)
    : null;
  const isPast = Boolean(
    scheduledDate &&
    !Number.isNaN(scheduledDate.getTime()) &&
    scheduledDate.getTime() <= nowMs,
  );

  if (isAlreadyResponded) {
    return (
      <div className="rounded-xl border border-border-default bg-surface-subtle/60 px-4 py-3 text-xs space-y-1">
        <p className="font-semibold text-text-main">
          Phản hồi của bạn:{" "}
          <span className="text-primary">
            {normalizedKey === "DA_XAC_NHAN"
              ? "Đã xác nhận tham gia"
              : normalizedKey === "DE_XUAT_DOI_LICH"
                ? "Đã đề xuất đổi lịch"
                : "Đã từ chối phỏng vấn"}
          </span>
        </p>
        {interview.proposedTime && (
          <p className="text-text-secondary">
            Thời gian đề xuất: <strong>{interview.proposedTime}</strong>
          </p>
        )}
        {interview.candidateResponse && (
          <p className="text-text-secondary">
            Ghi chú: {interview.candidateResponse}
          </p>
        )}
      </div>
    );
  }

  if (isCancelled || isPast) {
    return null;
  }

  const handleConfirm = () => {
    respond({
      applicationId,
      interviewId: interview.id,
      payload: { action: "CONFIRM" },
    });
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (mode === "RESCHEDULE") {
      if (!proposedTime.trim()) {
        const err = "Vui lòng nhập khung thời gian đề xuất đổi lịch.";
        setFormError(err);
        toast.error(err);
        return;
      }
      respond(
        {
          applicationId,
          interviewId: interview.id,
          payload: {
            action: "RESCHEDULE_REQUEST",
            proposedTime: proposedTime.trim(),
            message: message.trim() || undefined,
          },
        },
        { onSuccess: () => setMode("NONE") },
      );
      return;
    }

    if (mode === "DECLINE") {
      if (!message.trim()) {
        const err = "Vui lòng nhập lý do từ chối phỏng vấn.";
        setFormError(err);
        toast.error(err);
        return;
      }
      respond(
        {
          applicationId,
          interviewId: interview.id,
          payload: { action: "DECLINE", message: message.trim() },
        },
        { onSuccess: () => setMode("NONE") },
      );
    }
  };

  return (
    <div className="space-y-3 pt-1">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={isPending}
          onClick={handleConfirm}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-success text-white hover:bg-emerald-600 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
        >
          {isPending ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <CheckCircle2 size={14} />
          )}
          <span>Xác nhận tham gia</span>
        </button>

        <button
          type="button"
          disabled={isPending}
          onClick={() => {
            setFormError("");
            setMode(mode === "RESCHEDULE" ? "NONE" : "RESCHEDULE");
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-primary/40 bg-surface-card text-primary hover:bg-primary-light text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
        >
          <CalendarClock size={14} />
          <span>Đề xuất đổi lịch</span>
        </button>

        <button
          type="button"
          disabled={isPending}
          onClick={() => {
            setFormError("");
            setMode(mode === "DECLINE" ? "NONE" : "DECLINE");
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-danger-border bg-danger-soft text-danger-text hover:bg-danger-light text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
        >
          <XCircle size={14} />
          <span>Từ chối phỏng vấn</span>
        </button>
      </div>

      {mode !== "NONE" && (
        <form
          onSubmit={handleSubmitForm}
          className="rounded-xl border border-border-default bg-surface-page p-3.5 space-y-3"
        >
          {mode === "RESCHEDULE" && (
            <div>
              <label
                htmlFor={`reschedule-time-${interview.id}`}
                className="block text-xs font-semibold text-text-secondary mb-1"
              >
                Khung thời gian đề xuất <span className="text-danger">*</span>
              </label>
              <input
                id={`reschedule-time-${interview.id}`}
                type="text"
                maxLength={255}
                value={proposedTime}
                onChange={(e) => {
                  setProposedTime(e.target.value);
                  setFormError("");
                }}
                placeholder="VD: Chiều thứ Tư 10/12 lúc 15:00"
                className="w-full h-9 px-3 rounded-lg border border-border-default bg-surface-card text-xs text-text-main outline-none focus:border-primary"
              />
            </div>
          )}

          <div>
            <label
              htmlFor={`interview-msg-${interview.id}`}
              className="block text-xs font-semibold text-text-secondary mb-1"
            >
              {mode === "DECLINE"
                ? "Lý do từ chối phỏng vấn"
                : "Ghi chú thêm (tùy chọn)"}
              {mode === "DECLINE" && <span className="text-danger"> *</span>}
            </label>
            <textarea
              id={`interview-msg-${interview.id}`}
              rows={2}
              maxLength={500}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setFormError("");
              }}
              placeholder={
                mode === "DECLINE"
                  ? "Nhập lý do để gửi tới Nhà tuyển dụng..."
                  : "Thông tin thêm cho HR..."
              }
              className="w-full rounded-lg border border-border-default bg-surface-card px-3 py-2 text-xs text-text-main outline-none focus:border-primary resize-none"
            />
          </div>

          {formError && (
            <p className="text-xs font-medium text-danger-text">{formError}</p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setMode("NONE")}
              className="px-3 py-1.5 rounded-lg border border-border-default bg-surface-card text-xs font-semibold text-text-secondary cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {isPending && <Loader2 size={13} className="animate-spin" />}
              <span>
                {mode === "RESCHEDULE" ? "Gửi đề xuất" : "Xác nhận từ chối"}
              </span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
