"use client";

import React from "react";
import Link from "next/link";
import { Archive, Search, UserCheck, X } from "lucide-react";
import type { CandidateGraduationStatus } from "@viecngon/types";
import type { CanonicalApplicationStatus } from "@/lib/application-status";

export type PipelineTabKey = "ALL" | CanonicalApplicationStatus;
export type AiMatchFilterKey = "ALL" | "HIGH" | "MEDIUM" | "LOW" | "UNSCORED";
export type EducationFilterKey = "ALL" | CandidateGraduationStatus;
export type ApplicationSortKey = "NEWEST" | "AI_DESC";

export interface JobFilterOption {
  id: string;
  title: string;
}

interface ApplicationsFilterBarProps {
  statusTab: PipelineTabKey;
  onStatusTabChange: (tab: PipelineTabKey) => void;
  tabCounts: Record<PipelineTabKey, number>;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  jobFilter: string;
  onJobFilterChange: (jobId: string) => void;
  jobOptions: JobFilterOption[];
  aiFilter: AiMatchFilterKey;
  onAiFilterChange: (val: AiMatchFilterKey) => void;
  educationFilter: EducationFilterKey;
  onEducationFilterChange: (val: EducationFilterKey) => void;
  sortBy: ApplicationSortKey;
  onSortByChange: (val: ApplicationSortKey) => void;
  includeInactiveJobs: boolean;
  onToggleInactiveJobs: () => void;
  inactiveJobAppsCount: number;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  ownerHrFilterLabel?: string | null;
  clearOwnerHrHref?: string;
}

const PIPELINE_TABS: Array<{ key: PipelineTabKey; label: string }> = [
  { key: "ALL", label: "Tất cả" },
  { key: "CHO_DUYET", label: "Mới nộp" },
  { key: "DANG_XEM_XET", label: "Đang xem xét" },
  { key: "PHONG_VAN", label: "Phỏng vấn" },
  { key: "DUOC_NHAN", label: "Trúng tuyển" },
  { key: "BI_LOAI", label: "Từ chối" },
  { key: "DA_RUT", label: "Đã rút" },
];

export function ApplicationsFilterBar({
  statusTab,
  onStatusTabChange,
  tabCounts,
  searchQuery,
  onSearchChange,
  jobFilter,
  onJobFilterChange,
  jobOptions,
  aiFilter,
  onAiFilterChange,
  educationFilter,
  onEducationFilterChange,
  sortBy,
  onSortByChange,
  includeInactiveJobs,
  onToggleInactiveJobs,
  inactiveJobAppsCount,
  hasActiveFilters,
  onResetFilters,
  ownerHrFilterLabel,
  clearOwnerHrHref,
}: ApplicationsFilterBarProps) {
  return (
    <div className="border-b border-border-default">
      {/* 5+1 Pipeline Status Tabs */}
      <div className="px-4 sm:px-5 border-b border-border-default flex items-center gap-1 overflow-x-auto no-scrollbar">
        {PIPELINE_TABS.map((tab) => {
          const isActive = statusTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onStatusTabChange(tab.key)}
              className={`px-3.5 py-3.5 text-sm whitespace-nowrap border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
                isActive
                  ? "border-primary text-primary font-bold"
                  : "border-transparent text-text-secondary hover:text-text-primary font-medium"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full tabular-nums ${
                  isActive
                    ? "bg-primary-light text-primary font-bold"
                    : "bg-surface-muted text-text-muted font-semibold"
                }`}
              >
                {tabCounts[tab.key]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Toolbar lọc đa tiêu chí */}
      <div className="p-4 bg-surface-page/70 flex flex-col gap-3">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-2.5">
          <div className="relative xl:col-span-4">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Tìm tên ứng viên, vị trí, email, kỹ năng..."
              className="w-full h-9 pl-9 pr-3 text-sm bg-surface-card border border-border-default rounded-lg outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 text-text-primary placeholder:text-text-placeholder"
            />
          </div>

          <select
            aria-label="Lọc theo tin tuyển dụng"
            value={jobFilter}
            onChange={(e) => onJobFilterChange(e.target.value)}
            className="xl:col-span-3 h-9 px-3 text-xs font-medium bg-surface-card border border-border-default rounded-lg outline-none focus:border-primary text-text-primary cursor-pointer"
          >
            <option value="ALL">Tất cả tin tuyển dụng</option>
            {jobOptions.map((job) => (
              <option key={job.id} value={job.id}>
                {job.title}
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc theo độ phù hợp AI"
            value={aiFilter}
            onChange={(e) => onAiFilterChange(e.target.value as AiMatchFilterKey)}
            className="xl:col-span-2 h-9 px-3 text-xs font-medium bg-surface-card border border-border-default rounded-lg outline-none focus:border-primary text-text-primary cursor-pointer"
          >
            <option value="ALL">AI Match: Tất cả</option>
            <option value="HIGH">AI ≥ 80% (Phù hợp cao)</option>
            <option value="MEDIUM">AI 50–79% (Khá)</option>
            <option value="LOW">AI &lt; 50%</option>
            <option value="UNSCORED">Chưa chấm AI</option>
          </select>

          <select
            aria-label="Lọc theo học vấn"
            value={educationFilter}
            onChange={(e) =>
              onEducationFilterChange(e.target.value as EducationFilterKey)
            }
            className="xl:col-span-2 h-9 px-3 text-xs font-medium bg-surface-card border border-border-default rounded-lg outline-none focus:border-primary text-text-primary cursor-pointer"
          >
            <option value="ALL">Học vấn: Tất cả</option>
            <option value="CHUA_TOT_NGHIEP">Chưa tốt nghiệp (Sinh viên)</option>
            <option value="DA_TOT_NGHIEP">Đã tốt nghiệp</option>
            <option value="CHUA_CAP_NHAT">Chưa cập nhật</option>
          </select>

          <select
            aria-label="Sắp xếp ứng viên"
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value as ApplicationSortKey)}
            className="xl:col-span-1 h-9 px-2.5 text-xs font-medium bg-surface-card border border-border-default rounded-lg outline-none focus:border-primary text-text-primary cursor-pointer"
          >
            <option value="NEWEST">Mới nhất</option>
            <option value="AI_DESC">AI cao</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={includeInactiveJobs}
              onClick={onToggleInactiveJobs}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                includeInactiveJobs
                  ? "bg-primary-light border-primary/40 text-primary"
                  : "bg-surface-card border-border-default text-text-secondary hover:border-border-strong"
              }`}
            >
              <Archive size={13} />
              <span>Gồm cả tin đã đóng/hết hạn</span>
              {inactiveJobAppsCount > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] tabular-nums ${
                    includeInactiveJobs
                      ? "bg-primary text-white"
                      : "bg-surface-muted text-text-muted"
                  }`}
                >
                  {inactiveJobAppsCount}
                </span>
              )}
            </button>

            {ownerHrFilterLabel && clearOwnerHrHref && (
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-primary-light/70 border border-primary/30 text-xs">
                <UserCheck size={13} className="text-primary shrink-0" />
                <span className="font-semibold text-primary">
                  Đang lọc hồ sơ của HR: {ownerHrFilterLabel}
                </span>
                <Link
                  href={clearOwnerHrHref}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-card border border-primary/30 text-primary font-semibold hover:bg-primary-light transition-colors"
                >
                  <span>Bỏ lọc HR</span>
                  <X size={11} />
                </Link>
              </div>
            )}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-primary-light text-primary hover:bg-primary/15 transition-colors cursor-pointer"
            >
              <X size={12} />
              <span>Xóa bộ lọc</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
