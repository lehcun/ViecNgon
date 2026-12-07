"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, UserPlus, Users } from "lucide-react";
import type { TeamSeatQuota } from "@viecngon/types";

interface TeamSeatQuotaBannerProps {
  quota: TeamSeatQuota;
  onOpenInvite: () => void;
}

export function TeamSeatQuotaBanner({
  quota,
  onOpenInvite,
}: TeamSeatQuotaBannerProps) {
  const isFull = !quota.canInviteMore;

  return (
    <div className="bg-surface-card border border-border-default rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
      <div className="flex items-start gap-3">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            isFull
              ? "bg-warning-light text-warning-text"
              : "bg-primary-light text-primary"
          }`}
        >
          <Users size={19} />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-text-primary">
              Giới hạn tài khoản HR: {quota.usedSeats}/{quota.maxSeats} ghế
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-surface-subtle text-text-secondary border border-border-default">
              Gói {quota.tierName}
            </span>
          </div>
          <p className="text-xs text-text-muted mt-1">
            Đang dùng: <strong>{quota.activeMembers}</strong> HR hoạt động
            {quota.pendingInvites > 0
              ? ` · ${quota.pendingInvites} lời mời đang chờ xác nhận`
              : ""}
            .{" "}
            {isFull
              ? "Đã hết lượt mời HR của gói hiện tại — nâng cấp gói Tiêu Chuẩn (2 HR), VIP (3 HR) hoặc Kim Cương (5 HR)."
              : "Bạn có thể mời thêm chuyên viên tuyển dụng qua email (hạn 24 giờ)."}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {isFull && (
          <Link
            href="/pricing"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-primary/30 bg-primary-light hover:bg-primary/15 text-primary text-xs font-semibold transition-colors"
          >
            <span>Nâng cấp gói</span>
            <ArrowUpRight size={14} />
          </Link>
        )}
        <button
          type="button"
          disabled={isFull}
          onClick={onOpenInvite}
          className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <UserPlus size={15} />
          <span>Mời HR qua Email</span>
        </button>
      </div>
    </div>
  );
}
