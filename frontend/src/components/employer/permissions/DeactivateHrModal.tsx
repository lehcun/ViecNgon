"use client";

import React, { useState } from "react";
import { AlertTriangle, Loader2, UserX, X } from "lucide-react";
import type { CompanyTeamMemberWorkload } from "@viecngon/types";
import { useDeactivateTeamMember } from "@/hooks/employer/useEmployerTeamManagement";

interface DeactivateHrModalProps {
  member: CompanyTeamMemberWorkload | null;
  handoverCandidates: CompanyTeamMemberWorkload[];
  onClose: () => void;
}

export function DeactivateHrModal({
  member,
  handoverCandidates,
  onClose,
}: DeactivateHrModalProps) {
  const needsHandover = Boolean(member && member.totalJobsCount > 0);
  const [handoverToNtdId, setHandoverToNtdId] = useState(
    handoverCandidates[0]?.maNTD ?? "",
  );
  const [reason, setReason] = useState("");
  const { mutate: deactivateMember, isPending } = useDeactivateTeamMember();

  if (!member) return null;

  const canSubmit =
    !isPending && (!needsHandover || Boolean(handoverToNtdId.trim()));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    deactivateMember(
      {
        memberId: member.maNTD,
        payload: {
          ...(needsHandover ? { handoverToNtdId } : {}),
          reason: reason.trim() || undefined,
        },
      },
      { onSuccess: () => onClose() },
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Vô hiệu hóa nhân sự và chuyển giao công việc"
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
        className="relative z-10 w-full max-w-md bg-surface-card border border-border-default rounded-2xl shadow-xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-border-default flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-danger-soft text-danger-text flex items-center justify-center">
              <UserX size={16} />
            </span>
            <h3 className="text-base font-bold text-text-primary">
              Vô hiệu hóa nhân sự HR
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
            <p className="font-bold text-text-primary text-sm">{member.hoTen}</p>
            <p className="text-text-muted mt-0.5">{member.email}</p>
          </div>

          {needsHandover && (
            <div className="rounded-xl border border-warning-border bg-warning-light p-3.5 space-y-2.5">
              <div className="flex items-start gap-2 text-xs text-warning-text">
                <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                <span>
                  Nhân sự này đang phụ trách{" "}
                  <strong>{member.totalJobsCount} tin tuyển dụng</strong>. Bắt
                  buộc chọn người nhận chuyển giao toàn bộ tin (kèm CV &amp; lịch
                  phỏng vấn) trước khi khóa tài khoản.
                </span>
              </div>

              <div>
                <label
                  htmlFor="handover-target"
                  className="block text-xs font-semibold text-text-primary mb-1"
                >
                  Chuyển giao công việc cho <span className="text-danger">*</span>
                </label>
                <select
                  id="handover-target"
                  required
                  value={handoverToNtdId}
                  onChange={(e) => setHandoverToNtdId(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-border-default bg-surface-card text-xs font-medium text-text-primary focus:outline-none focus:border-primary"
                >
                  {handoverCandidates.length === 0 ? (
                    <option value="">
                      Không còn nhân sự hoạt động khác để nhận
                    </option>
                  ) : (
                    handoverCandidates.map((cand) => (
                      <option key={cand.maNTD} value={cand.maNTD}>
                        {cand.hoTen} ({cand.vaiTroTrongCongTy})
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="deactivate-reason"
              className="block text-xs font-semibold text-text-primary mb-1"
            >
              Lý do vô hiệu hóa (tùy chọn)
            </label>
            <textarea
              id="deactivate-reason"
              rows={2}
              maxLength={255}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="VD: Nhân sự đã nghỉ việc từ ngày..."
              className="w-full rounded-lg border border-border-default bg-surface-card p-2.5 text-xs text-text-primary focus:outline-none focus:border-primary resize-none"
            />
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
            disabled={!canSubmit}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-danger hover:bg-danger-hover text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            {isPending && <Loader2 size={14} className="animate-spin" />}
            <span>
              {needsHandover
                ? "Chuyển giao & Vô hiệu hóa"
                : "Xác nhận vô hiệu hóa"}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
