"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  Phone,
  User,
  Briefcase,
} from "lucide-react";
import toast from "react-hot-toast";
import type {
  AcceptTeamInvitePayload,
  AcceptTeamInvitePreviewResponse,
  User as AuthUser,
} from "@viecngon/types";
import LogoViecNgon from "@/components/LogoViecNgon";
import { validatePassword } from "@/lib/validation";
import { recruiterKeys } from "@/queries/queryKeys";
import { useAuthStore } from "@/store/authStore";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

function AcceptInviteContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";
  const setUser = useAuthStore((s) => s.setUser);

  const [fullName, setFullName] = useState("");
  const [title, setTitle] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [formError, setFormError] = useState("");

  const { data: preview, isLoading, isError, error } = useQuery<
    AcceptTeamInvitePreviewResponse,
    Error
  >({
    queryKey: recruiterKeys.teamInvitePreview(token),
    queryFn: async () => {
      const res = await fetch(
        `${API_URL}/auth/employer-invite/${encodeURIComponent(token)}`,
        { credentials: "include" },
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(
          body.message || "Lời mời không hợp lệ hoặc đã hết hạn.",
        );
      }
      return res.json();
    },
    enabled: Boolean(token),
    retry: false,
  });

  const acceptMutation = useMutation<
    { message: string; user: AuthUser },
    Error,
    AcceptTeamInvitePayload
  >({
    mutationFn: async (payload) => {
      const res = await fetch(`${API_URL}/auth/employer-invite/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const msg = Array.isArray(body?.message)
          ? body.message[0]
          : body?.message;
        throw new Error(msg || "Không thể kích hoạt tài khoản HR.");
      }
      return res.json();
    },
    onSuccess: (res) => {
      setUser(res.user);
      toast.success(res.message);
      router.push("/employer-dashboard");
      router.refresh();
    },
    onError: (err) => {
      setFormError(err.message);
      toast.error(err.message);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!fullName.trim()) {
      setFormError("Vui lòng nhập họ và tên.");
      return;
    }
    const pwdErr = validatePassword(password, { minLength: 8 });
    if (pwdErr) {
      setFormError(pwdErr);
      return;
    }
    if (password !== confirmPassword) {
      setFormError("Mật khẩu xác nhận không khớp.");
      return;
    }
    acceptMutation.mutate({
      token,
      fullName: fullName.trim(),
      password,
      title: title.trim() || undefined,
      phone: phone.trim() || undefined,
    });
  };

  return (
    <div className="min-h-screen bg-surface-page flex flex-col">
      <header className="h-16 border-b border-border-default bg-surface-card px-4 sm:px-8 flex items-center justify-between">
        <LogoViecNgon role="employer" href="/" />
        <Link
          href="/employer/login"
          className="text-xs font-semibold text-primary hover:underline"
        >
          Đăng nhập NTD
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 py-10">
        <div className="w-full max-w-lg bg-surface-card border border-border-default rounded-2xl p-6 sm:p-8 shadow-sm">
          {!token ? (
            <div className="text-center space-y-3 py-4">
              <AlertTriangle size={32} className="mx-auto text-danger-text" />
              <h1 className="text-lg font-bold text-text-primary">
                Thiếu mã lời mời tham gia đội ngũ
              </h1>
              <p className="text-xs text-text-muted">
                Vui lòng mở đúng liên kết trong email được gửi từ Owner doanh
                nghiệp.
              </p>
            </div>
          ) : isLoading ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-6 w-56 bg-surface-subtle rounded" />
              <div className="h-16 bg-surface-muted rounded-xl" />
              <div className="h-10 bg-surface-muted rounded-lg" />
              <div className="h-10 bg-surface-muted rounded-lg" />
              <div className="h-10 bg-surface-subtle rounded-lg" />
            </div>
          ) : isError || !preview ? (
            <div className="text-center space-y-3 py-4">
              <AlertTriangle size={32} className="mx-auto text-danger-text" />
              <h1 className="text-lg font-bold text-text-primary">
                Lời mời không khả dụng
              </h1>
              <p className="text-sm text-text-secondary">
                {error?.message || "Liên kết mời đã hết hạn hoặc bị thu hồi."}
              </p>
              <Link
                href="/employer/login"
                className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-primary text-white text-xs font-semibold"
              >
                Đến trang Đăng nhập
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5 border-b border-border-default pb-4">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
                  <Building2 size={14} />
                  <span>Lời mời nhân sự HR (RECRUITER)</span>
                </div>
                <h1 className="text-xl font-bold text-text-primary">
                  Gia nhập {preview.companyName}
                </h1>
                <p className="text-xs text-text-secondary">
                  Được mời bởi <strong>{preview.invitedByName}</strong> qua
                  email <strong>{preview.email}</strong>.
                </p>
              </div>

              {formError && (
                <div className="rounded-lg border border-danger-border bg-danger-soft px-3.5 py-2.5 text-xs text-danger-text font-medium">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">
                  Email công việc
                </label>
                <div className="relative">
                  <Mail
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
                  />
                  <input
                    type="email"
                    disabled
                    value={preview.email}
                    className="w-full h-10 pl-9 pr-3 rounded-lg border border-border-default bg-surface-subtle text-sm text-text-muted cursor-not-allowed"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="invite-fullname"
                  className="block text-xs font-semibold text-text-primary mb-1"
                >
                  Họ và tên <span className="text-danger">*</span>
                </label>
                <div className="relative">
                  <User
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
                  />
                  <input
                    id="invite-fullname"
                    type="text"
                    required
                    maxLength={100}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nguyễn Minh Anh"
                    className="w-full h-10 pl-9 pr-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="invite-title"
                    className="block text-xs font-semibold text-text-primary mb-1"
                  >
                    Chức vụ
                  </label>
                  <div className="relative">
                    <Briefcase
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
                    />
                    <input
                      id="invite-title"
                      type="text"
                      maxLength={100}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="IT Recruiter"
                      className="w-full h-10 pl-9 pr-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="invite-phone"
                    className="block text-xs font-semibold text-text-primary mb-1"
                  >
                    Số điện thoại
                  </label>
                  <div className="relative">
                    <Phone
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
                    />
                    <input
                      id="invite-phone"
                      type="tel"
                      maxLength={20}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0912345678"
                      className="w-full h-10 pl-9 pr-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="invite-password"
                  className="block text-xs font-semibold text-text-primary mb-1"
                >
                  Mật khẩu đăng nhập <span className="text-danger">*</span>
                </label>
                <div className="relative">
                  <Lock
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
                  />
                  <input
                    id="invite-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Tối thiểu 8 ký tự (chữ hoa, thường, số, ký tự đặc biệt)"
                    className="w-full h-10 pl-9 pr-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="invite-confirm-password"
                  className="block text-xs font-semibold text-text-primary mb-1"
                >
                  Xác nhận mật khẩu <span className="text-danger">*</span>
                </label>
                <div className="relative">
                  <Lock
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
                  />
                  <input
                    id="invite-confirm-password"
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu"
                    className="w-full h-10 pl-9 pr-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={acceptMutation.isPending}
                className="w-full inline-flex items-center justify-center gap-2 h-11 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                {acceptMutation.isPending ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <CheckCircle2 size={16} />
                )}
                <span>Kích hoạt tài khoản HR &amp; Bắt đầu làm việc</span>
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

export default function EmployerAcceptInvitePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-surface-page flex items-center justify-center p-6">
          <div className="w-full max-w-lg h-80 bg-surface-card border border-border-default rounded-2xl animate-pulse" />
        </div>
      }
    >
      <AcceptInviteContent />
    </Suspense>
  );
}
