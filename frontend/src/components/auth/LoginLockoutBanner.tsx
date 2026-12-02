"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Clock, ShieldAlert } from "lucide-react";
import { ApiFormError } from "@/lib/validation";

export function formatLockoutCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function useLoginLockout() {
  const [lockoutSeconds, setLockoutSeconds] = useState(0);
  const [lockoutMessage, setLockoutMessage] = useState("");

  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setLockoutSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockoutSeconds]);

  const clearLockout = useCallback(() => {
    setLockoutSeconds(0);
    setLockoutMessage("");
  }, []);

  const handleLockoutError = useCallback((err: unknown): boolean => {
    if (
      err instanceof ApiFormError &&
      (err.code === "ACCOUNT_LOCKED" || err.statusCode === 429)
    ) {
      const secs =
        err.retryAfterSeconds || (err.code === "ACCOUNT_LOCKED" ? 900 : 60);
      setLockoutSeconds(secs);
      setLockoutMessage(
        err.message ||
          "Bạn đã thử đăng nhập quá nhiều lần. Vui lòng đợi một lát rồi thử lại.",
      );
      return true;
    }
    return false;
  }, []);

  return {
    lockoutSeconds,
    lockoutMessage,
    isLocked: lockoutSeconds > 0,
    formattedCountdown: formatLockoutCountdown(lockoutSeconds),
    handleLockoutError,
    clearLockout,
  };
}

interface LoginLockoutBannerProps {
  secondsLeft: number;
  message?: string;
  forgotPasswordHref?: string;
  tone?: "light" | "dark";
}

export default function LoginLockoutBanner({
  secondsLeft,
  message,
  forgotPasswordHref,
  tone = "light",
}: LoginLockoutBannerProps) {
  if (secondsLeft <= 0) return null;

  const isDark = tone === "dark";
  const countdown = formatLockoutCountdown(secondsLeft);

  return (
    <div
      role="alert"
      className={`mb-5 p-4 rounded-xl border flex items-start gap-3 ${
        isDark
          ? "bg-danger/15 border-danger/40 text-red-200"
          : "bg-danger-soft border-danger-border text-danger-text"
      }`}
    >
      <ShieldAlert size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
      <div className="text-xs sm:text-sm leading-relaxed flex-1">
        <p className="font-bold mb-1">Đăng nhập đang bị tạm khóa</p>
        <p className={isDark ? "text-red-100/90 mb-2.5" : "text-text-secondary mb-2.5"}>
          {message ||
            "Bạn đã thử đăng nhập sai quá nhiều lần. Vui lòng chờ hết thời gian khóa rồi thử lại."}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold text-xs tabular-nums ${
              isDark
                ? "bg-danger/25 text-red-100 border border-danger/40"
                : "bg-surface-card text-danger-text border border-danger-border"
            }`}
          >
            <Clock size={13} aria-hidden="true" />
            <span>Thử lại sau {countdown}</span>
          </span>

          {forgotPasswordHref && (
            <Link
              href={forgotPasswordHref}
              className="text-xs font-semibold text-primary hover:underline"
            >
              Đặt lại mật khẩu để mở khóa ngay
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
