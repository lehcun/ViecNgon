"use client";

import React from "react";
import Link from "next/link";
import { Loader2, Lock } from "lucide-react";
import toast from "react-hot-toast";
import { useCandidateProfile } from "@/hooks/candidate/useCandidateProfile";
import { useUpdateCandidateProfile } from "@/hooks/candidate/useUpdateCandidateProfile";
import {
  calculateProfileCompletion,
  MIN_PROFILE_COMPLETION_FOR_CV,
} from "@/lib/candidate-completion";
import { cn } from "@/lib/utils";

interface OpenToWorkToggleProps {
  variant?: "compact" | "full";
}

export function OpenToWorkToggle({ variant = "compact" }: OpenToWorkToggleProps) {
  const { candidateProfile, isLoading } = useCandidateProfile();
  const { updateCandidateProfile, isPending } = useUpdateCandidateProfile();

  const completion = calculateProfileCompletion(candidateProfile);
  const isEnabled = Boolean(candidateProfile?.openToWork);
  const canTurnOn = completion >= MIN_PROFILE_COMPLETION_FOR_CV;
  const isDisabled = isLoading || isPending || (!isEnabled && !canTurnOn);

  const handleToggle = () => {
    if (isDisabled) return;
    const nextStatus = isEnabled ? "OFF" : "ON";
    updateCandidateProfile(
      { trangThaiPortfolio: nextStatus },
      {
        onSuccess: () => {
          toast.success(
            nextStatus === "ON"
              ? "Đã bật chế độ cho phép Nhà tuyển dụng tìm CV!"
              : "Đã tắt chế độ cho phép Nhà tuyển dụng tìm CV.",
          );
        },
        onError: (err) => {
          toast.error(err.message || "Không thể cập nhật trạng thái tìm CV");
        },
      },
    );
  };

  if (variant === "full") {
    return (
      <div className="flex flex-col md:flex-row items-start justify-between gap-6">
        <div className="space-y-1.5 max-w-xl">
          <p className="text-sm text-text-secondary leading-relaxed">
            Cho phép các nhà tuyển dụng tìm thấy CV của bạn trên ViecNgon và
            liên hệ trao đổi cơ hội việc làm phù hợp.
          </p>
          {!isEnabled && !canTurnOn && !isLoading && (
            <p className="text-xs font-medium text-warning-text flex items-center gap-1.5">
              <Lock size={13} className="shrink-0" />
              <span>
                Hồ sơ hiện đạt {completion}% (cần tối thiểu{" "}
                {MIN_PROFILE_COMPLETION_FOR_CV}% để bật).{" "}
                <Link href="/cv-profile" className="text-primary underline">
                  Hoàn thiện ngay
                </Link>
              </span>
            </p>
          )}
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={isEnabled}
          aria-label="Cho phép NTD tìm CV"
          disabled={isDisabled}
          onClick={handleToggle}
          className={cn(
            "flex items-center gap-3 shrink-0 focus:outline-none",
            isDisabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer",
          )}
        >
          <div
            className={cn(
              "w-12 h-6 rounded-full transition-colors relative flex items-center",
              isEnabled
                ? "bg-primary"
                : "bg-surface-subtle border border-border-default",
            )}
          >
            <div
              className={cn(
                "absolute w-4 h-4 rounded-full bg-white shadow-xs transition-all duration-300",
                isEnabled ? "left-[26px]" : "left-1",
              )}
            />
          </div>
          <span className="text-sm font-semibold text-text-primary min-w-10 text-left inline-flex items-center gap-1">
            {isPending ? (
              <Loader2 size={14} className="animate-spin" />
            ) : isEnabled ? (
              "Bật"
            ) : (
              "Tắt"
            )}
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="bg-surface-subtle p-3 rounded-lg border border-border-subtle space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-text-secondary">
          Cho phép NTD tìm CV
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={isEnabled}
          aria-label="Cho phép NTD tìm CV"
          disabled={isDisabled}
          onClick={handleToggle}
          className={cn(
            "flex items-center gap-2 shrink-0 text-xs font-semibold",
            isDisabled
              ? "text-text-muted opacity-60 cursor-not-allowed"
              : "text-primary cursor-pointer",
          )}
        >
          {isPending && <Loader2 size={13} className="animate-spin" />}
          <span
            className={cn(
              "w-9 h-5 rounded-full relative inline-flex items-center transition-colors",
              isEnabled
                ? "bg-primary"
                : "bg-surface-card border border-border-strong",
            )}
          >
            <span
              className={cn(
                "w-3.5 h-3.5 rounded-full bg-white shadow-2xs transition-transform",
                isEnabled ? "translate-x-4.5" : "translate-x-0.5",
              )}
            />
          </span>
        </button>
      </div>

      {!isEnabled && !canTurnOn && !isLoading && (
        <p className="text-[11px] text-warning-text font-medium flex items-center gap-1">
          <Lock size={11} className="shrink-0" />
          <span>Cần hồ sơ &ge; 70% ({completion}%)</span>
        </p>
      )}
    </div>
  );
}
