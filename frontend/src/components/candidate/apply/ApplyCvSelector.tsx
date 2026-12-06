"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { AlertTriangle, Eye, Link2, Loader2, Lock, Upload } from "lucide-react";
import toast from "react-hot-toast";
import type { UploadedCvItem } from "@viecngon/types";
import { FieldError, getFieldA11yProps, getInputClassName } from "@/components/ui/FormField";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useUploadLibraryCv } from "@/hooks/candidate/useCvLibrary";
import { MIN_PROFILE_COMPLETION_FOR_CV } from "@/lib/candidate-completion";
import { formatDateVN } from "@/lib/formatters";
import { validateUrl } from "@/lib/validation";

const MAX_CV_FILE_SIZE = 5 * 1024 * 1024;
const MAX_CV_LIBRARY_COUNT = 5;

export interface ApplyCvSelectorProps {
  libraryCvs: UploadedCvItem[];
  selectedCvId: string | null;
  onSelectCvId: (id: string) => void;
  cvOption: "existing" | "upload" | "new";
  onChangeCvOption: (opt: "existing" | "upload" | "new") => void;
  cvUrl: string;
  onChangeCvUrl: (val: string) => void;
  cvUrlError: string;
  onChangeCvUrlError: (err: string) => void;
  profileCompletion: number;
  isEligibleForGeneratedCv: boolean;
  identityConfirmed?: boolean;
  onChangeIdentityConfirmed?: (confirmed: boolean) => void;
}

export function isCvSelectable(
  cv: UploadedCvItem,
  isEligibleForGeneratedCv: boolean,
): boolean {
  return cv.source !== "GENERATED" || isEligibleForGeneratedCv;
}

