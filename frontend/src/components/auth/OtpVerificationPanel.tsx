"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, Loader2, MailCheck, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/Button";
import { FormBannerError } from "@/components/ui/FormField";
import { ApiFormError, parseApiError } from "@/lib/validation";

interface OtpVerificationPanelProps {
  email: string;
  initialCooldown?: number;
  expiresMinutes?: number;
  title?: string;
  description?: string;
  submitLabel?: string;
  isVerifying: boolean;
  isResending: boolean;
  onVerify: (otp: string) => Promise<void>;
  onResend: () => Promise<{ cooldownSeconds: number; message?: string }>;
  onChangeEmail?: () => void;
}

const OTP_LENGTH = 6;

export default function OtpVerificationPanel({
  email,
  initialCooldown = 60,
  expiresMinutes = 15,
  title = "Nhập mã xác thực OTP",
  description,
  submitLabel = "Xác thực & Hoàn tất",
  isVerifying,
  isResending,
  onVerify,
  onResend,
  onChangeEmail,
}: OtpVerificationPanelProps) {
  const [digits, setDigits] = useState<string[]>(() =>
    Array.from({ length: OTP_LENGTH }, () => ""),
  );
  const [cooldown, setCooldown] = useState<number>(initialCooldown);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const otpCode = digits.join("");
  const isComplete = otpCode.length === OTP_LENGTH && /^\d{6}$/.test(otpCode);

  const handleDigitChange = (index: number, rawValue: string) => {
    const cleaned = rawValue.replace(/\D/g, "");
    setErrorMessage("");

    if (!cleaned) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }

    if (cleaned.length > 1) {
      const nextDigits = [...digits];
      for (let i = 0; i < OTP_LENGTH - index && i < cleaned.length; i += 1) {
        nextDigits[index + i] = cleaned[i];
      }
      setDigits(nextDigits);
      const focusIdx = Math.min(index + cleaned.length, OTP_LENGTH - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    setDigits((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });
    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      e.preventDefault();
      setDigits((prev) => {
        const next = [...prev];
        next[index - 1] = "";
        return next;
      });
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "");
    if (!pasted) return;
    e.preventDefault();
    setErrorMessage("");
    const next = Array.from({ length: OTP_LENGTH }, (_, i) => pasted[i] ?? "");
    setDigits(next);
    const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isComplete) {
      setErrorMessage("Vui lòng nhập đủ 6 chữ số OTP.");
      return;
    }
    setErrorMessage("");
    try {
      await onVerify(otpCode);
    } catch (err) {
      const { message } = parseApiError(
        err,
        "Mã OTP không hợp lệ hoặc đã hết hạn.",
      );
      setErrorMessage(message);
    }
  };

  const handleResendClick = async () => {
    if (cooldown > 0 || isResending) return;
    setErrorMessage("");
    try {
      const res = await onResend();
      setCooldown(res.cooldownSeconds || 60);
      setDigits(Array.from({ length: OTP_LENGTH }, () => ""));
      inputRefs.current[0]?.focus();
      toast.success(
        res.message || "Đã gửi lại mã OTP mới! Vui lòng kiểm tra hộp thư.",
      );
    } catch (err) {
      if (err instanceof ApiFormError && err.retryAfterSeconds) {
        setCooldown(err.retryAfterSeconds);
      }
      const { message } = parseApiError(
        err,
        "Không thể gửi lại mã OTP. Vui lòng thử lại sau.",
      );
      setErrorMessage(message);
      toast.error(message);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col font-sans">
      <div className="w-12 h-12 rounded-2xl bg-primary-light border border-primary-subtle flex items-center justify-center text-primary mb-4">
        <MailCheck size={24} />
      </div>

      <h2 className="text-xl sm:text-2xl font-extrabold text-text-primary mb-2 tracking-tight">
        {title}
      </h2>
      <p className="text-sm text-text-secondary leading-relaxed mb-5">
        {description || (
          <>
            Chúng tôi đã gửi mã OTP gồm 6 chữ số tới{" "}
            <strong className="text-text-primary break-all">{email}</strong>. Mã
            có hiệu lực trong{" "}
            <strong className="text-text-primary">{expiresMinutes} phút</strong>.
          </>
        )}
      </p>

      <FormBannerError message={errorMessage} />

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div>
          <label
            htmlFor="otp-digit-0"
            className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2.5"
          >
            Mã xác thực 6 chữ số
          </label>
          <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
            {digits.map((digit, index) => (
              <input
                key={index}
                id={`otp-digit-${index}`}
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                maxLength={1}
                aria-label={`Chữ số OTP thứ ${index + 1}`}
                value={digit}
                disabled={isVerifying}
                onChange={(e) => handleDigitChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={handlePaste}
                className="h-12 sm:h-13 w-full text-center text-lg sm:text-xl font-bold tabular-nums rounded-xl border border-border-default bg-surface-card text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60 transition-colors"
              />
            ))}
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={!isComplete || isVerifying}
          className="w-full"
        >
          {isVerifying ? (
            <>
              <Loader2 size={16} className="animate-spin mr-2" />
              <span>Đang xác thực...</span>
            </>
          ) : (
            submitLabel
          )}
        </Button>
      </form>

      <div className="mt-5 pt-4 border-t border-border-default flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
        <button
          type="button"
          onClick={handleResendClick}
          disabled={cooldown > 0 || isResending}
          className="inline-flex items-center gap-1.5 font-semibold text-primary hover:text-primary-hover disabled:text-text-muted disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <RefreshCw
            size={14}
            className={isResending ? "animate-spin" : ""}
          />
          <span>
            {isResending
              ? "Đang gửi lại..."
              : cooldown > 0
                ? `Gửi lại mã (${cooldown}s)`
                : "Gửi lại mã OTP"}
          </span>
        </button>

        {onChangeEmail && (
          <button
            type="button"
            onClick={onChangeEmail}
            disabled={isVerifying}
            className="inline-flex items-center gap-1 font-medium text-text-muted hover:text-text-primary cursor-pointer transition-colors"
          >
            <ArrowLeft size={14} />
            <span>Đổi email</span>
          </button>
        )}
      </div>
    </div>
  );
}
