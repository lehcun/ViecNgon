"use client";

import React, { useState } from "react";
import { ArrowRightLeft, Loader2, Shield, UserCheck, Users, X } from "lucide-react";
import {
  useCompanyHrMembers,
  useReassignEmployerJob,
} from "@/hooks/recruiter/useEmployerJobs";
import { ErrorState } from "@/components/ui/StateViews";

interface ReassignJobModalProps {
  isOpen: boolean;
  jobId: string;
  jobTitle: string;
  currentOwnerHrId?: string;
  currentOwnerHrName?: string;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function ReassignJobModal({
  isOpen,
  jobId,
  jobTitle,
  currentOwnerHrId,
  currentOwnerHrName,
  onClose,
  onSuccess,
}: ReassignJobModalProps) {
  const [selectedHrId, setSelectedHrId] = useState("");
  const {
    data: hrMembers = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useCompanyHrMembers(isOpen);
  const { mutate: reassignJob, isPending } = useReassignEmployerJob();

  if (!isOpen) return null;

  const isValidSelection =
    Boolean(selectedHrId) && selectedHrId !== currentOwnerHrId;

  const handleConfirm = () => {
    if (!isValidSelection || !jobId) return;
    reassignJob(
      { jobId, targetMaNTD: selectedHrId },
      {
        onSuccess: () => {
          onSuccess?.();
          onClose();
        },
      },
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reassign-job-modal-title"
    >
      <div className="bg-surface-card rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden border border-border-default animate-in zoom-in-95 duration-150">
        <div className="px-6 py-5 border-b border-border-default flex items-start justify-between gap-4 bg-surface-subtle/50">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-light text-primary flex items-center justify-center shrink-0">
              <ArrowRightLeft size={20} />
            </div>
            <div>
              <h3
                id="reassign-job-modal-title"
                className="text-base font-bold text-text-primary"
              >
                Chuyển người phụ trách tin tuyển dụng
              </h3>
              <p className="text-xs text-text-muted mt-0.5 line-clamp-1">
                {jobTitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            aria-label="Đóng hộp thoại bàn giao"
            className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-subtle transition-colors cursor-pointer disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[65vh] overflow-y-auto">
          {currentOwnerHrName && (
            <div className="px-3.5 py-2.5 rounded-xl bg-surface-page border border-border-default flex items-center justify-between gap-2 text-xs">
              <span className="text-text-muted">Người phụ trách hiện tại:</span>
              <span className="font-semibold text-text-primary inline-flex items-center gap-1.5">
                <UserCheck size={14} className="text-primary" />
                {currentOwnerHrName}
              </span>
            </div>
          )}

          {isLoading ? (
            <div className="space-y-2.5 animate-pulse">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl border border-border-default flex items-center justify-between gap-3"
                >
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-40 bg-surface-subtle rounded" />
                    <div className="h-3 w-52 bg-surface-muted rounded" />
                  </div>
                  <div className="h-5 w-24 bg-surface-subtle rounded-full" />
                </div>
              ))}
            </div>
          ) : isError ? (
            <ErrorState
              title="Không thể tải danh sách HR"
              message={
                error?.message || "Vui lòng thử tải lại danh sách thành viên."
              }
              onRetry={() => void refetch()}
            />
          ) : hrMembers.length === 0 ? (
            <div className="py-6 text-center text-sm text-text-muted">
              <Users size={28} className="mx-auto mb-2 text-text-subtle" />
              Chưa có thành viên HR nào khác trong công ty.
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-text-secondary">
                Chọn HR nhận quyền phụ trách (bao gồm xử lý toàn bộ CV thuộc tin này):
              </p>
              <div className="space-y-2">
                {hrMembers.map((member) => {
                  const isCurrentOwner = member.maNTD === currentOwnerHrId;
                  const isSelected = selectedHrId === member.maNTD;
                  const isOwnerMember = member.vaiTroTrongCongTy === "OWNER";

                  return (
                    <label
                      key={member.maNTD}
                      className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-all ${
                        isCurrentOwner
                          ? "bg-surface-page border-border-subtle opacity-60 cursor-not-allowed"
                          : isSelected
                            ? "bg-primary-light/50 border-primary ring-1 ring-primary cursor-pointer"
                            : "bg-surface-card border-border-default hover:border-border-strong cursor-pointer"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <input
                          type="radio"
                          name="targetMaNTD"
                          value={member.maNTD}
                          disabled={isCurrentOwner || isPending}
                          checked={isSelected}
                          onChange={() => setSelectedHrId(member.maNTD)}
                          className="accent-primary w-4 h-4 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-text-primary truncate">
                              {member.hoTen}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                isOwnerMember
                                  ? "bg-primary-light text-primary"
                                  : "bg-info-light text-info-text"
                              }`}
                            >
                              {isOwnerMember && <Shield size={10} />}
                              {isOwnerMember
                                ? "Quản trị viên công ty"
                                : "HR tuyển dụng"}
                            </span>
                          </div>
                          <p className="text-xs text-text-muted truncate mt-0.5">
                            {member.email}
                            {member.chucVu ? ` • ${member.chucVu}` : ""}
                          </p>
                        </div>
                      </div>

                      {isCurrentOwner && (
                        <span className="text-[11px] font-semibold text-text-muted bg-surface-subtle px-2 py-1 rounded-lg shrink-0">
                          Đang phụ trách
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-surface-subtle/60 border-t border-border-default flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="h-10 px-4 rounded-lg border border-border-default bg-surface-card text-sm font-semibold text-text-secondary hover:bg-surface-subtle transition-colors cursor-pointer disabled:opacity-50"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!isValidSelection || isPending}
            className="h-10 px-5 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isPending ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <ArrowRightLeft size={16} />
            )}
            <span>Xác nhận bàn giao</span>
          </button>
        </div>
      </div>
    </div>
  );
}
