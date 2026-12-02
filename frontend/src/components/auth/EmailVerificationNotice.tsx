"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MailCheck, MailWarning, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/Button";
import { useResendVerification } from "@/hooks/auth/useEmailVerification";
import { ApiFormError, parseApiError } from "@/lib/validation";

interface EmailVerificationNoticeProps {
  email: string;
  variant: "card" | "banner";
  initialCooldown?: number;
  title?: string;
  description?: string;
  onChangeEmail?: () => void;
}

export default function EmailVerificationNotice({
  email,
  variant,
  initialCooldown = 0,
  title,
  description,
  onChangeEmail,
}: EmailVerificationNoticeProps) {
  const [cooldown, setCooldown] = useState(initialCooldown);
  const resendMutation = useResendVerification();

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleResend = () => {
    if (!email || cooldown > 0 || resendMutation.isPending) return;
    resendMutation.mutate(
      { email },
      {
        onSuccess: (res) => {
          toast.success(
            res.message || "Đã gửi lại email xác nhận! Vui lòng kiểm tra hộp thư.",
          );
          setCooldown(res.cooldownSeconds || 60);
        },
        onError: (err) => {
          if (err instanceof ApiFormError && err.retryAfterSeconds) {
            setCooldown(err.retryAfterSeconds);
          }
          const { message } = parseApiError(
            err,
            "Không thể gửi lại email xác nhận. Vui lòng thử lại sau.",
          );
          toast.error(message);
        },
      },
    );
  };

  if (variant === "banner") {
    return (
      <div className="mb-5 p-4 bg-warning-soft border border-warning-border rounded-xl flex items-start gap-3">
        <MailWarning
          size={18}
          className="text-warning-text shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="text-xs sm:text-sm text-text-secondary leading-relaxed flex-1">
          <p className="font-bold text-warning-text mb-1">
            {title || "Email chưa được xác nhận"}
          </p>
          <p className="mb-3">
            {description || (
              <>
                Tài khoản <strong>{email}</strong> chưa hoàn tất xác nhận email.
                Vui lòng mở hộp thư (kể cả mục Spam) hoặc bấm gửi lại liên kết mới.
              </>
            )}
          </p>
          <button
            type="button"
            disabled={cooldown > 0 || resendMutation.isPending}
            onClick={handleResend}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-warning-border bg-surface-card text-xs font-semibold text-warning-text hover:bg-warning-light transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            <RefreshCw
              size={13}
              className={resendMutation.isPending ? "animate-spin" : ""}
            />
            <span>
              {resendMutation.isPending
                ? "Đang gửi..."
                : cooldown > 0
                  ? `Gửi lại sau ${cooldown}s`
                  : "Gửi lại email xác nhận"}
            </span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto flex flex-col font-sans">
      <div className="w-14 h-14 rounded-2xl bg-primary-light border border-primary-subtle flex items-center justify-center text-primary mb-5">
        <MailCheck size={28} />
      </div>

      <h1 className="text-2xl sm:text-3xl font-extrabold text-text-primary mb-2 tracking-tight">
        {title || "Kiểm tra hộp thư của bạn"}
      </h1>
      <p className="text-sm text-text-secondary leading-relaxed mb-5">
        {description || (
          <>
            Chúng tôi đã gửi liên kết xác nhận tài khoản tới{" "}
            <strong className="text-text-primary">{email}</strong>. Vui lòng mở
            email và bấm nút <strong>Xác nhận email ngay</strong> để kích hoạt
            tài khoản ViecNgon.
          </>
        )}
      </p>

      <div className="rounded-xl border border-border-default bg-surface-page p-4 text-xs sm:text-sm text-text-muted space-y-1.5 mb-6">
        <p>• Liên kết xác nhận có hiệu lực trong vòng 24 giờ.</p>
        <p>• Nếu chưa thấy email, hãy kiểm tra thư mục Spam hoặc Quảng cáo.</p>
      </div>

      <div className="flex flex-col gap-3">
        <Button
          type="button"
          size="lg"
          disabled={cooldown > 0}
          isLoading={resendMutation.isPending}
          loadingText="Đang gửi lại email..."
          onClick={handleResend}
          className="w-full"
        >
          {cooldown > 0
            ? `Gửi lại email xác nhận (${cooldown}s)`
            : "Gửi lại email xác nhận"}
        </Button>

        <Link
          href="/login"
          className="w-full inline-flex items-center justify-center h-11 rounded-xl border border-border-default bg-surface-card text-sm font-semibold text-text-primary hover:border-primary hover:text-primary transition-colors"
        >
          Quay lại trang Đăng nhập
        </Link>

        {onChangeEmail && (
          <button
            type="button"
            onClick={onChangeEmail}
            className="text-xs font-medium text-text-muted hover:text-primary transition-colors mt-1 cursor-pointer"
          >
            Đăng ký bằng địa chỉ email khác
          </button>
        )}
      </div>
    </div>
  );
}
