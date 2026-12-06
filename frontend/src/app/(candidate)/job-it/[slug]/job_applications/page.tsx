"use client";

import React, { useState } from "react";
import { CheckCircle, ChevronLeft, Edit3, Info } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import type { UploadedCvItem } from "@viecngon/types";
import {
  ApplyCvSelector,
  isCvSelectable,
} from "@/components/candidate/apply/ApplyCvSelector";
import AiMatchBadge from "@/components/job/AiMatchBadge";
import LogoViecNgon from "@/components/LogoViecNgon";
import { Button } from "@/components/ui/Button";
import { DetailPaneSkeleton, ErrorState } from "@/components/ui/StateViews";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCandidateProfile } from "@/hooks/candidate/useCandidateProfile";
import { useApplyJob, useJobDetail } from "@/hooks/job/useJobDetail";
import {
  calculateProfileCompletion,
  MIN_PROFILE_COMPLETION_FOR_CV,
} from "@/lib/candidate-completion";
import { validateUrl } from "@/lib/validation";
import { useAuthStore } from "@/store/authStore";

export default function ApplyJobPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params.slug as string;

  const { user } = useAuthStore();
  const { job, isLoading: isJobLoading } = useJobDetail(slug);
  const { candidateProfile: profile, isLoading: isProfileLoading } =
    useCandidateProfile();
  const { mutate, isPending } = useApplyJob(slug);

  const [manualCvOption, setManualCvOption] = useState<
    "existing" | "upload" | "new" | null
  >(null);
  const [manualSelectedCvId, setManualSelectedCvId] = useState<string | null>(
    null,
  );
  const [coverLetter, setCoverLetter] = useState("");
  const [cvUrl, setCvUrl] = useState("");
  const [cvUrlError, setCvUrlError] = useState("");
  const [identityConfirmed, setIdentityConfirmed] = useState(false);

  const libraryCvs: UploadedCvItem[] =
    profile?.uploadedCvs && profile.uploadedCvs.length > 0
      ? profile.uploadedCvs
      : profile?.defaultCvFile
        ? [
            {
              ...profile.defaultCvFile,
              source:
                profile.defaultCvType === "ONLINE" ? "GENERATED" : "UPLOAD",
            },
          ]
        : [];

  const profileCompletion = calculateProfileCompletion(profile);
  const isEligibleForGeneratedCv =
    profileCompletion >= MIN_PROFILE_COMPLETION_FOR_CV;
  const selectableCvs = libraryCvs.filter((cv) =>
    isCvSelectable(cv, isEligibleForGeneratedCv),
  );
  const canUseExistingCv = selectableCvs.length > 0;

  const defaultPreferredId =
    profile?.defaultCvFileId &&
    selectableCvs.some((c) => c.id === profile.defaultCvFileId)
      ? profile.defaultCvFileId
      : (selectableCvs[0]?.id ?? null);

  const selectedCv =
    selectableCvs.find((c) => c.id === manualSelectedCvId) ??
    selectableCvs.find((c) => c.id === defaultPreferredId) ??
    selectableCvs[0] ??
    null;

  const cvOption =
    manualCvOption !== null &&
    (manualCvOption !== "existing" || canUseExistingCv)
      ? manualCvOption
      : canUseExistingCv
        ? "existing"
        : "new";
  const requiresIdentityConfirm =
    cvOption === "existing" &&
    selectedCv?.identityCheck?.status === "MISMATCH";

  if (!user || isJobLoading || isProfileLoading) {
    return (
      <div className="min-h-screen bg-surface-page py-12 px-4">
        <div className="max-w-3xl mx-auto">
          <DetailPaneSkeleton />
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen bg-surface-page flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <ErrorState
            title="Không tìm thấy công việc"
            message="Tin tuyển dụng này không tồn tại hoặc đã bị gỡ khỏi hệ thống."
          />
        </div>
      </div>
    );
  }

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    setCvUrlError("");

    if (cvOption === "upload") {
      toast.error(
        "Vui lòng chọn và tải lên file CV PDF trước khi bấm Nộp đơn ứng tuyển.",
      );
      return;
    }

    if (requiresIdentityConfirm && !identityConfirmed) {
      toast.error("Vui lòng xác nhận CV trước khi nộp đơn.");
      return;
    }

    if (cvOption === "new") {
      const urlErr = validateUrl(cvUrl, {
        required: true,
        label: "liên kết CV",
        maxLength: 255,
      });
      if (urlErr) {
        setCvUrlError(urlErr);
        return;
      }
    }

    const finalCvUrl =
      cvOption === "existing" ? selectedCv?.fileUrl : cvUrl.trim();
    if (!finalCvUrl) {
      toast.error("Vui lòng cung cấp CV để ứng tuyển!");
      return;
    }

    mutate(
      {
        maCongViec: job.id,
        coverLetter: coverLetter.trim() || undefined,
        chiTiet: coverLetter.trim() || undefined,
        maCvFile:
          cvOption === "existing" ? selectedCv?.id || undefined : undefined,
        fileCvUrl: finalCvUrl,
      },
      {
        onSuccess: () => {
          router.push("/my-jobs/applied");
        },
      },
    );
  };

  return (
    <div className="min-h-screen bg-surface-page relative">
      <div className="absolute top-0 left-0 w-full h-80 bg-linear-to-br from-primary-dark from-60% via-primary-active via-85% to-primary overflow-hidden z-0">
        <svg
          className="absolute bottom-0 w-full"
          viewBox="0 0 1440 120"
          fill="none"
        >
          <path
            d="M0,0 C480,160 960,160 1440,0 L1440,120 L0,120 Z"
            fill="#f8fafc"
          />
        </svg>
      </div>

      <div className="relative z-10 max-w-4xl mx-auto px-4 md:px-8 pt-6 pb-6 flex items-center justify-between">
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-1 text-white text-sm font-semibold hover:text-blue-200 transition-colors cursor-pointer"
        >
          <ChevronLeft size={18} /> Quay lại
        </button>
        <LogoViecNgon logoTextColor="text-white" />
        <div className="w-20" />
      </div>

      <main className="relative z-10 max-w-3xl mx-auto px-4 md:px-8 pb-20">
        <div className="bg-surface-card rounded-2xl shadow-lg border border-border-default p-6 md:p-9">
          <h1 className="text-xl md:text-2xl font-bold text-text-main mb-4 leading-tight">
            {job.title} tại{" "}
            <span className="text-primary">
              {job.company?.name || "Công ty"}
            </span>
          </h1>

          <AiMatchBadge jobId={job.id} />

          {job.isApplied ? (
            <div className="p-6 rounded-xl bg-success-light border border-success-border text-center space-y-4 mt-4">
              <CheckCircle size={40} className="mx-auto text-success-text" />
              <div className="space-y-1.5">
                <h2 className="text-lg font-bold text-text-main">
                  Bạn đã ứng tuyển công việc này
                </h2>
                {job.applicationStatus && (
                  <div className="flex justify-center">
                    <StatusBadge
                      type="application"
                      status={job.applicationStatus}
                    />
                  </div>
                )}
                <p className="text-sm text-text-secondary">
                  Bạn có thể theo dõi trạng thái hồ sơ trong danh sách việc làm
                  đã ứng tuyển.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link
                  href={`/jobs/${slug}`}
                  className="px-4 py-2 rounded-lg border border-border-default bg-surface-card text-text-main text-sm font-semibold hover:bg-surface-subtle transition-colors"
                >
                  Xem lại tin tuyển dụng
                </Link>
                <Link
                  href="/my-jobs/applied"
                  className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold transition-colors"
                >
                  Việc làm đã ứng tuyển
                </Link>
              </div>
            </div>
          ) : (
            <form className="space-y-7 mt-4" onSubmit={handleApply} noValidate>
              <ApplyCvSelector
                libraryCvs={libraryCvs}
                selectedCvId={selectedCv?.id ?? null}
                onSelectCvId={(id) => {
                  setManualSelectedCvId(id);
                  setIdentityConfirmed(false);
                }}
                cvOption={cvOption}
                onChangeCvOption={(opt) => {
                  setManualCvOption(opt);
                  setIdentityConfirmed(false);
                }}
                cvUrl={cvUrl}
                onChangeCvUrl={setCvUrl}
                cvUrlError={cvUrlError}
                onChangeCvUrlError={setCvUrlError}
                profileCompletion={profileCompletion}
                isEligibleForGeneratedCv={isEligibleForGeneratedCv}
                identityConfirmed={identityConfirmed}
                onChangeIdentityConfirmed={setIdentityConfirmed}
              />

              <div>
                <div className="flex justify-between items-center mb-3">
                  <h2 className="text-base font-bold text-text-main">
                    Thông tin liên hệ
                  </h2>
                  <button
                    type="button"
                    onClick={() => router.push("/cv-profile")}
                    className="text-primary hover:underline flex items-center gap-1 text-sm font-medium cursor-pointer"
                  >
                    <Edit3 size={15} /> Chỉnh sửa
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="border border-border-default rounded-lg px-3.5 py-2.5 bg-surface-subtle">
                    <span className="block text-[11px] text-text-muted font-medium mb-0.5">
                      Họ và tên
                    </span>
                    <p className="text-sm font-semibold text-text-main truncate">
                      {profile?.candidateName || user.name || "Chưa cập nhật"}
                    </p>
                  </div>

                  <div className="border border-border-default rounded-lg px-3.5 py-2.5 bg-surface-subtle">
                    <span className="block text-[11px] text-text-muted font-medium mb-0.5">
                      Số điện thoại
                    </span>
                    <p className="text-sm font-semibold text-text-main truncate">
                      {profile?.account?.phoneNumber || "Chưa cập nhật"}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-text-muted mt-2">
                  Thông tin liên hệ được đồng bộ tự động từ Hồ sơ ViecNgon của
                  bạn.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-text-main flex items-center gap-1.5 mb-2">
                  <span>Thư giới thiệu / Lời nhắn</span>
                  <Info size={14} className="text-text-subtle" />
                  <span className="text-text-muted font-normal text-xs ml-1">
                    (Không bắt buộc)
                  </span>
                </h2>

                <textarea
                  rows={4}
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  maxLength={500}
                  placeholder="Tóm tắt ngắn gọn kỹ năng hoặc dự án nổi bật khiến bạn phù hợp với vị trí này..."
                  className="w-full p-3.5 text-sm text-text-main border border-border-default rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 bg-surface-card resize-y"
                />
                <p className="text-xs text-text-muted mt-1 text-right">
                  {coverLetter.length}/500 ký tự
                </p>
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  isLoading={isPending}
                  loadingText="Đang gửi hồ sơ..."
                  disabled={
                    (!canUseExistingCv && cvOption === "existing") ||
                    (requiresIdentityConfirm && !identityConfirmed)
                  }
                >
                  Nộp đơn ứng tuyển
                </Button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
