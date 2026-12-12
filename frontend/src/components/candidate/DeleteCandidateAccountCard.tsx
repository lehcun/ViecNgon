"use client";

import React, { useState } from "react";
import { AlertTriangle, Loader2, ShieldAlert, Trash2, X } from "lucide-react";
import { useDeleteCandidateAccount } from "@/hooks/candidate/useDeleteCandidateAccount";

interface DeleteCandidateAccountCardProps {
  isGoogleAccount: boolean;
}

export function DeleteCandidateAccountCard({
  isGoogleAccount,
}: DeleteCandidateAccountCardProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPhrase, setConfirmPhrase] = useState("");
  const [reason, setReason] = useState("");
  const { mutate: deleteAccount, isPending } = useDeleteCandidateAccount();

  const canSubmit = isGoogleAccount
    ? confirmPhrase.trim().toUpperCase() === "XOA TAI KHOAN"
    : password.length > 0;

  const closeModal = () => {
    if (isPending) return;
    setPassword("");
    setConfirmPhrase("");
    setReason("");
    setIsOpen(false);
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || isPending) return;
    deleteAccount({
      ...(isGoogleAccount ? { confirmPhrase } : { password }),
      reason: reason.trim() || undefined,
    });
  };

  return (
    <>
      <section className="bg-surface-card rounded-xl border border-danger-border p-6 sm:p-7 shadow-xs space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-danger-soft text-danger-text flex items-center justify-center shrink-0">
            <ShieldAlert size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold text-danger-text">
              Xóa tài khoản &amp; Dữ liệu cá nhân (NĐ 13/2023/NĐ-CP)
            </h2>
            <p className="text-sm text-text-secondary mt-1 leading-relaxed">
              Thao tác này sẽ xóa toàn bộ tệp CV PDF, hồ sơ kinh nghiệm/học vấn,
              danh sách việc làm đã lưu, công ty theo dõi và ẩn danh hóa ngay
              lập tức dữ liệu định danh cá nhân của bạn trên ViecNgon.
            </p>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-danger-border bg-danger-soft hover:bg-danger-light text-danger-text text-sm font-semibold transition-colors cursor-pointer"
          >
            <Trash2 size={15} />
            <span>Yêu cầu xóa tài khoản</span>
          </button>
        </div>
      </section>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Xác nhận xóa tài khoản và dữ liệu cá nhân"
        >
          <div
            className="fixed inset-0"
            onClick={closeModal}
            aria-hidden="true"
          />
          <form
            onSubmit={handleConfirm}
            className="relative z-10 w-full max-w-md bg-surface-card border border-border-default rounded-2xl shadow-xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-border-default flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-danger-soft text-danger-text flex items-center justify-center">
                  <AlertTriangle size={16} />
                </span>
                <h3 className="text-base font-bold text-text-primary">
                  Xác nhận xóa vĩnh viễn tài khoản
                </h3>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={isPending}
                aria-label="Đóng hộp thoại"
                className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-muted"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="rounded-xl border border-danger-border bg-danger-soft p-3.5 text-xs text-danger-text leading-relaxed">
                <strong>Cảnh báo:</strong> Tài khoản sau khi xóa không thể khôi
                phục. Toàn bộ CV và thông tin cá nhân sẽ bị gỡ bỏ vĩnh viễn.
              </div>

              {isGoogleAccount ? (
                <div>
                  <label
                    htmlFor="delete-confirm-phrase"
                    className="block text-xs font-semibold text-text-primary mb-1.5"
                  >
                    Nhập chính xác <strong>XOA TAI KHOAN</strong> để xác nhận{" "}
                    <span className="text-danger">*</span>
                  </label>
                  <input
                    id="delete-confirm-phrase"
                    type="text"
                    required
                    value={confirmPhrase}
                    onChange={(e) => setConfirmPhrase(e.target.value)}
                    placeholder="XOA TAI KHOAN"
                    className="w-full h-10 px-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-danger"
                  />
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="delete-account-password"
                    className="block text-xs font-semibold text-text-primary mb-1.5"
                  >
                    Nhập mật khẩu hiện tại để xác nhận{" "}
                    <span className="text-danger">*</span>
                  </label>
                  <input
                    id="delete-account-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mật khẩu đăng nhập hiện tại"
                    className="w-full h-10 px-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-danger"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="delete-account-reason"
                  className="block text-xs font-semibold text-text-primary mb-1.5"
                >
                  Lý do rời ViecNgon (tùy chọn)
                </label>
                <textarea
                  id="delete-account-reason"
                  rows={2}
                  maxLength={300}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="VD: Đã tìm được việc làm mới..."
                  className="w-full rounded-lg border border-border-default bg-surface-card p-2.5 text-xs text-text-primary focus:outline-none focus:border-primary resize-none"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-border-default bg-surface-page flex justify-end gap-2.5">
              <button
                type="button"
                onClick={closeModal}
                disabled={isPending}
                className="h-9 px-4 rounded-lg border border-border-default bg-surface-card text-xs font-semibold text-text-secondary hover:bg-surface-muted cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={!canSubmit || isPending}
                className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-danger hover:bg-danger-hover text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {isPending && <Loader2 size={14} className="animate-spin" />}
                <span>Xóa vĩnh viễn tài khoản</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
