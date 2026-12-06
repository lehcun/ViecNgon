"use client";

import React, { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ChevronLeft,
  Mail,
  Phone,
  MapPin,
  FileText,
  Briefcase,
  GraduationCap,
  Calendar,
  CalendarClock,
  CheckCircle2,
  XCircle,
  UserCheck,
  ExternalLink,
  ArrowRightLeft,
  Lock,
  Video,
  Copy,
} from "lucide-react";
import toast from "react-hot-toast";
import { useApplicationDetail } from "@/hooks/recruiter/useApplicationDetail";
import { useRecruiterProfile } from "@/hooks/recruiter/useRecruiterProfile";
import { useUpdateApplicationStatus } from "@/hooks/recruiter/useUpdateApplicationStatus";
import SendEmailModal from "@/components/employer/SendEmailModel";
import ScheduleInterviewModal from "@/components/employer/ScheduleInterviewModal";
import StatusDecisionModal, {
  type DecisionTargetStatus,
} from "@/components/employer/StatusDecisionModal";
import ReassignJobModal from "@/components/employer/jobs/ReassignJobModal";
import AiCandidateScreeningCard from "@/components/employer/AiCandidateScreeningCard";
import CvIdentityVerificationCard from "@/components/employer/applications/CvIdentityVerificationCard";
import CandidateEvaluationCard from "@/components/employer/CandidateEvaluationCard";
import { CompanyLogo } from "@/components/ui/CompanyLogo";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Button } from "@/components/ui/Button";
import { DetailPaneSkeleton, ErrorState } from "@/components/ui/StateViews";
import {
  canTransitionApplicationStatus,
  getDisabledReason,
} from "@/lib/application-status";
import { formatDateVN, sanitizeRichHtml } from "@/lib/formatters";

const EVALUABLE_APPLICATION_STATUSES = new Set([
  "PHONG_VAN",
  "DUOC_NHAN",
  "BI_LOAI",
]);

