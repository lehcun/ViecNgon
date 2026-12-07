"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, MailWarning, RefreshCw, ArrowRight } from "lucide-react";
import toast from "react-hot-toast";
import Navbar from "@/components/Navbar";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/Button";
import {
  useResendVerification,
  useVerifyEmail,
} from "@/hooks/auth/useEmailVerification";
import {
  ApiFormError,
  parseApiError,
  validateEmail,
} from "@/lib/validation";
import { useAuthStore } from "@/store/authStore";

function VerifyEmailSkeleton() {
  return (
    <div className="w-full max-w-md bg-surface-card border border-border-default rounded-2xl p-8 shadow-xs animate-pulse space-y-5">
      <div className="w-14 h-14 rounded-2xl bg-surface-muted mx-auto" />
      <div className="h-6 w-56 bg-surface-muted rounded mx-auto" />
      <div className="space-y-2">
        <div className="h-4 w-full bg-surface-muted rounded" />
        <div className="h-4 w-4/5 bg-surface-muted rounded mx-auto" />
      </div>
      <div className="h-11 w-full bg-surface-muted rounded-xl" />
    </div>
  );
}

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = (searchParams.get("token") || "").trim();

  const verifyMutation = useVerifyEmail();
  const resendMutation = useResendVerification();
  const currentUser = useAuthStore((s) => s.user);
  const triggeredTokenRef = useRef<string | null>(null);

  const [resendEmail, setResendEmail] = useState("");
  const [resendError, setResendError] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (!token || triggeredTokenRef.current === token) return;
    triggeredTokenRef.current = token;
    verifyMutation.mutate({ token });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleResendSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErr = validateEmail(resendEmail, true);
    if (validationErr) {
      setResendError(validationErr);
      return;
    }
    setResendError("");
    resendMutation.mutate(
      { email: resendEmail.trim() },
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
            "Không thể gửi lại email xác nhận.",
          );
          toast.error(message);
        },
      },
    );
  };

  if (token && (verifyMutation.isPending || verifyMutation.isIdle)) {
    return <VerifyEmailSkeleton />;
  }

  if (verifyMutation.isSuccess) {
    const isEmployerVerified =
      currentUser?.role === "NHATUYENDUNG" ||
      (verifyMutation.data?.message ?? "").includes("KYB");
    return (
      <div className="w-full max-w-md bg-surface-card border border-border-default rounded-2xl p-8 shadow-xs text-center">
        <div className="w-14 h-14 rounded-2xl bg-success-light border border-success-border text-success-text flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 size={28} />
        </div>
        <h1 className="text-2xl font-extrabold text-text-primary mb-2">
          Xác nhận email thành công!
        </h1>
        <p className="text-sm text-text-secondary leading-relaxed mb-6">
          {verifyMutation.data?.message ||
            "Tài khoản ViecNgon của bạn đã được kích hoạt. Bạn có thể đăng nhập ngay bây giờ."}
        </p>
        <Link
          href={isEmployerVerified ? "/employer/pending-approval" : "/login"}
          className="w-full inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold transition-colors"
        >
          <span>
            {isEmployerVerified
              ? "Theo dõi tiến độ duyệt KYB"
              : "Đăng nhập ngay"}
          </span>
          <ArrowRight size={16} />
        </Link>
      </div>
    );
  }

  const errorMessage = !token
    ? "Đường dẫn xác nhận email bị thiếu mã xác thực. Vui lòng mở trực tiếp liên kết trong email hoặc yêu cầu gửi lại email mới."
    : parseApiError(
        verifyMutation.error,
        "Liên kết xác nhận email không hợp lệ hoặc đã hết hạn.",
      ).message;

  return (
    <div className="w-full max-w-md bg-surface-card border border-border-default rounded-2xl p-8 shadow-xs">
      <div className="w-14 h-14 rounded-2xl bg-warning-light border border-warning-border text-warning-text flex items-center justify-center mx-auto mb-5">
        <MailWarning size={28} />
      </div>
      <h1 className="text-2xl font-extrabold text-text-primary text-center mb-2">
        Không thể xác nhận email
      </h1>
      <p className="text-sm text-text-secondary text-center leading-relaxed mb-6">
        {errorMessage}
      </p>

      <form onSubmit={handleResendSubmit} noValidate className="space-y-3">
        <div>
          <label
            htmlFor="resend-email"
            className="block text-xs font-semibold text-text-secondary mb-1.5"
          >
            Nhập email đã đăng ký để nhận liên kết mới
          </label>
          <input
            id="resend-email"
            type="email"
            value={resendEmail}
            onChange={(e) => {
              setResendEmail(e.target.value);
              if (resendError) setResendError("");
            }}
            placeholder="tenban@gmail.com"
            className="w-full h-11 px-3.5 rounded-xl border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
          {resendError && (
            <p className="text-xs text-danger-text mt-1">{resendError}</p>
          )}
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={cooldown > 0}
          isLoading={resendMutation.isPending}
          loadingText="Đang gửi email..."
          className="w-full"
        >
          <span className="inline-flex items-center gap-2">
            <RefreshCw size={15} />
            {cooldown > 0
              ? `Gửi lại sau ${cooldown}s`
              : "Gửi lại email xác nhận"}
          </span>
        </Button>
      </form>

      <div className="text-center mt-5">
        <Link
          href="/login"
          className="text-sm font-semibold text-primary hover:underline"
        >
          Quay lại trang Đăng nhập
        </Link>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen flex flex-col bg-surface-page">
      <Navbar variant="dark" />
      <main className="flex-1 pt-24 pb-16 px-4 flex items-center justify-center">
        <Suspense fallback={<VerifyEmailSkeleton />}>
          <VerifyEmailContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
