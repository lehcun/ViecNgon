"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { Info, Upload, FileText, Sparkles, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { useAuthStore } from "@/store/authStore";
import { useCandidateProfile } from "@/hooks/candidate/useCandidateProfile";
import { useUploadDirectCv } from "@/hooks/candidate/useUploadGeneratedCv";
import {
  calculateProfileCompletion,
  MIN_PROFILE_COMPLETION_FOR_CV,
} from "@/lib/candidate-completion";
import {
  formatCleanCvFileName,
  formatDateVN,
  isCandidateUndergraduate,
} from "@/lib/formatters";
import {
  ManageCvProfileSummary,
  ManageCvSkeleton,
} from "@/components/candidate/ManageCvProfileSummary";

const MAX_CV_FILE_SIZE = 5 * 1024 * 1024;

const CandidatePersonCVContent = () => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { candidateProfile, isLoading } = useCandidateProfile();
  const { mutateAsync: uploadDirectCv, isPending: isUploading } =
    useUploadDirectCv();
  const { user } = useAuthStore();

  const profileCompletion = calculateProfileCompletion(candidateProfile);
  const isEligibleForCv =
    profileCompletion >= MIN_PROFILE_COMPLETION_FOR_CV;

  const handleOpenFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      toast.error("Vui lòng chọn file định dạng .pdf.");
      return;
    }

    if (file.size > MAX_CV_FILE_SIZE) {
      toast.error("Dung lượng file vượt quá 5MB. Vui lòng chọn file nhỏ hơn.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      await uploadDirectCv(formData);
      toast.success("Đã tải CV lên và đặt làm CV chính!");
    } catch (error: unknown) {
      const msg =
        error instanceof Error
          ? error.message
          : "Không thể tải CV lên. Vui lòng thử lại.";
      toast.error(msg);
    }
  };

  if (isLoading) {
    return <ManageCvSkeleton />;
  }

  const defaultCv = candidateProfile?.defaultCvFile;
  const fallbackCv = candidateProfile?.uploadedCvs?.[0];
  const activeCv = defaultCv ?? fallbackCv ?? null;
  const hasCv = Boolean(activeCv?.fileUrl || candidateProfile?.cvUrl);
  const cvUrl = activeCv?.fileUrl || candidateProfile?.cvUrl || "#";
  const cvName =
    activeCv?.fileName ||
    formatCleanCvFileName(candidateProfile?.candidateName);
  const lastUpdatedText = activeCv?.uploadedAt
    ? formatDateVN(activeCv.uploadedAt)
    : null;
  const isGeneratedCv = candidateProfile?.defaultCvType === "ONLINE";
  const isUndergraduate = isCandidateUndergraduate(
    candidateProfile?.educations,
  );

  return (
    <div className="w-full flex flex-col gap-6">
      <section className="bg-surface-card rounded-xl border border-border-default shadow-xs p-6 sm:p-7">
        <h1 className="text-xl sm:text-2xl font-bold text-text-main tracking-tight">
          Quản lý CV
        </h1>

        <div className="mt-3 flex items-start gap-2.5">
          <span
            aria-hidden="true"
            className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-ai text-white"
          >
            <Sparkles size={12} />
          </span>
          <p className="text-sm text-text-secondary leading-relaxed">
            <span className="font-bold text-ai">Bạn nên biết: </span>
            ViecNgon luôn gửi CV gần nhất cho nhà tuyển dụng khi bạn ứng tuyển
            hoặc chấp nhận chia sẻ CV qua Lời mời công việc.
          </p>
        </div>

        <div className="mt-5 rounded-xl border border-border-default bg-surface-card overflow-hidden">
          <div className="p-5 sm:p-6">
            <h2 className="text-base font-bold text-text-main mb-4">
              CV của bạn
            </h2>

            {hasCv ? (
              <div className="flex items-start gap-3.5">
                <div
                  aria-hidden="true"
                  className="w-10 h-11 rounded-md bg-danger-soft text-danger-text border border-danger-border/60 flex items-center justify-center shrink-0"
                >
                  <FileText size={20} />
                </div>
                <div className="min-w-0 pt-0.5">
                  <a
                    href={cvUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-sm sm:text-[15px] font-medium text-text-main underline decoration-text-main/70 underline-offset-4 hover:text-primary hover:decoration-primary transition-colors break-all"
                  >
                    {cvName}
                  </a>
                  <p className="text-xs sm:text-[13px] text-text-muted mt-1">
                    {lastUpdatedText
                      ? `Cập nhật lần cuối: ${lastUpdatedText}`
                      : "Đang được đặt làm CV chính"}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 py-1">
                <div
                  aria-hidden="true"
                  className="w-10 h-11 rounded-md bg-surface-muted text-text-subtle flex items-center justify-center shrink-0"
                >
                  <FileText size={20} />
                </div>
                <p className="text-sm text-text-muted font-medium">
                  Bạn chưa có CV nào được lưu trên hệ thống.
                </p>
              </div>
            )}

            <div className="my-5 border-t border-dashed border-border-default" />

            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileChange}
              className="hidden"
            />

            <button
              type="button"
              disabled={isUploading}
              onClick={handleOpenFilePicker}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-primary text-primary font-semibold text-sm hover:bg-primary-light transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isUploading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Upload size={16} />
              )}
              <span>{isUploading ? "Đang tải lên..." : "Tải CV lên"}</span>
            </button>

            <p className="text-xs sm:text-[13px] text-text-secondary mt-3">
              Hỗ trợ định dạng .pdf, dưới 5MB và không chứa mật khẩu bảo vệ
            </p>
          </div>

          <div className="bg-surface-subtle border-t border-border-subtle px-5 sm:px-6 py-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-sm font-semibold text-text-main">
                Trạng thái:
              </span>
              {isUndergraduate ? (
                <>
                  <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-primary text-white text-xs font-semibold">
                    Chưa tốt nghiệp
                  </span>
                  {hasCv && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-surface-card border border-border-default text-text-secondary text-xs font-medium">
                      {isGeneratedCv ? "Đồng bộ từ Mẫu CV" : "CV tải lên (PDF)"}
                    </span>
                  )}
                </>
              ) : hasCv ? (
                isEligibleForCv ? (
                  <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-primary text-white text-xs font-semibold">
                    {isGeneratedCv ? "Đồng bộ từ Mẫu CV" : "CV tải lên (PDF)"}
                  </span>
                ) : (
                  <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-warning text-white text-xs font-semibold">
                    Hồ sơ {profileCompletion}%
                  </span>
                )
              ) : (
                <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-text-muted text-white text-xs font-semibold">
                  Chưa có CV
                </span>
              )}
            </div>

            <p className="mt-2 flex items-start gap-2 text-xs sm:text-[13px] text-text-secondary leading-relaxed">
              <Info size={15} className="text-text-muted shrink-0 mt-0.5" />
              <span>
                {isUndergraduate ? (
                  <>
                    CV của bạn được đánh dấu là Chưa tốt nghiệp. Bạn có thể ứng
                    tuyển vào các công việc có gắn nhãn{" "}
                    <Link
                      href="/job-it?keyword=Intern"
                      className="text-primary font-medium hover:underline"
                    >
                      Chấp nhận Internship
                    </Link>
                    .
                  </>
                ) : hasCv ? (
                  isEligibleForCv ? (
                    <>
                      CV này đang được dùng làm CV chính khi ứng tuyển. Bạn có
                      thể tạo hoặc đổi giao diện mới bất cứ lúc nào tại{" "}
                      <Link
                        href="/cv-template"
                        className="text-primary font-medium hover:underline"
                      >
                        Mẫu CV ViecNgon
                      </Link>
                      .
                    </>
                  ) : (
                    <>
                      Hồ sơ trực tuyến hiện đạt {profileCompletion}%. Hoàn thiện
                      tối thiểu {MIN_PROFILE_COMPLETION_FOR_CV}% tại{" "}
                      <Link
                        href="/cv-profile"
                        className="text-primary font-medium hover:underline"
                      >
                        Hồ sơ ViecNgon
                      </Link>{" "}
                      để tạo và đồng bộ thêm mẫu CV chuyên nghiệp.
                    </>
                  )
                ) : (
                  <>
                    Hãy tải lên file PDF có sẵn hoặc tạo CV chuẩn IT trong 1
                    phút tại{" "}
                    <Link
                      href="/cv-template"
                      className="text-primary font-medium hover:underline"
                    >
                      Mẫu CV ViecNgon
                    </Link>
                    .
                  </>
                )}
              </span>
            </p>
          </div>
        </div>
      </section>

      <ManageCvProfileSummary
        candidateProfile={candidateProfile}
        fallbackPhone={user?.sdt}
      />
    </div>
  );
};

export default CandidatePersonCVContent;
