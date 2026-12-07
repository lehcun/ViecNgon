"use client";

import React from "react";
import Link from "next/link";
import {
  Briefcase,
  Loader2,
  RotateCcw,
  Shield,
  Users,
  UserX,
} from "lucide-react";
import type { CompanyTeamMemberWorkload } from "@viecngon/types";
import {
  useReactivateTeamMember,
  useUpdateTeamMemberRole,
} from "@/hooks/employer/useEmployerTeamManagement";

interface TeamMemberRowActionsProps {
  member: CompanyTeamMemberWorkload;
  ownersCount: number;
  onRequestDeactivate: (member: CompanyTeamMemberWorkload) => void;
  onRequestTransferOwner: (member: CompanyTeamMemberWorkload) => void;
}

export function TeamMemberRowActions({
  member,
  ownersCount,
  onRequestDeactivate,
  onRequestTransferOwner,
}: TeamMemberRowActionsProps) {
  const { mutate: reactivate, isPending: isReactivating } =
    useReactivateTeamMember();
  const { mutate: updateRole, isPending: isUpdatingRole } =
    useUpdateTeamMemberRole();

  const hrQuery = `scope=company&ownerHrId=${encodeURIComponent(member.maNTD)}&ownerHrName=${encodeURIComponent(member.hoTen)}`;
  const jobsHref = member.isCurrentUser
    ? "/employer-jobs"
    : `/employer-jobs?${hrQuery}`;
  const appsHref = member.isCurrentUser
    ? "/applications"
    : `/applications?${hrQuery}`;

  const isSoleOwner =
    member.vaiTroTrongCongTy === "OWNER" &&
    member.accountStatus === "HOATDONG" &&
    ownersCount <= 1;
  const nextRole = member.vaiTroTrongCongTy === "OWNER" ? "RECRUITER" : "OWNER";

  return (
    <div className="inline-flex items-center justify-end gap-1.5">
      <Link
        href={jobsHref}
        aria-label="Xem tin"
        title="Xem tin tuyển dụng"
        className="w-8 h-8 inline-flex items-center justify-center rounded-lg bg-surface-muted text-text-secondary hover:text-text-primary hover:bg-surface-subtle border border-border-default transition-colors"
      >
        <Briefcase size={15} />
      </Link>
      <Link
        href={appsHref}
        aria-label="Ứng viên"
        title="Xem hồ sơ ứng viên"
        className="w-8 h-8 inline-flex items-center justify-center rounded-lg bg-primary-light text-primary hover:bg-primary/15 border border-primary-subtle transition-colors"
      >
        <Users size={15} />
      </Link>

      {!member.isCurrentUser && member.accountStatus !== "KHOA" && (
        <>
          <button
            type="button"
            disabled={isUpdatingRole || isSoleOwner}
            title={
              isSoleOwner
                ? "Không thể hạ cấp Owner duy nhất"
                : nextRole === "OWNER"
                  ? "Chuyển quyền Owner (bạn sẽ thành Recruiter)"
                  : "Hạ quyền xuống Recruiter"
            }
            aria-label={`Đổi vai trò ${member.hoTen}`}
            onClick={() => {
              if (nextRole === "OWNER") {
                onRequestTransferOwner(member);
                return;
              }
              updateRole({
                memberId: member.maNTD,
                payload: { vaiTroTrongCongTy: "RECRUITER" },
              });
            }}
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-border-default bg-surface-card hover:bg-surface-subtle text-ai disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            {isUpdatingRole ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Shield size={14} />
            )}
          </button>

          <button
            type="button"
            disabled={isSoleOwner}
            title={
              isSoleOwner
                ? "Cần ít nhất 1 Owner hoạt động"
                : "Vô hiệu hóa & chuyển giao tin"
            }
            aria-label={`Vô hiệu hóa ${member.hoTen}`}
            onClick={() => onRequestDeactivate(member)}
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-danger-border bg-danger-soft hover:bg-danger-light text-danger-text disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <UserX size={14} />
          </button>
        </>
      )}

      {!member.isCurrentUser && member.accountStatus === "KHOA" && (
        <button
          type="button"
          disabled={isReactivating}
          title="Kích hoạt lại tài khoản HR"
          aria-label={`Kích hoạt lại ${member.hoTen}`}
          onClick={() => reactivate(member.maNTD)}
          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-success-border bg-success-soft hover:bg-success-light text-success-text text-xs font-semibold cursor-pointer disabled:opacity-50"
        >
          {isReactivating ? (
            <Loader2 size={13} className="animate-spin" />
          ) : (
            <RotateCcw size={13} />
          )}
          <span>Mở lại</span>
        </button>
      )}
    </div>
  );
}
