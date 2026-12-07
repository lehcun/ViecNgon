"use client";

import React, { useState } from "react";
import { Briefcase, Loader2, Lock, Mail, Phone, Save, User } from "lucide-react";
import toast from "react-hot-toast";
import { ErrorState } from "@/components/ui/StateViews";
import { useChangePassword } from "@/hooks/auth/useChangePassword";
import { useUpdateRecruiterAccount } from "@/hooks/employer/useEmployerAccount";
import { useRecruiterProfile } from "@/hooks/recruiter/useRecruiterProfile";
import { validatePassword, validatePhoneVN } from "@/lib/validation";

interface AccountInfoFormProps {
  email: string;
  initialName: string;
  initialTitle: string;
  initialPhone: string;
  isCorporateEmail?: boolean;
}

function EmployerAccountInfoForm({
  email,
  initialName,
  initialTitle,
  initialPhone,
  isCorporateEmail,
}: AccountInfoFormProps) {
  const [hoTen, setHoTen] = useState(initialName);
  const [chucVu, setChucVu] = useState(initialTitle);
  const [soDienThoai, setSoDienThoai] = useState(initialPhone);
  const { mutate: updateAccount, isPending } = useUpdateRecruiterAccount();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hoTen.trim()) {
      toast.error("Vui lòng nhập họ và tên.");
      return;
    }
    if (soDienThoai.trim()) {
      const phoneErr = validatePhoneVN(soDienThoai, false);
      if (phoneErr) {
        toast.error(phoneErr);
        return;
      }
    }
    updateAccount({
      hoTen: hoTen.trim(),
      chucVu: chucVu.trim() || undefined,
      soDienThoai: soDienThoai.trim() || undefined,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-surface-card border border-border-default rounded-2xl p-6 space-y-5 shadow-xs"
    >
      <div className="flex items-center justify-between border-b border-border-default pb-4">
        <div>
          <h2 className="text-base font-bold text-text-primary">
            Thông tin cá nhân Nhà tuyển dụng
          </h2>
          <p className="text-xs text-text-muted mt-0.5">
            Đồng bộ trực tiếp giữa hồ sơ HR và tài khoản đăng nhập của bạn.
          </p>
        </div>
        {isCorporateEmail && (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-info-light text-info-text border border-info-border">
            Email doanh nghiệp
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1.5">
            Email đăng nhập
          </label>
          <div className="relative">
            <Mail
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <input
              type="email"
              disabled
              value={email}
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-border-default bg-surface-subtle text-sm text-text-muted cursor-not-allowed"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="hr-account-fullname"
            className="block text-xs font-semibold text-text-primary mb-1.5"
          >
            Họ và tên HR <span className="text-danger">*</span>
          </label>
          <div className="relative">
            <User
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <input
              id="hr-account-fullname"
              type="text"
              required
              maxLength={100}
              value={hoTen}
              onChange={(e) => setHoTen(e.target.value)}
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="hr-account-title"
            className="block text-xs font-semibold text-text-primary mb-1.5"
          >
            Chức vụ tại doanh nghiệp
          </label>
          <div className="relative">
            <Briefcase
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <input
              id="hr-account-title"
              type="text"
              maxLength={100}
              value={chucVu}
              onChange={(e) => setChucVu(e.target.value)}
              placeholder="VD: Talent Acquisition Lead"
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="hr-account-phone"
            className="block text-xs font-semibold text-text-primary mb-1.5"
          >
            Số điện thoại liên hệ
          </label>
          <div className="relative">
            <Phone
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <input
              id="hr-account-phone"
              type="tel"
              maxLength={20}
              value={soDienThoai}
              onChange={(e) => setSoDienThoai(e.target.value)}
              placeholder="0912345678"
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-primary"
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
        >
          {isPending ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Save size={15} />
          )}
          <span>Lưu thông tin tài khoản</span>
        </button>
      </div>
    </form>
  );
}

export default function EmployerSettingsPage() {
  const { recruiterProfile, isLoading, isError, refetch } =
    useRecruiterProfile();
  const { mutate: changePassword, isPending: isChangingPassword } =
    useChangePassword();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      toast.error("Vui lòng nhập mật khẩu hiện tại.");
      return;
    }
    const pwdErr = validatePassword(newPassword, { minLength: 8 });
    if (pwdErr) {
      toast.error(pwdErr);
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp.");
      return;
    }
    changePassword(
      { matKhauCu: currentPassword, matKhauMoi: newPassword },
      {
        onSuccess: () => {
          setCurrentPassword("");
          setNewPassword("");
          setConfirmPassword("");
        },
      },
    );
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto p-6 md:p-8 space-y-6 animate-pulse">
        <div className="h-7 w-64 bg-surface-subtle rounded" />
        <div className="h-64 bg-surface-card border border-border-default rounded-2xl" />
        <div className="h-64 bg-surface-card border border-border-default rounded-2xl" />
      </div>
    );
  }

  if (isError || !recruiterProfile) {
    return (
      <div className="max-w-4xl mx-auto p-6 md:p-8">
        <ErrorState
          title="Không thể tải thông tin tài khoản NTD"
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const accountExtra = recruiterProfile.account as typeof recruiterProfile.account & {
    title?: string | null;
    isCorporateEmail?: boolean;
  };

  return (
    <div className="max-w-4xl mx-auto p-6 md:p-8 space-y-6 pb-14">
      <div>
        <h1 className="text-2xl font-bold text-text-primary tracking-tight">
          Cài đặt tài khoản Nhà tuyển dụng
        </h1>
        <p className="text-sm text-text-muted mt-1">
          Quản lý thông tin cá nhân HR và bảo mật mật khẩu đăng nhập.
        </p>
      </div>

      <EmployerAccountInfoForm
        key={`${recruiterProfile.account.userName}-${accountExtra.title ?? ""}-${recruiterProfile.account.phoneNumber ?? ""}`}
        email={recruiterProfile.account.email}
        initialName={recruiterProfile.account.userName || ""}
        initialTitle={accountExtra.title || ""}
        initialPhone={recruiterProfile.account.phoneNumber || ""}
        isCorporateEmail={accountExtra.isCorporateEmail}
      />

      <form
        onSubmit={handlePasswordSubmit}
        className="bg-surface-card border border-border-default rounded-2xl p-6 space-y-5 shadow-xs"
      >
        <div className="border-b border-border-default pb-4">
          <h2 className="text-base font-bold text-text-primary">
            Đổi mật khẩu đăng nhập
          </h2>
          <p className="text-xs text-text-muted mt-0.5">
            Mật khẩu mới cần ít nhất 8 ký tự gồm chữ hoa, chữ thường, số và ký
            tự đặc biệt.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="hr-current-password"
              className="block text-xs font-semibold text-text-primary mb-1.5"
            >
              Mật khẩu hiện tại
            </label>
            <input
              id="hr-current-password"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label
              htmlFor="hr-new-password"
              className="block text-xs font-semibold text-text-primary mb-1.5"
            >
              Mật khẩu mới
            </label>
            <input
              id="hr-new-password"
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label
              htmlFor="hr-confirm-password"
              className="block text-xs font-semibold text-text-primary mb-1.5"
            >
              Xác nhận mật khẩu mới
            </label>
            <input
              id="hr-confirm-password"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isChangingPassword}
            className="inline-flex items-center gap-2 h-10 px-5 rounded-lg border border-border-default bg-surface-page hover:bg-surface-subtle text-text-primary text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {isChangingPassword ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <Lock size={15} className="text-primary" />
            )}
            <span>Cập nhật mật khẩu</span>
          </button>
        </div>
      </form>
    </div>
  );
}
