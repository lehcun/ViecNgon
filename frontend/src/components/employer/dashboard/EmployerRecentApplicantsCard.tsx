"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Users } from "lucide-react";
import type { DashboardRecentApplicantItem } from "@viecngon/types";
import { formatRelativeTimeVN } from "@/lib/formatters";
import { getAiScoreTone, StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/StateViews";

interface EmployerRecentApplicantsCardProps {
  applicants: DashboardRecentApplicantItem[];
}

export function EmployerRecentApplicantsCard({
  applicants,
}: EmployerRecentApplicantsCardProps) {
  return (
    <div className="xl:col-span-1 bg-surface-card rounded-xl border border-border-default overflow-hidden flex flex-col">
      <div className="p-5 border-b border-border-default flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-text-primary">
          Ứng viên mới nhất
        </h2>
        <Link
          href="/applications"
          className="text-sm font-semibold text-primary hover:text-primary-hover hover:underline"
        >
          Xem tất cả
        </Link>
      </div>

      <div className="divide-y divide-border-default flex-1">
        {applicants.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Users size={22} />}
              title="Chưa có ứng viên mới"
              description="Hồ sơ ứng viên nộp vào các tin tuyển dụng sẽ hiển thị tại đây."
            />
          </div>
        ) : (
          applicants.map((applicant) => (
            <Link
              key={applicant.applicationId}
              href={`/applications/${applicant.applicationId}`}
              className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-surface-muted/60 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                {applicant.avatarUrl ? (
                  <Image
                    src={applicant.avatarUrl}
                    alt={applicant.candidateName}
                    width={40}
                    height={40}
                    unoptimized
                    className="w-10 h-10 rounded-full object-cover shrink-0 border border-border-default"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-primary-light text-primary flex items-center justify-center font-bold text-sm shrink-0 uppercase border border-primary-subtle">
                    {applicant.candidateName.charAt(0)}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-text-primary text-sm truncate">
                    {applicant.candidateName}
                  </h3>
                  <p className="text-xs text-text-secondary truncate mt-0.5">
                    {applicant.jobTitle}
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-end gap-1 shrink-0">
                {applicant.aiMatchScore !== null && (
                  <StatusBadge
                    type="custom"
                    tone={getAiScoreTone(applicant.aiMatchScore)}
                    label={`AI ${applicant.aiMatchScore}%`}
                    className="tabular-nums"
                  />
                )}
                <span className="text-[11px] text-text-muted tabular-nums">
                  {formatRelativeTimeVN(applicant.appliedAt)}
                </span>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
