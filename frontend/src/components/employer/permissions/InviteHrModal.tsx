"use client";

import React, { useState } from "react";
import { Loader2, Mail, UserPlus, X } from "lucide-react";
import { useCreateTeamInvite } from "@/hooks/employer/useEmployerTeamManagement";
import { FieldError, getFieldA11yProps } from "@/components/ui/FormField";
import { validateEmail } from "@/lib/validation";

interface InviteHrModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function InviteHrModal({ isOpen, onClose }: InviteHrModalProps) {
  if (!isOpen) return null;
  return <InviteHrModalContent onClose={onClose} />;
}

function InviteHrModalContent({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const { mutate: createInvite, isPending } = useCreateTeamInvite();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isPending) return;
    const trimmed = email.trim();
    const err = validateEmail(trimmed);
    if (err) {
      setEmailError(err);
      return;
    }
    createInvite(
      { email: trimmed },
      {
        onSuccess: () => {
          onClose();
        },
      },
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Mời nhân sự HR qua Email"
    >
      <div
        className="fixed inset-0"
        onClick={() => {
          if (!isPending) onClose();
        }}
        aria-hidden="true"
      />
      <form
        onSubmit={handleSubmit}
        noValidate
        className="relative z-10 w-full max-w-md bg-surface-card border border-border-default rounded-2xl shadow-xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-border-default flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-primary-light text-primary flex items-center justify-center">
              <UserPlus size={16} />
            </span>
            <h3 className="text-base font-bold text-text-primary">
              Mời nhân sự HR qua Email
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            aria-label="Đóng hộp thoại"
            className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-muted"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-xs text-text-secondary leading-relaxed">
            Hệ thống sẽ gửi liên kết kích hoạt tài khoản HR (hiệu lực{" "}
            <strong>24 giờ</strong>) tới email bên dưới. Sau khi xác nhận, nhân
            sự tự động tham gia công ty với vai trò <strong>RECRUITER</strong>.
          </p>

          <div>
            <label
              htmlFor="invite-hr-email"
              className="block text-xs font-semibold text-text-primary mb-1.5"
            >
              Email nhân sự HR <span className="text-danger">*</span>
            </label>
            <div className="relative">
              <Mail
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
              />
              <input
                id="invite-hr-email"
                type="email"
                maxLength={100}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError(validateEmail(e.target.value));
                }}
                onBlur={() => setEmailError(validateEmail(email))}
                placeholder="hr.new@company.vn"
                className="w-full h-10 pl-9 pr-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary placeholder:text-text-placeholder focus:outline-none focus:border-primary"
                {...getFieldA11yProps("invite-hr-email", emailError)}
              />
            </div>
            <FieldError id="invite-hr-email-error" message={emailError} />
          </div>
        </div>

        <div className="px-6 py-4 border-t border-border-default bg-surface-page flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="h-9 px-4 rounded-lg border border-border-default bg-surface-card text-xs font-semibold text-text-secondary hover:bg-surface-muted cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={isPending || !email.trim()}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {isPending && <Loader2 size={14} className="animate-spin" />}
            <span>Gửi lời mời (24h)</span>
          </button>
        </div>
      </form>
    </div>
  );
}
