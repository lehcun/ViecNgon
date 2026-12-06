"use client";

import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  Star,
  Trash2,
} from "lucide-react";
import type { UploadedCvItem } from "@viecngon/types";
import { formatDateVN } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface CvLibraryItemProps {
  cv: UploadedCvItem;
  isDefault: boolean;
  isSettingDefault: boolean;
  isDeleting: boolean;
  onSetDefault: (id: string) => void;
  onDeleteRequest: (cv: UploadedCvItem) => void;
}

export function CvLibraryItem({
  cv,
  isDefault,
  isSettingDefault,
  isDeleting,
  onSetDefault,
  onDeleteRequest,
}: CvLibraryItemProps) {
  const isGenerated = cv.source === "GENERATED";
  const hasIdentityMismatch = cv.identityCheck?.status === "MISMATCH";
  const mismatchSummary = (cv.identityCheck?.mismatches ?? [])
    .map((m) => m.label)
    .join(", ");

  return (
    <div
      className={cn(
        "rounded-xl border p-4 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4",
        isDefault
          ? "border-primary/40 bg-primary-light/25"
          : "border-border-default bg-surface-page",
      )}
    >
      <div className="flex items-start gap-3.5 min-w-0">
        <div
          aria-hidden="true"
          className="w-10 h-11 rounded-lg bg-danger-soft text-danger-text border border-danger-border/60 flex items-center justify-center shrink-0"
        >
          <FileText size={20} />
        </div>

        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-text-main break-all">
              {cv.fileName}
            </span>
            {isDefault && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary text-white text-[11px] font-semibold">
                <CheckCircle2 size={11} />
                Mặc định
              </span>
            )}
            <span
              className={cn(
                "inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border",
                isGenerated
                  ? "bg-ai-light text-ai border-ai-border"
                  : "bg-surface-card text-text-secondary border-border-default",
              )}
            >
              {isGenerated ? "Tạo từ mẫu" : "PDF tải lên"}
            </span>
            {hasIdentityMismatch && (
              <span
                title={
                  mismatchSummary
                    ? `Trường khác với hồ sơ: ${mismatchSummary}`
                    : "Thông tin trong CV khác với hồ sơ ViecNgon"
                }
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-warning-light text-warning-text border border-warning-border"
              >
                <AlertTriangle size={11} />
                Thông tin CV khác hồ sơ
              </span>
            )}
          </div>
          <p className="text-xs text-text-muted">
            Tải lên: {formatDateVN(cv.uploadedAt, "Vừa xong")}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <a
          href={cv.fileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-default bg-surface-card text-xs font-semibold text-text-secondary hover:border-primary hover:text-primary transition-colors"
        >
          <ExternalLink size={13} />
          <span>Xem</span>
        </a>

        {!isDefault && (
          <button
            type="button"
            disabled={isSettingDefault || isDeleting}
            onClick={() => onSetDefault(cv.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-primary/40 bg-surface-card text-xs font-semibold text-primary hover:bg-primary-light transition-colors cursor-pointer disabled:opacity-50"
          >
            {isSettingDefault ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Star size={13} />
            )}
            <span>Đặt mặc định</span>
          </button>
        )}

        <button
          type="button"
          disabled={isSettingDefault || isDeleting}
          onClick={() => onDeleteRequest(cv)}
          aria-label={`Xóa ${cv.fileName}`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-danger-border/60 bg-danger-soft text-xs font-semibold text-danger-text hover:bg-danger-light transition-colors cursor-pointer disabled:opacity-50"
        >
          {isDeleting ? (
            <Loader2 size={13} className="animate-spin" />
          ) : (
            <Trash2 size={13} />
          )}
          <span>Xóa</span>
        </button>
      </div>
    </div>
  );
}
