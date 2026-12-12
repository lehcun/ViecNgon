"use client";

import React from "react";
import { AlertTriangle, Crown, Loader2, X } from "lucide-react";
import type { CompanyTeamMemberWorkload } from "@viecngon/types";
import { useUpdateTeamMemberRole } from "@/hooks/employer/useEmployerTeamManagement";

interface TransferOwnerModalProps {
  member: CompanyTeamMemberWorkload | null;
  onClose: () => void;
}

export function TransferOwnerModal({
  member,
  onClose,
}: TransferOwnerModalProps) {
  const { mutate: updateRole, isPending } = useUpdateTeamMemberRole();

  if (!member) return null;

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    updateRole(
      {
        memberId: member.maNTD,
        payload: { vaiTroTrongCongTy: "OWNER" },
      },
      { onSuccess: () => onClose() },
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Xác nhận chuyển quyền Owner doanh nghiệp"
    >
      <div
        className="fixed inset-0"
        onClick={() => {
          if (!isPending) onClose();
        }}
        aria-hidden="true"
      />
      <form
        onSubmit={handleConfirm}
        className="relative z-10 w-full max-w-md bg-surface-card border border-border-default rounded-2xl shadow-xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-border-default flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-warning-light text-warning-text flex items-center justify-center">
              <Crown size={16} />
            </span>
            <h3 className="text-base font-bold text-text-primary">
              Chuyển quyền Owner doanh nghiệp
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
          <div className="rounded-xl bg-surface-page border border-border-default p-3.5 text-xs">
            <p className="text-text-muted">Người nhận quyền Owner mới</p>
            <p className="font-bold text-text-primary text-sm mt-0.5">
              {member.hoTen}
            </p>
            <p className="text-text-muted">{member.email}</p>
          </div>

          <div className="rounded-xl border border-warning-border bg-warning-light p-3.5 flex items-start gap-2.5 text-xs text-warning-text leading-relaxed">
            <AlertTriangle size={16} className="shrink-0 mt-0.5" />
            <span>
              Mỗi doanh nghiệp chỉ có <strong>duy nhất 1 Owner</strong>. Sau khi
              xác nhận, <strong>{member.hoTen}</strong> sẽ trở thành Owner và
              tài khoản của bạn sẽ tự động chuyển về vai trò{" "}
              <strong>Recruiter</strong>.
            </span>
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
            disabled={isPending}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {isPending && <Loader2 size={14} className="animate-spin" />}
            <span>Xác nhận chuyển quyền</span>
          </button>
        </div>
      </form>
    </div>
  );
}