export default function ApplicationDetailPage() {
  const params = useParams();
  const maDon = Array.isArray(params.id)
    ? params.id[0]
    : (params.id as string);

  const {
    data: application,
    isLoading,
    isError,
    refetch,
  } = useApplicationDetail(maDon);
  const { mutate: updateStatus, isPending: isUpdatingStatus } =
    useUpdateApplicationStatus();
  const { recruiterProfile } = useRecruiterProfile();
  const isOwner = recruiterProfile?.companyRole === "OWNER";

  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isReassignModalOpen, setIsReassignModalOpen] = useState(false);
  const [decisionTarget, setDecisionTarget] =
    useState<DecisionTargetStatus | null>(null);

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto p-6 md:p-8 pb-12 space-y-6">
        <div className="h-5 w-48 bg-surface-subtle rounded animate-pulse" />
        <DetailPaneSkeleton />
      </div>
    );
  }

  if (isError || !application) {
    return (
      <div className="max-w-6xl mx-auto p-6 md:p-8">
        <div className="bg-surface-card border border-border-default rounded-xl p-6">
          <ErrorState
            title="Không tìm thấy hồ sơ ứng tuyển"
            message="Hồ sơ có thể đã bị xóa hoặc bạn không có quyền truy cập."
            onRetry={() => refetch()}
          />
          <div className="text-center mt-4">
            <Link
              href="/applications"
              className="text-sm font-semibold text-primary hover:underline"
            >
              Quay lại danh sách ứng viên
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleUpdateStatus = (newStatus: string) => {
    updateStatus({ maDon: application.applicationId, status: newStatus });
  };

  const isReadOnly = application.isOwnedByCurrentHr === false;
  const readOnlyReason = `Hồ sơ thuộc tin do ${application.ownerHrName || "HR khác"} phụ trách`;

  const canMarkReviewing =
    !isReadOnly &&
    canTransitionApplicationStatus(application.status, "DANG_XEM_XET");
  const canScheduleInterview =
    !isReadOnly &&
    canTransitionApplicationStatus(application.status, "PHONG_VAN");
  const canMarkHired =
    !isReadOnly &&
    canTransitionApplicationStatus(application.status, "DUOC_NHAN");
  const canMarkRejected =
    !isReadOnly && canTransitionApplicationStatus(application.status, "BI_LOAI");

  return (
    <div className="max-w-7xl mx-auto p-6 md:p-8 pb-14 space-y-6">
      {/* Breadcrumb Back */}
      <div>
        <Link
          href="/applications"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-text-muted hover:text-primary transition-colors"
        >
          <ChevronLeft size={16} />
          <span>Quay lại danh sách ứng viên</span>
        </Link>
      </div>

      {/* Chế độ Chỉ đọc khi Owner xem hồ sơ của HR khác */}
      {isReadOnly && (
        <div className="p-4 rounded-xl bg-warning-soft border border-warning-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Lock size={18} className="text-warning-text shrink-0 mt-0.5" />
            <div className="text-xs text-warning-text leading-relaxed">
              <strong>Chế độ Chỉ đọc:</strong> Hồ sơ này thuộc tin tuyển dụng{" "}
              <strong>{application.jobTitle}</strong> hiện đang do{" "}
              <strong>{application.ownerHrName || "HR khác"}</strong> phụ trách. Các thao tác đổi trạng thái, gửi email, đặt lịch và đánh giá đã được khóa để tránh xung đột.
            </div>
          </div>
          {isOwner && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsReassignModalOpen(true)}
              className="shrink-0"
            >
              <ArrowRightLeft size={14} />
              Chuyển người phụ trách
            </Button>
          )}
        </div>
      )}

      {/* Header Hồ sơ Ứng viên */}
      <div className="bg-surface-card border border-border-default rounded-xl p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-start gap-4 min-w-0">
          <CompanyLogo
            src={application.avatarUrl}
            name={application.candidateName}
            size="lg"
            shape="circle"
          />
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-text-primary">
                {application.candidateName}
              </h1>
              <StatusBadge status={application.status} type="application" />
            </div>

            <p className="text-sm font-semibold text-primary">
              {application.profession || "Ứng viên IT"}
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Briefcase size={14} className="text-text-secondary" />
                Vị trí ứng tuyển:{" "}
                <strong className="text-text-primary">
                  {application.jobTitle}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar size={14} className="text-text-secondary" />
                Nộp ngày {formatDateVN(application.appliedAt)}
              </span>
            </div>
          </div>
        </div>

        {/* Action Cluster */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {application.cvUrl && (
            <a
              href={application.cvUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 h-10 px-4 text-sm font-semibold text-text-primary bg-surface-muted hover:bg-surface-subtle border border-border-default rounded-lg transition-colors"
            >
              <FileText size={16} className="text-primary" />
              <span>Xem CV PDF</span>
              <ExternalLink size={13} className="text-text-muted" />
            </a>
          )}

          <Button
            variant="secondary"
            size="md"
            disabled={isReadOnly}
            title={isReadOnly ? readOnlyReason : undefined}
            onClick={() => setIsEmailModalOpen(true)}
          >
            <Mail size={16} />
            Gửi Email
          </Button>

          <Button
            variant="primary"
            size="md"
            disabled={!canScheduleInterview}
            title={
              isReadOnly
                ? readOnlyReason
                : getDisabledReason(application.status, "PHONG_VAN")
            }
            onClick={() => setIsScheduleModalOpen(true)}
          >
            <CalendarClock size={16} />
            Mời phỏng vấn
          </Button>
        </div>
      </div>

      {/* Thanh chuyển trạng thái nhanh */}
      <div className="bg-surface-card border border-border-default rounded-xl px-5 py-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <span className="text-sm font-semibold text-text-primary">
          Cập nhật nhanh trạng thái tuyển dụng:
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={isUpdatingStatus || !canMarkReviewing}
            title={getDisabledReason(application.status, "DANG_XEM_XET")}
            onClick={() => handleUpdateStatus("DANG_XEM_XET")}
          >
            <UserCheck size={14} />
            Đánh dấu đang xem xét
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={isUpdatingStatus || !canMarkHired}
            title={getDisabledReason(application.status, "DUOC_NHAN")}
            onClick={() => setDecisionTarget("DUOC_NHAN")}
            className="text-success-text border-success-border hover:bg-success-light"
          >
            <CheckCircle2 size={14} />
            Đánh dấu trúng tuyển
          </Button>
          <Button
            variant="danger"
            size="sm"
            disabled={isUpdatingStatus || !canMarkRejected}
            title={getDisabledReason(application.status, "BI_LOAI")}
            onClick={() => setDecisionTarget("BI_LOAI")}
          >
            <XCircle size={14} />
            Chưa phù hợp
          </Button>
        </div>
      </div>

      {/* Reference Check Identity Warning */}
      <CvIdentityVerificationCard identityCheck={application.identityCheck} />

      {/* AI Screening Block */}
      <AiCandidateScreeningCard
        applicationId={application.applicationId}
        readOnly={isReadOnly}
      />

      {/* Chỉ mở khóa Đánh giá ứng viên khi đã đạt trạng thái Phỏng vấn / Trúng tuyển / Chưa phù hợp */}
      {EVALUABLE_APPLICATION_STATUSES.has(application.status) && (
        <CandidateEvaluationCard
          applicationId={application.applicationId}
          candidateName={application.candidateName}
          jobTitle={application.jobTitle}
          readOnly={isReadOnly}
        />
      )}

      {/* Lịch phỏng vấn đã đặt */}
      {application.interviews && application.interviews.length > 0 && (
        <div className="bg-surface-card border border-border-default rounded-xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border-default">
            <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
              <CalendarClock size={18} className="text-primary" />
              Lịch phỏng vấn ({application.interviews.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {application.interviews.map((iv) => {
              const dt = iv.scheduledAt ? new Date(iv.scheduledAt) : null;
              const timeText =
                dt && !Number.isNaN(dt.getTime())
                  ? `${dt.toLocaleTimeString("vi-VN", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })} · ${formatDateVN(dt.toISOString())}`
                  : "Chưa xác định thời gian";
              return (
                <div
                  key={iv.id}
                  className="rounded-xl border border-border-default bg-surface-page p-4 space-y-2 text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-text-primary tabular-nums">
                      {timeText}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-primary-light text-primary border border-primary-subtle">
                      {iv.mode === "OFFLINE" ? "Trực tiếp" : "Google Meet"}
                    </span>
                  </div>
                  {iv.location && (
                    <p className="text-xs text-text-secondary flex items-center gap-1.5">
                      <MapPin size={13} className="text-text-muted shrink-0" />
                      <span>{iv.location}</span>
                    </p>
                  )}
                  {iv.meetingLink && (
                    <div className="flex items-center gap-2 text-xs">
                      <Video size={13} className="text-primary shrink-0" />
                      <a
                        href={iv.meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary font-semibold hover:underline truncate"
                      >
                        {iv.meetingLink}
                      </a>
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(
                            iv.meetingLink || "",
                          );
                          toast.success("Đã sao chép link phỏng vấn!");
                        }}
                        className="p-1 text-text-muted hover:text-primary shrink-0 cursor-pointer"
                        title="Sao chép link"
                      >
                        <Copy size={12} />
                      </button>
                    </div>
                  )}
                  {iv.note && (
                    <p className="text-xs text-text-muted line-clamp-2">
                      {iv.note}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Chi tiết hồ sơ 2 cột */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Cột trái: Thông tin liên hệ & Kỹ năng */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-surface-card border border-border-default rounded-xl p-5 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-text-primary pb-2.5 border-b border-border-default">
              Thông tin liên hệ
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                <Mail size={16} className="text-primary mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs text-text-muted">Email</p>
                  <p className="font-medium text-text-primary break-all">
                    {application.contact.email}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Phone size={16} className="text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-text-muted">Số điện thoại</p>
                  <p className="font-medium text-text-primary">
                    {application.contact.phoneNumber || "Chưa cập nhật"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin size={16} className="text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-text-muted">Địa chỉ</p>
                  <p className="font-medium text-text-primary">
                    {application.contact.address || "Chưa cập nhật"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-surface-card border border-border-default rounded-xl p-5 shadow-xs space-y-3">
            <h2 className="text-base font-bold text-text-primary pb-2.5 border-b border-border-default">
              Kỹ năng chuyên môn ({application.skills.length})
            </h2>
            {application.skills.length === 0 ? (
              <p className="text-sm text-text-muted">
                Ứng viên chưa cập nhật kỹ năng trên hồ sơ trực tuyến.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {application.skills.map((skill, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-surface-muted text-text-primary border border-border-default"
                  >
                    <span>{skill.skillName}</span>
                    {skill.level && (
                      <span className="text-text-muted">· {skill.level}</span>
                    )}
                  </span>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Cột phải: Thư xin việc, Kinh nghiệm, Học vấn */}
        <div className="lg:col-span-8 space-y-6">
          {/* Giới thiệu & Thư ứng tuyển */}
          {(application.coverLetter || application.aboutMe) && (
            <div className="bg-surface-card border border-border-default rounded-xl p-6 shadow-xs space-y-4">
              {application.coverLetter && (
                <div>
                  <h2 className="text-base font-bold text-text-primary mb-2">
                    Thư giới thiệu ứng tuyển
                  </h2>
                  <div className="p-4 bg-surface-muted border border-border-default rounded-lg text-sm text-text-secondary whitespace-pre-line leading-relaxed">
                    {application.coverLetter}
                  </div>
                </div>
              )}

              {application.aboutMe && (
                <div>
                  <h2 className="text-base font-bold text-text-primary mb-2">
                    Giới thiệu bản thân
                  </h2>
                  <div
                    className="prose prose-sm prose-slate max-w-none text-text-secondary leading-relaxed prose-p:my-1.5 prose-ul:my-1.5 prose-li:my-0.5 prose-strong:text-text-primary"
                    dangerouslySetInnerHTML={{
                      __html: sanitizeRichHtml(application.aboutMe),
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Kinh nghiệm làm việc */}
          <div className="bg-surface-card border border-border-default rounded-xl p-6 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-text-primary flex items-center gap-2 pb-2.5 border-b border-border-default">
              <Briefcase size={18} className="text-primary" />
              Kinh nghiệm làm việc ({application.experiences.length})
            </h2>

            {application.experiences.length === 0 ? (
              <p className="text-sm text-text-muted">
                Chưa có kinh nghiệm làm việc được khai báo.
              </p>
            ) : (
              <div className="space-y-5">
                {application.experiences.map((exp) => (
                  <div
                    key={exp.id}
                    className="relative pl-4 border-l-2 border-primary/30 space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-text-primary">
                        {exp.position}
                      </h3>
                      <span className="text-xs font-medium text-text-muted tabular-nums">
                        {formatDateVN(exp.startDate)} –{" "}
                        {exp.endDate ? formatDateVN(exp.endDate) : "Hiện tại"}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-primary">
                      {exp.companyName}
                    </p>
                    {exp.description && (
                      <div
                        className="prose prose-sm prose-slate max-w-none text-text-secondary leading-relaxed pt-1 prose-p:my-1 prose-ul:my-1 prose-li:my-0.5 prose-strong:text-text-primary"
                        dangerouslySetInnerHTML={{
                          __html: sanitizeRichHtml(exp.description),
                        }}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Học vấn */}
          <div className="bg-surface-card border border-border-default rounded-xl p-6 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-text-primary flex items-center gap-2 pb-2.5 border-b border-border-default">
              <GraduationCap size={18} className="text-primary" />
              Học vấn ({application.educations.length})
            </h2>

            {application.educations.length === 0 ? (
              <p className="text-sm text-text-muted">
                Chưa có thông tin học vấn.
              </p>
            ) : (
              <div className="space-y-4">
                {application.educations.map((edu) => (
                  <div
                    key={edu.id}
                    className="p-4 rounded-lg bg-surface-muted border border-border-default space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-text-primary">
                        {edu.schoolName}
                      </h3>
                      <span className="text-xs text-text-muted tabular-nums">
                        {formatDateVN(edu.startDate)} –{" "}
                        {edu.endDate ? formatDateVN(edu.endDate) : "Hiện tại"}
                      </span>
                    </div>
                    <p className="text-sm text-text-secondary">
                      Chuyên ngành: {edu.major}
                    </p>
                    {edu.gpa && (
                      <p className="text-xs font-medium text-text-muted">
                        GPA: {edu.gpa}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      <SendEmailModal
        isOpen={isEmailModalOpen}
        onClose={() => setIsEmailModalOpen(false)}
        candidateEmail={application.contact.email}
        jobTitle={application.jobTitle}
        applicationId={application.applicationId}
      />

      <ScheduleInterviewModal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        applicationId={application.applicationId}
        candidateName={application.candidateName}
        jobTitle={application.jobTitle}
      />

      <StatusDecisionModal
        isOpen={decisionTarget !== null}
        onClose={() => setDecisionTarget(null)}
        targetStatus={decisionTarget}
        applicationId={application.applicationId}
        candidateName={application.candidateName}
        candidateEmail={application.contact.email}
        jobTitle={application.jobTitle}
        companyName={application.companyName}
        isPending={isUpdatingStatus}
        onConfirm={(payload) =>
          updateStatus(payload, {
            onSuccess: () => setDecisionTarget(null),
          })
        }
      />

      <ReassignJobModal
        key={isReassignModalOpen ? application.jobId : "app-reassign-closed"}
        isOpen={isReassignModalOpen}
        jobId={application.jobId}
        jobTitle={application.jobTitle}
        currentOwnerHrId={application.ownerHrId}
        currentOwnerHrName={application.ownerHrName}
        onClose={() => setIsReassignModalOpen(false)}
      />
    </div>
  );
}
