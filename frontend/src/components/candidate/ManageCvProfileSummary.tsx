"use client";

import React from "react";
import Link from "next/link";
import { Edit3, AlertCircle } from "lucide-react";
import type { CandidateProfileResponse } from "@viecngon/types";

export function ManageCvSkeleton() {
  return (
    <div className="w-full flex flex-col gap-6 animate-pulse">
      <div className="bg-surface-card rounded-xl border border-border-default p-6 sm:p-7 space-y-5">
        <div className="h-7 w-40 rounded bg-surface-muted" />
        <div className="h-5 w-3/4 rounded bg-surface-muted" />
        <div className="rounded-xl border border-border-default overflow-hidden">
          <div className="p-6 space-y-5">
            <div className="h-5 w-28 rounded bg-surface-muted" />
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-11 rounded-md bg-surface-muted shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="h-4 w-56 rounded bg-surface-muted" />
                <div className="h-3.5 w-40 rounded bg-surface-muted" />
              </div>
            </div>
            <div className="border-t border-dashed border-border-default" />
            <div className="h-10 w-36 rounded-lg bg-surface-muted" />
          </div>
          <div className="bg-surface-subtle border-t border-border-subtle px-6 py-4 space-y-2">
            <div className="h-5 w-44 rounded bg-surface-muted" />
            <div className="h-4 w-2/3 rounded bg-surface-muted" />
          </div>
        </div>
      </div>
      <div className="h-48 bg-surface-card rounded-xl border border-border-default" />
    </div>
  );
}

function ProfileFieldRow({
  label,
  value,
  isLast = false,
}: {
  label: string;
  value?: string | null;
  isLast?: boolean;
}) {
  return (
    <div
      className={`grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-1 sm:gap-4 ${
        isLast ? "pb-1" : "border-b border-border-subtle pb-4"
      }`}
    >
      <span className="text-sm text-text-muted font-medium">{label}</span>
      <span className="text-sm font-semibold text-text-main">
        {value || (
          <span className="inline-flex items-center gap-1 text-sm font-medium text-warning-text">
            <AlertCircle size={15} /> Chưa cập nhật
          </span>
        )}
      </span>
    </div>
  );
}

export function ManageCvProfileSummary({
  candidateProfile,
  fallbackPhone,
}: {
  candidateProfile?: CandidateProfileResponse;
  fallbackPhone?: string | null;
}) {
  return (
    <>
      <section className="bg-surface-card rounded-xl border border-border-default shadow-xs p-6 sm:p-7">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-text-main">Thông tin cơ bản</h2>
          <Link
            href="/cv-profile"
            className="text-primary hover:bg-primary-light p-2 rounded-lg transition-colors"
            title="Chỉnh sửa trong Hồ sơ ViecNgon"
          >
            <Edit3 size={18} />
          </Link>
        </div>

        <div className="flex flex-col gap-4">
          <ProfileFieldRow
            label="Họ và tên"
            value={
              candidateProfile?.candidateName ||
              candidateProfile?.account?.userName
            }
          />
          <ProfileFieldRow
            label="Số điện thoại"
            value={candidateProfile?.account?.phoneNumber || fallbackPhone}
          />
          <ProfileFieldRow
            label="Địa chỉ hiện tại"
            value={candidateProfile?.address}
            isLast
          />
        </div>
      </section>

      <section className="bg-surface-card rounded-xl border border-border-default shadow-xs p-6 sm:p-7">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-text-main">Thông tin chung</h2>
          <Link
            href="/cv-profile"
            className="text-primary hover:bg-primary-light p-2 rounded-lg transition-colors"
            title="Chỉnh sửa trong Hồ sơ ViecNgon"
          >
            <Edit3 size={18} />
          </Link>
        </div>

        <div className="flex flex-col gap-4">
          <ProfileFieldRow
            label="Tổng số năm kinh nghiệm"
            value={
              candidateProfile?.yearsOfExperience !== null &&
              candidateProfile?.yearsOfExperience !== undefined
                ? `${candidateProfile.yearsOfExperience} năm`
                : null
            }
          />
          <ProfileFieldRow
            label="Chuyên môn chính"
            value={candidateProfile?.profession}
            isLast
          />
        </div>
      </section>
    </>
  );
}
