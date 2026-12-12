"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRightLeft,
  Briefcase,
  Calendar,
  CalendarClock,
  ChevronRight,
  FileText,
  GraduationCap,
  Lock,
  Mail,
  Sparkles,
  UserCheck,
} from "lucide-react";
import type { ApplicationItem } from "@viecngon/types";
import { CompanyLogo } from "@/components/ui/CompanyLogo";
import { StatusBadge, getAiScoreTone } from "@/components/ui/StatusBadge";
import { formatDateVN, toSafeHttpUrl } from "@/lib/formatters";

interface CandidateApplicationCardProps {
  application: ApplicationItem;
  isOwner?: boolean;
  showOwnerBadge?: boolean;
  showInactiveJobBadge?: boolean;
  onOpenReassignModal?: (application: ApplicationItem) => void;
}

export default function CandidateApplicationCard({
  application,
  isOwner = false,
  showOwnerBadge = false,
  showInactiveJobBadge = false,
  onOpenReassignModal,
}: CandidateApplicationCardProps) {
  const isReadOnly = application.isOwnedByCurrentHr === false;
  const isNotGraduated = application.graduationStatus === "CHUA_TOT_NGHIEP";
  const isArchivedJob = application.isJobActive === false;

  return (
    <div className="p-5 hover:bg-surface-page/70 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div className="flex items-start gap-4 min-w-0 flex-1">
        <CompanyLogo
          src={application.avatarUrl}
          name={application.candidateName}
          size="md"
          shape="circle"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center flex-wrap gap-2">
            <Link
              href={`/applications/${application.applicationId}`}
              className="text-base font-bold text-text-primary hover:text-primary transition-colors truncate"
            >
              {application.candidateName}
            </Link>
            <StatusBadge status={application.status} type="application" />
            {typeof application.aiMatchScore === "number" && (
              <StatusBadge
                type="custom"
                tone={getAiScoreTone(application.aiMatchScore)}
                label={`AI ${application.aiMatchScore}%`}
                icon={<Sparkles size={12} />}
                className="tabular-nums"
              />
            )}
            {isNotGraduated && (
              <StatusBadge
                type="custom"
                tone="info"
                label="Chưa tốt nghiệp"
                icon={<GraduationCap size={12} />}
              />
            )}
            {application.todayInterview && (
              <StatusBadge
                type="custom"
                tone="primary"
                label={`${application.todayInterview.time} hôm nay • ${
                  application.todayInterview.isOnline ? "Google Meet" : "Trực tiếp"
                }`}
                icon={<CalendarClock size={12} />}
              />
            )}
            {application.identityCheck?.status === "MISMATCH" && (
              <StatusBadge
                type="custom"
                tone="warning"
                label="Cần xác minh danh tính"
                icon={<AlertTriangle size={12} />}
              />
            )}
            {showInactiveJobBadge && isArchivedJob && application.jobStatus && (
              <StatusBadge type="job" status={application.jobStatus} />
            )}
            {showOwnerBadge && application.ownerHrName && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                  isReadOnly
                    ? "bg-info-light text-info-text"
                    : "bg-primary-light text-primary"
                }`}
              >
                <UserCheck size={11} />
                Phụ trách: {isReadOnly ? application.ownerHrName : "Tôi"}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-1.5 text-sm text-text-secondary">
            <span className="inline-flex items-center gap-1.5 font-medium text-text-primary">
              <Briefcase size={14} className="text-primary shrink-0" />
              <span className="truncate">{application.jobTitle}</span>
            </span>

            {application.educationLabel && (
              <span className="inline-flex items-center gap-1.5 text-xs text-text-muted">
                <GraduationCap size={13} className="shrink-0" />
                <span className="truncate max-w-60">
                  {application.educationLabel}
                </span>
              </span>
            )}

            {application.contactEmail && (
              <span className="inline-flex items-center gap-1.5 text-xs text-text-muted">
                <Mail size={13} className="shrink-0" />
                <span className="truncate">{application.contactEmail}</span>
              </span>
            )}

            <span className="inline-flex items-center gap-1.5 text-xs text-text-muted tabular-nums">
              <Calendar size={13} className="shrink-0" />
              <span>Nộp ngày {formatDateVN(application.appliedAt)}</span>
            </span>
          </div>

          {application.skills && application.skills.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              {application.skills.slice(0, 3).map((skill) => (
                <span
                  key={skill}
                  className="px-2 py-0.5 rounded-md bg-surface-muted text-text-secondary text-[11px] font-medium border border-border-default"
                >
                  {skill}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Thao tác review nhanh (không sửa status trực tiếp tại danh sách) */}
      <div className="flex flex-wrap items-center gap-2 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-border-default">
        {(() => {
          const safeCvUrl = toSafeHttpUrl(application.cvUrl);
          return safeCvUrl ? (
            <a
              href={safeCvUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-text-primary bg-surface-muted hover:bg-surface-subtle border border-border-default rounded-lg transition-colors"
            >
              <FileText size={14} className="text-primary" />
              <span>Xem CV PDF</span>
            </a>
          ) : (
            <span className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-text-placeholder bg-surface-page border border-border-default rounded-lg">
              Chưa có CV PDF
            </span>
          );
        })()}

        {isReadOnly && (
          <>
            <span
              className="inline-flex items-center gap-1 h-9 px-3 text-xs font-semibold text-text-muted bg-surface-subtle border border-border-default rounded-lg"
              title={`Hồ sơ thuộc tin đang do ${application.ownerHrName || "HR khác"} phụ trách`}
            >
              <Lock size={13} />
              Chỉ đọc
            </span>
            {isOwner && onOpenReassignModal && (
              <button
                type="button"
                onClick={() => onOpenReassignModal(application)}
                className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-primary bg-primary-light hover:bg-primary/15 rounded-lg transition-colors cursor-pointer"
              >
                <ArrowRightLeft size={13} />
                Bàn giao tin
              </button>
            )}
          </>
        )}

        <Link
          href={`/applications/${application.applicationId}`}
          className="inline-flex items-center gap-1 h-9 px-3.5 text-xs font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg transition-colors"
        >
          <span>Chi tiết &amp; Xử lý</span>
          <ChevronRight size={14} />
        </Link>
      </div>
    </div>
  );
}