export function ApplyCvSelector({
  libraryCvs,
  selectedCvId,
  onSelectCvId,
  cvOption,
  onChangeCvOption,
  cvUrl,
  onChangeCvUrl,
  cvUrlError,
  onChangeCvUrlError,
  profileCompletion,
  isEligibleForGeneratedCv,
  identityConfirmed = false,
  onChangeIdentityConfirmed,
}: ApplyCvSelectorProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { mutateAsync: uploadCv, isPending: isUploading } =
    useUploadLibraryCv();

  const selectableCvs = libraryCvs.filter((cv) =>
    isCvSelectable(cv, isEligibleForGeneratedCv),
  );
  const canUseExisting = selectableCvs.length > 0;
  const isLibraryFull = libraryCvs.length >= MAX_CV_LIBRARY_COUNT;
  const activeExistingCv =
    libraryCvs.find((cv) => cv.id === selectedCvId) ?? null;
  const mismatchCheck =
    cvOption === "existing" &&
    activeExistingCv?.identityCheck?.status === "MISMATCH"
      ? activeExistingCv.identityCheck
      : null;

  const handleOpenCvPreview = (
    e: React.MouseEvent,
    cv: UploadedCvItem,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isCvSelectable(cv, isEligibleForGeneratedCv)) {
      toast.error(
        `Hồ sơ hiện đạt ${profileCompletion}%. Cần tối thiểu ${MIN_PROFILE_COMPLETION_FOR_CV}% để xem CV tạo từ mẫu.`,
      );
      return;
    }
    window.open(cv.fileUrl, "_blank", "noopener,noreferrer");
  };

  const handleUploadFile = async (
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
      toast.error("Dung lượng file vượt quá 5MB.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    try {
      const uploaded = await uploadCv(formData);
      onSelectCvId(uploaded.fileId);
      onChangeCvOption("existing");
      onChangeCvUrlError("");
    } catch {
      // Toast shown by hook
    }
  };

  return (
    <div>
      <h2 className="text-base font-bold text-text-main mb-3 flex items-center gap-1">
        CV ứng tuyển <span className="text-danger">*</span>
      </h2>

      <div className="flex flex-col gap-3">
        {/* Option A: Chọn CV từ Thư viện */}
        <div
          className={`relative flex flex-col p-4 border rounded-xl transition-all ${
            !canUseExisting
              ? "opacity-65 bg-surface-subtle"
              : ""
          } ${
            cvOption === "existing" && canUseExisting
              ? "border-primary bg-primary-light/30 shadow-xs"
              : "border-border-default hover:border-primary/50"
          }`}
        >
          <label
            className={`flex items-center gap-3 mb-2 ${
              canUseExisting ? "cursor-pointer" : "cursor-not-allowed"
            }`}
          >
            <input
              type="radio"
              name="cvOption"
              value="existing"
              checked={cvOption === "existing"}
              onChange={() => {
                onChangeCvOption("existing");
                onChangeCvUrlError("");
              }}
              disabled={!canUseExisting}
              className="w-4 h-4 text-primary focus:ring-primary border-border-default"
            />
            <span className="font-semibold text-text-main text-sm inline-flex items-center gap-2">
              Sử dụng CV hiện tại (Thư viện CV)
              {canUseExisting && (
                <StatusBadge type="custom" tone="success" label="Đề xuất" />
              )}
            </span>
          </label>

          {libraryCvs.length > 0 ? (
            <div className="ml-7 space-y-2">
              {libraryCvs.map((cv) => {
                const selectable = isCvSelectable(cv, isEligibleForGeneratedCv);
                const isSelected = selectedCvId === cv.id;
                return (
                  <div
                    key={cv.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                      isSelected && selectable && cvOption === "existing"
                        ? "border-primary bg-surface-card"
                        : "border-border-default bg-surface-card/70"
                    } ${!selectable ? "opacity-70" : ""}`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <input
                        type="radio"
                        name="selectedLibraryCv"
                        aria-label={`Chọn CV ${cv.fileName}`}
                        checked={isSelected}
                        disabled={!selectable}
                        onChange={() => {
                          onSelectCvId(cv.id);
                          onChangeCvOption("existing");
                          onChangeCvUrlError("");
                        }}
                        className="w-3.5 h-3.5 text-primary border-border-default"
                      />
                      <button
                        type="button"
                        onClick={(e) => handleOpenCvPreview(e, cv)}
                        disabled={!selectable}
                        className="text-sm font-medium text-primary hover:underline text-left truncate max-w-xs disabled:text-text-muted disabled:no-underline disabled:cursor-not-allowed cursor-pointer"
                      >
                        {cv.fileName}
                      </button>
                      {selectable ? (
                        <Eye size={14} className="text-primary shrink-0" />
                      ) : (
                        <Lock size={14} className="text-warning-text shrink-0" />
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full border border-border-default bg-surface-page text-[11px] font-medium text-text-secondary">
                        {cv.source === "GENERATED" ? "Tạo từ mẫu" : "PDF tải lên"}
                      </span>
                      {!selectable ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-warning-light border border-warning-border px-2 py-0.5 text-[11px] font-semibold text-warning-text">
                          Cần &ge; {MIN_PROFILE_COMPLETION_FOR_CV}%
                        </span>
                      ) : (
                        <span className="text-[11px] text-text-muted">
                          {formatDateVN(cv.uploadedAt)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}

              {!isEligibleForGeneratedCv &&
                libraryCvs.some((c) => c.source === "GENERATED") && (
                  <p className="text-xs text-warning-text font-medium">
                    Hồ sơ đạt {profileCompletion}% — CV tạo từ mẫu cần tối thiểu{" "}
                    {MIN_PROFILE_COMPLETION_FOR_CV}%. CV PDF tự tải lên vẫn nộp
                    được ngay.{" "}
                    <Link
                      href="/cv-profile"
                      className="text-primary underline font-semibold"
                    >
                      Hoàn thiện hồ sơ
                    </Link>
                  </p>
                )}

              {mismatchCheck && (
                <div
                  role="alert"
                  className="rounded-xl bg-warning-soft border border-warning-border p-4 space-y-2.5 mt-2"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle
                      size={18}
                      className="text-warning-text shrink-0 mt-0.5"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-xs sm:text-sm font-bold text-warning-text">
                        Thông tin trong CV khác với hồ sơ tài khoản ViecNgon
                      </p>
                      <ul className="space-y-1 text-xs text-text-secondary">
                        {mismatchCheck.mismatches.map((m) => (
                          <li key={m.field}>
                            <strong className="text-text-main">
                              {m.label}:
                            </strong>{" "}
                            Tài khoản{" "}
                            <span className="font-medium text-text-main">
                              {m.profileValue}
                            </span>{" "}
                            vs CV{" "}
                            <span className="font-medium text-warning-text">
                              {m.cvValue || "Không khớp"}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <div className="pt-0.5">
                        <Link
                          href="/cv-profile"
                          className="text-primary underline font-semibold text-xs"
                        >
                          Cập nhật hồ sơ ViecNgon
                        </Link>
                      </div>
                    </div>
                  </div>

                  <label
                    htmlFor="confirm-identity-mismatch"
                    className="flex items-start gap-2 pt-2 border-t border-warning-border cursor-pointer text-xs font-medium text-text-main"
                  >
                    <input
                      id="confirm-identity-mismatch"
                      type="checkbox"
                      checked={identityConfirmed}
                      onChange={(e) =>
                        onChangeIdentityConfirmed?.(e.target.checked)
                      }
                      className="mt-0.5 w-4 h-4 rounded border-warning-border text-primary focus:ring-primary"
                    />
                    <span>
                      Tôi xác nhận CV này là của tôi và vẫn muốn nộp đơn
                    </span>
                  </label>
                </div>
              )}
            </div>
          ) : (
            <p className="ml-7 text-xs text-text-muted">
              Thư viện CV chưa có file nào. Hãy tải CV PDF mới hoặc dùng liên kết bên dưới.
            </p>
          )}
        </div>

        {/* Option B: Tải CV PDF mới ngay tại chỗ */}
        <div
          className={`relative flex flex-col p-4 border rounded-xl transition-all ${
            cvOption === "upload"
              ? "border-primary bg-primary-light/30 shadow-xs"
              : "border-border-default hover:border-primary/50"
          }`}
        >
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="radio"
              name="cvOption"
              value="upload"
              checked={cvOption === "upload"}
              onChange={() => {
                onChangeCvOption("upload");
                onChangeCvUrlError("");
              }}
              className="w-4 h-4 text-primary focus:ring-primary border-border-default"
            />
            <span className="font-semibold text-text-main text-sm">
              Tải CV PDF mới (tự động lưu vào Thư viện CV)
            </span>
          </label>

          {cvOption === "upload" && (
            <div className="ml-7 mt-3">
              {isLibraryFull ? (
                <p className="text-xs text-warning-text font-medium">
                  Thư viện CV đã đủ {MAX_CV_LIBRARY_COUNT} bản.{" "}
                  <Link
                    href="/cv/personalCV"
                    className="text-primary underline font-semibold"
                  >
                    Quản lý thư viện CV
                  </Link>{" "}
                  để xóa bớt CV cũ trước khi tải mới.
                </p>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleUploadFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-primary bg-surface-card text-primary hover:bg-primary-light text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {isUploading ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Upload size={15} />
                    )}
                    <span>
                      {isUploading
                        ? "Đang tải lên..."
                        : "Chọn file PDF từ máy (≤ 5MB)"}
                    </span>
                  </button>
                  <span className="text-xs text-text-muted">
                    Tải xong sẽ tự động chọn để nộp đơn ngay.
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Option C: Nhập liên kết CV ngoài */}
        <div
          className={`relative flex flex-col p-4 border rounded-xl transition-all ${
            cvOption === "new"
              ? "border-primary bg-primary-light/30 shadow-xs"
              : "border-border-default hover:border-primary/50"
          }`}
        >
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="radio"
              name="cvOption"
              value="new"
              checked={cvOption === "new"}
              onChange={() => onChangeCvOption("new")}
              className="w-4 h-4 text-primary focus:ring-primary border-border-default"
            />
            <span className="font-semibold text-text-main text-sm">
              Nhập liên kết CV khác (Google Drive / Notion / Portfolio)
            </span>
          </label>

          {cvOption === "new" && (
            <div className="ml-7 mt-3">
              <div className="relative flex items-center">
                <Link2
                  size={16}
                  className="absolute left-3 text-text-muted pointer-events-none"
                />
                <input
                  id="cvUrl"
                  name="cvUrl"
                  type="url"
                  required
                  placeholder="https://drive.google.com/... hoặc đường dẫn CV"
                  value={cvUrl}
                  onChange={(e) => {
                    onChangeCvUrl(e.target.value);
                    if (cvUrlError) onChangeCvUrlError("");
                  }}
                  onBlur={() => {
                    const err = validateUrl(cvUrl, {
                      required: true,
                      label: "liên kết CV",
                      maxLength: 255,
                    });
                    onChangeCvUrlError(err);
                  }}
                  className={getInputClassName({
                    hasError: Boolean(cvUrlError),
                    className: "h-10 pl-9 pr-3",
                  })}
                  {...getFieldA11yProps("cvUrl", cvUrlError)}
                />
              </div>
              <FieldError id="cvUrl-error" message={cvUrlError} />
              <p className="text-xs text-text-muted mt-1.5">
                Đảm bảo liên kết ở chế độ công khai để nhà tuyển dụng có thể xem.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
