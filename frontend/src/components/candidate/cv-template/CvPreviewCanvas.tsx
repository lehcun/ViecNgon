"use client";

import React from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import type { CandidateProfileResponse } from "@viecngon/types";
import { MIN_PROFILE_COMPLETION_FOR_CV } from "@/lib/candidate-completion";
import type {
  CvCustomizationOptions,
  CvTemplateComponentProps,
} from "./cvTemplateRegistry";

interface CvPreviewCanvasProps {
  isEligibleForCv: boolean;
  profileCompletion: number;
  profile: CandidateProfileResponse | null;
  customization: CvCustomizationOptions;
  PreviewComponent: React.ComponentType<CvTemplateComponentProps>;
}

export default function CvPreviewCanvas({
  isEligibleForCv,
  profileCompletion,
  profile,
  customization,
  PreviewComponent,
}: CvPreviewCanvasProps) {
  return (
    <div className="flex-1 overflow-y-auto bg-text-muted/75 p-4 sm:p-8 flex justify-center items-start">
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
        <div className="w-full max-w-[820px] bg-white shadow-2xl rounded-xs overflow-hidden">
          <PreviewComponent data={profile} customization={customization} />
        </div>
      )}
    </div>
  );
}
