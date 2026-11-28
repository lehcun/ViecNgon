"use client";

import React from "react";
import Link from "next/link";
import { Lock, ExternalLink, Loader2 } from "lucide-react";
import { MIN_PROFILE_COMPLETION_FOR_CV } from "@/lib/candidate-completion";

interface CvPreviewCanvasProps {
  isEligibleForCv: boolean;
  profileCompletion: number;
  isPreviewLoading: boolean;
  previewUrl: string | null;
  templateName: string;
  onOpenFullPreview: () => void;
}

export default function CvPreviewCanvas({
  isEligibleForCv,
  profileCompletion,
  isPreviewLoading,
  previewUrl,
  templateName,
  onOpenFullPreview,
}: CvPreviewCanvasProps) {
  return (
    <div className="flex-1 overflow-y-auto bg-text-muted/70 p-4 sm:p-8 flex justify-center items-start">
      {!isEligibleForCv ? (
        <div className="my-auto max-w-md w-full bg-surface-card rounded-2xl border border-border-default shadow-xl p-7 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-warning-soft border border-warning-border text-warning-text flex items-center justify-center mx-auto">
            <Lock size={22} />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-bold text-text-primary">
              Cần hoàn thiện hồ sơ tối thiểu {MIN_PROFILE_COMPLETION_FOR_CV}%
            </h2>
            <p className="text-xs text-text-secondary leading-relaxed">
              Hồ sơ hiện tại của bạn đạt{" "}
              <strong className="text-text-primary">
                {profileCompletion}%
              </strong>
              . Hãy bổ sung thêm thông tin kinh nghiệm, kỹ năng hoặc học vấn để
              xem trước và xuất CV PDF hoàn chỉnh.
            </p>
          </div>
          <div className="w-full h-2 rounded-full bg-surface-muted overflow-hidden">
            <div
              className="h-full rounded-full bg-warning transition-all"
              style={{ width: `${Math.min(100, profileCompletion)}%` }}
            />
          </div>
          <Link
            href="/profile"
            className="inline-flex items-center justify-center h-10 px-5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors"
          >
            Cập nhật hồ sơ ngay
          </Link>
        </div>
      ) : (
        <div className="relative w-full max-w-[820px] bg-white shadow-2xl rounded-xs overflow-hidden min-h-[1040px] flex flex-col">
          {/* Nút mở toàn màn hình góc trên phải */}
          {previewUrl && !isPreviewLoading && (
            <button
              type="button"
              onClick={onOpenFullPreview}
              title="Mở bản xem trước ở tab mới"
              className="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-primary-dark/80 hover:bg-primary-dark text-white text-[11px] font-semibold backdrop-blur-xs transition-colors cursor-pointer"
            >
              <ExternalLink size={12} />
              <span>Mở tab mới</span>
            </button>
          )}

          {isPreviewLoading || !previewUrl ? (
            <div className="flex-1 p-10 space-y-6 animate-pulse">
              <div className="flex items-center justify-between pb-6 border-b border-border-default">
                <div className="space-y-2.5">
                  <div className="h-7 w-56 bg-surface-subtle rounded" />
                  <div className="h-4 w-40 bg-surface-muted rounded" />
                </div>
                <div className="flex items-center gap-2 text-xs text-text-muted">
                  <Loader2 size={15} className="animate-spin text-primary" />
                  <span>Đang dựng mẫu {templateName}...</span>
                </div>
              </div>
              <div className="space-y-3">
                <div className="h-4 w-32 bg-surface-subtle rounded" />
                <div className="h-3 w-full bg-surface-muted rounded" />
                <div className="h-3 w-5/6 bg-surface-muted rounded" />
              </div>
              <div className="space-y-3 pt-4">
                <div className="h-4 w-44 bg-surface-subtle rounded" />
                <div className="h-24 w-full bg-surface-muted rounded-lg" />
                <div className="h-24 w-full bg-surface-muted rounded-lg" />
              </div>
            </div>
          ) : (
            <iframe
              src={`${previewUrl}#toolbar=0&navpanes=0&scrollbar=1`}
              title={`Xem trước mẫu CV ${templateName}`}
              className="w-full h-[1080px] border-0 bg-white"
            />
          )}
        </div>
      )}
    </div>
  );
}
