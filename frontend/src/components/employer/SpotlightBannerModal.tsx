"use client";

import React, { useEffect } from "react";
import { Sparkles, X } from "lucide-react";
import { useSpotlightBanner } from "@/hooks/recruiter/useSpotlightBanner";
import { ErrorState } from "@/components/ui/StateViews";
import SpotlightBannerForm from "./spotlight/SpotlightBannerForm";

interface SpotlightBannerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SpotlightBannerModal({
  isOpen,
  onClose,
}: SpotlightBannerModalProps) {
  const {
    config,
    isLoading,
    isError,
    error,
    refetch,
    saveBanner,
    isSaving,
    uploadCover,
    isUploadingCover,
  } = useSpotlightBanner(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSaving && !isUploadingCover) {
        onClose();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isSaving, isUploadingCover, onClose]);

  if (!isOpen) return null;

  const formKey = config
    ? [
        config.companyId,
        config.bannerCoverUrl ?? "",
        config.bannerCity,
        config.bannerTagline,
        config.bannerBadgeText,
        config.selectedJobIds.join(","),
      ].join("|")
    : "empty";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="spotlight-banner-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-[1px]"
    >
      <button
        type="button"
        aria-label="Đóng cửa sổ"
        tabIndex={-1}
        onClick={() => {
          if (!isSaving && !isUploadingCover) onClose();
        }}
        className="fixed inset-0 bg-transparent cursor-default"
      />
      <div className="relative z-10 w-full max-w-4xl bg-surface-card rounded-2xl border border-border-default shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        <div className="px-6 py-4 border-b border-border-default flex items-center justify-between bg-surface-card">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-warning-bg text-warning flex items-center justify-center border border-warning-border shrink-0">
              <Sparkles size={18} />
            </div>
            <div>
              <h3
                id="spotlight-banner-modal-title"
                className="text-lg font-bold text-text-primary"
              >
                Tùy chỉnh Banner Nhà Tuyển Dụng Nổi Bật
              </h3>
              <p className="text-xs text-text-muted">
                Đặc quyền Gói Diamond — Hiển thị tại đầu trang Tìm việc làm
                (/jobs)
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Đóng cửa sổ"
            onClick={onClose}
            disabled={isSaving || isUploadingCover}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-surface-muted transition-colors disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        {isLoading ? (
          <div className="p-6 space-y-5 overflow-y-auto animate-pulse">
            <div className="h-40 w-full rounded-xl bg-slate-100 border border-border-default" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="h-11 bg-slate-100 rounded-lg" />
              <div className="h-11 bg-slate-100 rounded-lg" />
            </div>
            <div className="h-20 bg-slate-100 rounded-lg" />
            <div className="h-44 bg-slate-100 rounded-lg" />
          </div>
        ) : isError || !config ? (
          <div className="p-6">
            <ErrorState
              title="Không thể tải cấu hình Banner"
              message={
                error?.message ||
                "Vui lòng thử lại sau hoặc kiểm tra gói Diamond."
              }
              onRetry={() => void refetch()}
            />
          </div>
        ) : !config.hasDiamondAccess ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-base font-bold text-text-primary">
              Doanh nghiệp hiện chưa có Gói Diamond đang hoạt động
            </p>
            <p className="text-sm text-text-muted max-w-md mx-auto">
              Vui lòng kích hoạt hoặc gia hạn Gói Diamond / Doanh nghiệp để mở
              khóa quyền tùy chỉnh Banner Spotlight trên trang chủ tìm việc.
            </p>
          </div>
        ) : (
          <SpotlightBannerForm
            key={formKey}
            config={config}
            onClose={onClose}
            saveBanner={saveBanner}
            isSaving={isSaving}
            uploadCover={uploadCover}
            isUploadingCover={isUploadingCover}
          />
        )}
      </div>
    </div>
  );
}
