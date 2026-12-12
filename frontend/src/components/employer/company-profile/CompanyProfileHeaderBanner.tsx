"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Bell,
  Briefcase,
  Camera,
  CheckCircle2,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Info,
  Loader2,
  MapPin,
  Pencil,
  RotateCcw,
  Save,
  Sparkles,
  Star,
} from "lucide-react";
import type { CompanyInfo, CompanyProfileStats } from "@viecngon/types";
import { cn } from "@/lib/utils";
import { getCompanyInitials, type ProfileTab } from "./companyProfileFormUtils";

interface CompanyProfileHeaderBannerProps {
  companyForm: Partial<CompanyInfo>;
  companySlug: string;
  stats: CompanyProfileStats;
  activeTab: ProfileTab;
  setActiveTab: React.Dispatch<React.SetStateAction<ProfileTab>>;
  totalSectionMedia: number;
  branchesCount: number;
  postsCount: number;
  citiesPreview: string;
  hasUnsavedChanges: boolean;
  isUpdating: boolean;
  readOnly?: boolean;
  uploadingTarget: "logo" | "intro" | "culture" | null;
  onTriggerLogoUpload: () => void;
  onResetFromServer: () => void;
  onSaveProfile: () => void;
}

export function CompanyProfileHeaderBanner({
  companyForm,
  companySlug,
  stats,
  activeTab,
  setActiveTab,
  totalSectionMedia,
  branchesCount,
  postsCount,
  citiesPreview,
  hasUnsavedChanges,
  isUpdating,
  readOnly = false,
  uploadingTarget,
  onTriggerLogoUpload,
  onResetFromServer,
  onSaveProfile,
}: CompanyProfileHeaderBannerProps) {
  const activeJobsCount = stats.totalActiveJobs ?? 0;
  const followerCount = stats.followerCount ?? 0;

  return (
    <>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            Quản lý hồ sơ doanh nghiệp
          </h1>
          <p className="text-sm text-text-muted mt-1">
            Tùy chỉnh đồng bộ 100% các mục hiển thị trên trang DetailCompany
            công khai của bạn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
          {hasUnsavedChanges ? (
            <button
              type="button"
              onClick={onResetFromServer}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-surface-card border border-border-strong text-text-secondary hover:bg-surface-muted rounded-lg text-xs md:text-sm font-semibold transition"
            >
              <RotateCcw size={15} />
              <span>Hủy thay đổi</span>
            </button>
          ) : (
            <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary-light text-primary rounded-full text-xs font-semibold border border-primary-subtle">
              <CheckCircle2 size={14} />
              Đã đồng bộ
            </div>
          )}

          <Link
            href={`/company/${companyForm.slug || companySlug}`}
            target="_blank"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-surface-card border border-border-strong text-text-secondary hover:bg-surface-muted rounded-lg text-xs md:text-sm font-semibold transition shadow-2xs"
          >
            <ExternalLink size={16} className="text-text-muted" />
            Xem trang công khai
          </Link>

          {!readOnly && (
            <button
              type="button"
              onClick={onSaveProfile}
              disabled={isUpdating}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary-hover disabled:bg-primary-disabled text-white rounded-lg text-xs md:text-sm font-semibold transition shadow-sm"
            >
              {isUpdating ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Đang lưu...
                </>
              ) : (
                <>
                  <Save size={16} />
                  Lưu thay đổi
                </>
              )}
            </button>
          )}
        </div>
      </div>

      <div className="border-b border-border-default bg-surface-card rounded-t-xl px-4 flex items-center gap-2 sm:gap-6 overflow-x-auto no-scrollbar shadow-2xs">
        {[
          {
            id: "general" as const,
            label: "Thông tin chung",
            icon: <Info size={16} />,
          },
          {
            id: "culture" as const,
            label: "Văn hóa & Đãi ngộ",
            icon: <Sparkles size={16} />,
          },
          {
            id: "media" as const,
            label: "Ảnh theo Section",
            icon: <ImageIcon size={16} />,
            badge: totalSectionMedia,
          },
          {
            id: "branches" as const,
            label: "Chi nhánh & Bản đồ",
            icon: <MapPin size={16} />,
            badge: branchesCount,
          },
          {
            id: "posts" as const,
            label: "Bài viết",
            icon: <FileText size={16} />,
            badge: postsCount,
          },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "relative flex items-center gap-2 py-4 px-2 text-sm font-semibold transition border-b-2 whitespace-nowrap",
              activeTab === tab.id
                ? "text-primary border-primary"
                : "text-text-secondary border-transparent hover:text-text-primary",
            )}
          >
            {tab.icon}
            {tab.label}
            {tab.badge !== undefined && (
              <span className="ml-1 px-1.5 py-0.5 text-xs bg-surface-muted text-text-secondary rounded-full font-bold tabular-nums">
                {tab.badge}
              </span>
            )}
          </button>
        ))}

        <button
          type="button"
          onClick={() => setActiveTab("reviews")}
          className={cn(
            "relative flex items-center gap-2 py-4 px-2 text-sm font-semibold transition border-b-2 whitespace-nowrap",
            activeTab === "reviews"
              ? "text-primary border-primary"
              : "text-text-secondary border-transparent hover:text-text-primary",
          )}
        >
          <Star size={16} />
          Đánh giá &amp; Xếp hạng
          <span className="ml-1 px-2 py-0.5 text-xs bg-warning-soft text-warning-text border border-warning-border rounded-full font-bold flex items-center gap-1 tabular-nums">
            {stats.averageRating !== null
              ? `${stats.averageRating.toFixed(1)} ★`
              : `${stats.totalReviews}`}
          </span>
        </button>
      </div>

      <div className="bg-linear-to-br from-primary-dark via-[#13294b] to-primary-dark rounded-2xl border border-primary-dark/40 p-6 sm:p-7 text-white shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-5 min-w-0">
            <div
              className={cn(
                "relative w-20 h-20 sm:w-24 sm:h-24 rounded-xl border border-white/25 shadow-lg flex items-center justify-center font-extrabold text-xl sm:text-2xl shrink-0 overflow-hidden",
                companyForm.logoUrl
                  ? "bg-surface-card"
                  : "bg-primary-light text-primary",
              )}
            >
              {companyForm.logoUrl ? (
                <Image
                  src={companyForm.logoUrl}
                  alt={companyForm.tenCongTy || "Company Logo"}
                  fill
                  unoptimized
                  sizes="96px"
                  className="object-cover"
                />
              ) : (
                getCompanyInitials(companyForm.tenCongTy)
              )}
              {uploadingTarget === "logo" && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <Loader2 size={22} className="animate-spin text-white" />
                </div>
              )}
              {!readOnly && (
                <button
                  type="button"
                  title="Đổi logo công ty"
                  onClick={onTriggerLogoUpload}
                  disabled={uploadingTarget === "logo"}
                  className="absolute bottom-1 right-1 p-1.5 bg-white text-text-secondary hover:text-primary rounded-full shadow-md transition"
                >
                  <Pencil size={12} />
                </button>
              )}
            </div>

            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  {companyForm.tenCongTy || "Tên công ty"}
                </h2>
                {companyForm.tenPhapLy && (
                  <span className="px-2.5 py-0.5 bg-white/10 text-slate-200 rounded-md text-xs font-medium border border-white/15">
                    {companyForm.tenPhapLy}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs sm:text-sm text-slate-200">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin
                    size={14}
                    className="text-primary-disabled shrink-0"
                  />
                  <span>{citiesPreview}</span>
                </span>
                <Link
                  href="/employer-jobs"
                  className="inline-flex items-center gap-1.5 hover:text-white underline-offset-2 hover:underline transition tabular-nums"
                >
                  <Briefcase
                    size={14}
                    className="text-primary-disabled shrink-0"
                  />
                  <span>{activeJobsCount} việc làm đang tuyển dụng</span>
                </Link>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Bell size={14} className="text-primary-disabled shrink-0" />
                  <span>{followerCount} người theo dõi</span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-4 shrink-0">
            <div className="bg-white/10 backdrop-blur-xs rounded-xl px-4 py-3 flex items-center gap-5 border border-white/15">
              <div className="text-center">
                <p className="text-lg sm:text-xl font-bold text-white tabular-nums flex items-center gap-1 justify-center">
                  <span>
                    {stats.averageRating !== null
                      ? stats.averageRating.toFixed(1)
                      : "Chưa có"}
                  </span>
                  <Star
                    size={14}
                    className="text-amber-400"
                    fill={
                      stats.averageRating !== null ? "currentColor" : "none"
                    }
                  />
                </p>
                <p className="text-[11px] text-slate-300">Đánh giá</p>
              </div>
              <div className="w-px h-8 bg-white/15" />
              <div className="text-center">
                <p className="text-lg sm:text-xl font-bold text-emerald-400 tabular-nums">
                  {typeof stats.recommendPercent === "number"
                    ? `${stats.recommendPercent}%`
                    : "—"}
                </p>
                <p className="text-[11px] text-slate-300">Khuyên làm việc</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab("media")}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-white/95 hover:bg-white text-text-primary rounded-lg text-xs font-semibold shadow-sm transition"
            >
              <Camera size={15} />
              <span>Quản lý ảnh các Section ({totalSectionMedia})</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
