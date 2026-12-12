"use client";

import React from "react";
import Link from "next/link";
import { Globe, Lightbulb, MapPin } from "lucide-react";
import type { CompanyProfileCompletionField } from "@viecngon/types";
import type { BranchFormItem } from "./CompanyBranchesManager";
import { MISSING_FIELD_META, type ProfileTab } from "./companyProfileFormUtils";

interface CompanyProfileSidebarProps {
  completionPercent: number;
  missingFields: CompanyProfileCompletionField[];
  publicSlug: string;
  activeJobsCount: number;
  postsCount: number;
  totalSectionMedia: number;
  followerCount: number;
  branchesList: BranchFormItem[];
  normalizedMainAddress: string;
  onTriggerLogoUpload: () => void;
  setActiveTab: React.Dispatch<React.SetStateAction<ProfileTab>>;
  onSelectBranch: (localKey: string) => void;
  onAddBranch: () => void;
  readOnly?: boolean;
}

export function CompanyProfileSidebar({
  completionPercent,
  missingFields,
  publicSlug,
  activeJobsCount,
  postsCount,
  totalSectionMedia,
  followerCount,
  branchesList,
  normalizedMainAddress,
  onTriggerLogoUpload,
  setActiveTab,
  onSelectBranch,
  onAddBranch,
  readOnly = false,
}: CompanyProfileSidebarProps) {
  return (
    <div className="space-y-6">
      <div className="bg-surface-card rounded-2xl border border-border-default p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-text-primary text-base">
            Độ hoàn thiện hồ sơ
          </h3>
          <span className="text-xl font-extrabold text-primary tabular-nums">
            {completionPercent}%
          </span>
        </div>

        <div className="w-full bg-surface-muted rounded-full h-2.5 overflow-hidden">
          <div
            className="bg-primary h-2.5 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${completionPercent}%` }}
          />
        </div>

        <div className="bg-primary-light/70 border border-primary-subtle rounded-xl p-4 flex gap-3 text-text-secondary">
          <Lightbulb size={20} className="text-primary shrink-0 mt-0.5" />
          <div className="space-y-2 min-w-0">
            <p className="text-xs font-bold text-text-primary">
              {missingFields.length > 0
                ? "Gợi ý tối ưu hồ sơ (Nhấp để bổ sung)"
                : "Hồ sơ doanh nghiệp đã đầy đủ!"}
            </p>
            {missingFields.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {missingFields.slice(0, 5).map((field) => {
                  const meta = MISSING_FIELD_META[field];
                  return readOnly ? (
                    <span
                      key={field}
                      className="px-2 py-1 rounded-md bg-surface-card text-text-secondary border border-primary-subtle text-[11px] font-semibold"
                    >
                      {meta?.label ?? field}
                    </span>
                  ) : (
                    <button
                      key={field}
                      type="button"
                      onClick={() => {
                        if (field === "logoUrl") {
                          onTriggerLogoUpload();
                        } else {
                          setActiveTab(meta?.tab ?? "general");
                        }
                      }}
                      className="px-2 py-1 rounded-md bg-surface-card hover:bg-primary text-text-secondary hover:text-white border border-primary-subtle text-[11px] font-semibold transition"
                    >
                      + {meta?.label ?? field}
                    </button>
                  );
                })}
                {missingFields.length > 5 && (
                  <span className="text-[11px] text-text-muted self-center">
                    +{missingFields.length - 5} mục khác
                  </span>
                )}
              </div>
            ) : (
              <p className="text-xs text-text-secondary leading-relaxed">
                Hồ sơ công ty đạt 100% thông tin chuẩn giúp tăng uy tín với ứng
                viên IT.
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="bg-surface-card rounded-2xl border border-border-default p-6 shadow-2xs space-y-3.5">
        <div className="flex items-center justify-between border-b border-border-default pb-3">
          <div className="flex items-center gap-2">
            <Globe size={18} className="text-primary" />
            <h3 className="font-bold text-text-primary text-base">
              Đồng bộ trang công khai
            </h3>
          </div>
          <Link
            href={`/company/${publicSlug}`}
            target="_blank"
            className="text-xs font-semibold text-primary hover:underline"
          >
            Mở trang →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-lg bg-surface-page border border-border-default p-3">
            <p className="text-text-muted mb-0.5">Việc làm đang mở</p>
            <p className="font-bold text-text-primary text-sm tabular-nums">
              {activeJobsCount} vị trí
            </p>
          </div>
          <div className="rounded-lg bg-surface-page border border-border-default p-3">
            <p className="text-text-muted mb-0.5">Bài viết công ty</p>
            <p className="font-bold text-text-primary text-sm tabular-nums">
              {postsCount} bài viết
            </p>
          </div>
          <div className="rounded-lg bg-surface-page border border-border-default p-3">
            <p className="text-text-muted mb-0.5">Ảnh các Section</p>
            <p className="font-bold text-text-primary text-sm tabular-nums">
              {totalSectionMedia}/16 ảnh
            </p>
          </div>
          <div className="rounded-lg bg-surface-page border border-border-default p-3">
            <p className="text-text-muted mb-0.5">Người theo dõi</p>
            <p className="font-bold text-primary text-sm tabular-nums">
              {followerCount} ứng viên
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1 text-xs">
          <Link
            href="/employer-jobs"
            className="text-primary font-semibold hover:underline"
          >
            Quản lý việc làm
          </Link>
          <Link
            href="/post-job"
            className="text-primary font-semibold hover:underline"
          >
            + Đăng tin tuyển dụng
          </Link>
        </div>
      </div>

      <div className="bg-surface-card rounded-2xl border border-border-default p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-border-default pb-3">
          <div className="flex items-center gap-2">
            <MapPin size={18} className="text-primary" />
            <h3 className="font-bold text-text-primary text-base">
              Chi nhánh &amp; Trụ sở
            </h3>
          </div>
          {!readOnly && (
            <button
              type="button"
              onClick={() => setActiveTab("branches")}
              className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
            >
              Chỉnh sửa
            </button>
          )}
        </div>

        <div className="space-y-3">
          {branchesList.length > 0 ? (
            branchesList.map((branch) => {
              const isHq =
                normalizedMainAddress !== "" &&
                branch.diaChi.trim().toLowerCase() === normalizedMainAddress;
              return (
                <button
                  key={branch.localKey}
                  type="button"
                  onClick={() => {
                    onSelectBranch(branch.localKey);
                    setActiveTab("branches");
                  }}
                  className="w-full text-left p-3.5 bg-surface-page hover:border-primary/60 border border-border-default rounded-xl space-y-1 transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-text-primary uppercase tracking-wide">
                      {isHq ? "TRỤ SỞ CHÍNH" : "CHI NHÁNH"} (
                      {branch.thanhPho || "Chưa chọn TP"})
                    </p>
                    {branch.viDo && branch.kinhDo && (
                      <span className="text-[11px] font-medium text-success-text">
                        Có tọa độ
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-text-secondary leading-relaxed">
                    {branch.diaChi || "Chưa nhập địa chỉ chi tiết"}
                  </p>
                </button>
              );
            })
          ) : (
            <div className="p-4 bg-surface-page border border-dashed border-border-default rounded-xl text-center space-y-2">
              <p className="text-xs text-text-muted">Chưa có chi nhánh nào.</p>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("branches");
                    onAddBranch();
                  }}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  + Thêm chi nhánh ngay
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

