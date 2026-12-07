"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Mail } from "lucide-react";
import { useResendVerification } from "@/hooks/auth/useEmailVerification";
import { ApiFormError, parseApiError } from "@/lib/validation";

interface EmailVerificationStepCardProps {
  email: string;
  emailVerified: boolean;
}

const DEFAULT_HINT =
  "Kiểm tra hộp thư đến (hoặc Spam) để bấm liên kết xác thực email.";

function getCooldownStorageKey(email: string): string {
  return `viecngon:employer-resend:${email.trim().toLowerCase()}`;
}

function readRemainingCooldown(email: string): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.sessionStorage.getItem(getCooldownStorageKey(email));
    if (!raw) return 0;
    const expiresAt = Number(raw);
    if (!Number.isFinite(expiresAt)) return 0;
    const remaining = Math.ceil((expiresAt - Date.now()) / 1000);
    if (remaining <= 0) {
      window.sessionStorage.removeItem(getCooldownStorageKey(email));
      return 0;
    }
    return remaining;
  } catch {
    return 0;
  }
}

function saveCooldownUntil(email: string, seconds: number): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      getCooldownStorageKey(email),
      String(Date.now() + seconds * 1000),
    );
  } catch {
    // Bỏ qua nếu trình duyệt chặn sessionStorage
  }
}

function clearCooldown(email: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(getCooldownStorageKey(email));
  } catch {
    // Bỏ qua nếu trình duyệt chặn sessionStorage
  }
}

function formatSentTimeHHMM(): string {
  return new Date().toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function EmailVerificationStepCard({
  email,
  emailVerified,
}: EmailVerificationStepCardProps) {
  const { mutate: resendEmail, isPending: isResending } =
    useResendVerification();
  const [cooldown, setCooldown] = useState<number>(() =>
    readRemainingCooldown(email),
  );
  const [feedback, setFeedback] = useState<{
    type: "idle" | "success" | "error";
    text: string;
  }>({
    type: "idle",
    text: DEFAULT_HINT,
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) {
          clearCooldown(email);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown, email]);

  const handleResendClick = () => {
    if (isResending || cooldown > 0) return;
    resendEmail(
      { email },
      {
        onSuccess: (res) => {
          const seconds = res.cooldownSeconds || 60;
          saveCooldownUntil(email, seconds);
          setCooldown(seconds);
          setFeedback({
            type: "success",
            text: `Đã gửi lại email xác nhận lúc ${formatSentTimeHHMM()} — vui lòng kiểm tra hộp thư.`,
          });
        },
        onError: (err) => {
          if (err instanceof ApiFormError && err.retryAfterSeconds) {
            saveCooldownUntil(email, err.retryAfterSeconds);
            setCooldown(err.retryAfterSeconds);
          }
          const { message } = parseApiError(
            err,
            "Không thể gửi lại email xác nhận lúc này.",
          );
          setFeedback({
            type: "error",
            text: message,
          });
        },
      },
    );
  };

  const feedbackClass =
    feedback.type === "success"
      ? "text-success-text font-medium"
      : feedback.type === "error"
        ? "text-danger-text font-medium"
        : "text-text-secondary";

  return (
    <div className="rounded-xl border border-border-default bg-surface-page p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <div
          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
            emailVerified
              ? "bg-success-soft text-success-text"
              : "bg-primary-light text-primary"
          }`}
        >
          {emailVerified ? <CheckCircle2 size={18} /> : <Mail size={18} />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-text-primary truncate">
            Bước 1: Xác thực email tài khoản ({email})
          </p>
          <p
            aria-live="polite"
            className={`text-xs mt-0.5 min-h-10 sm:min-h-5 leading-5 transition-colors ${
              emailVerified ? "text-text-secondary" : feedbackClass
            }`}
          >
            {emailVerified
              ? "Email đã được xác nhận thành công."
              : feedback.text}
          </p>
        </div>
      </div>

      {!emailVerified && (
        <button
          type="button"
          disabled={isResending || cooldown > 0}
          onClick={handleResendClick}
          className="h-9 w-full sm:w-44 px-3.5 rounded-lg border border-border-default bg-surface-card hover:bg-surface-subtle text-xs font-semibold text-primary shrink-0 inline-flex items-center justify-center gap-1.5 tabular-nums whitespace-nowrap cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isResending ? (
            <>
              <Loader2 size={13} className="animate-spin shrink-0" />
              <span>Đang gửi...</span>
            </>
          ) : cooldown > 0 ? (
            <span>Gửi lại sau {cooldown}s</span>
          ) : (
            <span>Gửi lại email xác nhận</span>
          )}
        </button>
      )}
    </div>
  );
}
