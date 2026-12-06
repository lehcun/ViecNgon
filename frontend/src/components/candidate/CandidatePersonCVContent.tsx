"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  FileText,
  Info,
  Loader2,
  Sparkles,
  Upload,
} from "lucide-react";
import toast from "react-hot-toast";
import type { UploadedCvItem } from "@viecngon/types";
import { CvLibraryItem } from "@/components/candidate/cv-library/CvLibraryItem";
import {
  ManageCvProfileSummary,
  ManageCvSkeleton,
} from "@/components/candidate/ManageCvProfileSummary";
import ConfirmDeleteModal from "@/components/candidate/modals/ConfirmDeleteModal";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";
import { useCandidateProfile } from "@/hooks/candidate/useCandidateProfile";
import {
  useDeleteCvFileFromLibrary,
  useSetDefaultCvFile,
  useUploadLibraryCv,
} from "@/hooks/candidate/useCvLibrary";
import { useAuthStore } from "@/store/authStore";

const MAX_CV_FILE_SIZE = 5 * 1024 * 1024;
const MAX_CV_LIBRARY_COUNT = 5;

export default function CandidatePersonCVContent() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { user } = useAuthStore();
  const { candidateProfile, isLoading, isError, refetch } =
    useCandidateProfile();
  const { mutateAsync: uploadCv, isPending: isUploading } =
    useUploadLibraryCv();
  const { mutate: setDefaultCv, variables: settingDefaultId, isPending: isSettingDefault } =
    useSetDefaultCvFile();
  const { mutate: deleteCv, isPending: isDeleting } =
    useDeleteCvFileFromLibrary();

  const [pendingDeleteCv, setPendingDeleteCv] = useState<UploadedCvItem | null>(
    null,
  );

  if (isLoading) {
    return <ManageCvSkeleton />;
  }

  if (isError || !candidateProfile) {
    return (
      <ErrorState
        title="Không thể tải thư viện CV"
        message="Vui lòng thử tải lại để xem danh sách CV của bạn."
        onRetry={() => void refetch()}
      />
    );
  }

  const cvList: UploadedCvItem[] =
    candidateProfile.uploadedCvs && candidateProfile.uploadedCvs.length > 0
      ? candidateProfile.uploadedCvs
      : candidateProfile.defaultCvFile
        ? [
            {
              ...candidateProfile.defaultCvFile,
              source:
                candidateProfile.defaultCvType === "ONLINE"
                  ? "GENERATED"
                  : "UPLOAD",
            },
          ]
        : [];

  const totalCount = cvList.length;
  const isAtLimit = totalCount >= MAX_CV_LIBRARY_COUNT;
  const defaultCvId =
    candidateProfile.defaultCvFileId || cvList[0]?.id || null;

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (isAtLimit) {
      toast.error(
        `Thư viện đã đạt tối đa ${MAX_CV_LIBRARY_COUNT} bản CV. Vui lòng xóa bớt CV cũ.`,
      );
      return;
    }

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
      await uploadCv(formData);
    } catch {
      // Error toast already handled inside useUploadLibraryCv
    }
  };

  const handleConfirmDelete = () => {
    if (!pendingDeleteCv) return;
    deleteCv(pendingDeleteCv.id, {
      onSuccess: () => setPendingDeleteCv(null),
    });
  };

  return (
    <div className="w-full flex flex-col gap-6">
      <section className="bg-surface-card rounded-xl border border-border-default shadow-xs p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-text-main tracking-tight">
              Thư viện CV của tôi ({totalCount}/{MAX_CV_LIBRARY_COUNT})
            </h1>
            <p className="text-sm text-text-secondary mt-1 flex items-start gap-2">
              <Sparkles size={15} className="text-ai shrink-0 mt-0.5" />
              <span>
                Ứng tuyển bằng PDF tự tải lên không cần hồ sơ đạt 70%.
              </span>
            </p>
          </div>

          <div className="shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={isUploading || isAtLimit}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
            >
              {isUploading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Upload size={16} />
              )}
              <span>{isUploading ? "Đang tải lên..." : "Tải CV PDF"}</span>
            </button>
          </div>
        </div>

        {isAtLimit && (
          <div className="mt-4 rounded-lg bg-warning-light border border-warning-border px-3.5 py-2.5 text-xs text-warning-text flex items-center gap-2">
            <Info size={15} className="shrink-0" />
            <span>
              Bạn đã lưu tối đa {MAX_CV_LIBRARY_COUNT} bản CV. Xóa bớt CV cũ nếu
              muốn tải thêm bản mới.
            </span>
          </div>
        )}

        <div className="mt-5">
          {cvList.length === 0 ? (
            <EmptyState
              icon={<FileText size={24} />}
              title="Thư viện CV của bạn đang trống"
              description="Tải lên file PDF sẵn có để ứng tuyển nhanh, hoặc tạo CV chuẩn IT từ hồ sơ trực tuyến."
              actionLabel="Tải CV PDF"
              onAction={() => fileInputRef.current?.click()}
            />
          ) : (
            <div className="space-y-3">
              {cvList.map((cv) => (
                <CvLibraryItem
                  key={cv.id}
                  cv={cv}
                  isDefault={cv.id === defaultCvId}
                  isSettingDefault={
                    isSettingDefault && settingDefaultId === cv.id
                  }
                  isDeleting={isDeleting && pendingDeleteCv?.id === cv.id}
                  onSetDefault={(id) => setDefaultCv(id)}
                  onDeleteRequest={(target) => setPendingDeleteCv(target)}
                />
              ))}
            </div>
          )}
        </div>

        <div className="mt-5 pt-4 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
          <span>
            Hỗ trợ định dạng .pdf, dung lượng tối đa 5MB, tối đa{" "}
            {MAX_CV_LIBRARY_COUNT} file trong thư viện.
          </span>
          <Link
            href="/cv-template"
            className="text-primary font-semibold hover:underline"
          >
            Tạo CV từ mẫu Online &rarr;
          </Link>
        </div>
      </section>

      <ManageCvProfileSummary
        candidateProfile={candidateProfile}
        fallbackPhone={user?.sdt}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(pendingDeleteCv)}
        onClose={() => !isDeleting && setPendingDeleteCv(null)}
        onConfirm={handleConfirmDelete}
        isPending={isDeleting}
        title="Xóa CV khỏi thư viện"
        message={
          pendingDeleteCv
            ? `Bạn có chắc muốn xóa "${pendingDeleteCv.fileName}"? Các đơn đã nộp trước đó vẫn giữ nguyên bản CV đã nộp.`
            : undefined
        }
      />
    </div>
  );
}
