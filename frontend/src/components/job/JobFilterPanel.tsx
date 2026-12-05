"use client";

import React, { useEffect, useState } from "react";
import { ChevronDown, Filter, RotateCcw } from "lucide-react";
import { SearchJobsQuery } from "@viecngon/types";
import { cn } from "@/lib/utils";
import {
  createDraftFromFilters,
  EXPERIENCES,
  FilterDraftState,
  LEVELS,
  MILLION,
  SALARY_RANGES,
  SALARY_SLIDER_MAX,
  SALARY_SLIDER_MIN,
  SORT_OPTIONS,
  WORK_MODELS,
} from "./filter/jobFilterConstants";
import JobFilterModal from "./filter/JobFilterModal";

interface JobFilterPanelProps {
  filters: SearchJobsQuery;
  activeCount: number;
  totalResults: number;
  onFilterChange: (key: string, value: string | undefined) => void;
  onApplyMultiple: (
    newFilters: Record<string, string | undefined | null>,
  ) => void;
  onClearAll: () => void;
}

export default function JobFilterPanel({
  filters,
  activeCount,
  totalResults,
  onFilterChange,
  onApplyMultiple,
  onClearAll,
}: JobFilterPanelProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [draft, setDraft] = useState<FilterDraftState>(() =>
    createDraftFromFilters(filters),
  );

  const openModal = () => {
    setDraft(createDraftFromFilters(filters));
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (!isModalOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsModalOpen(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isModalOpen]);

  const toggleDraftValue = (
    field:
      | "capBac"
      | "hinhThucLamViec"
      | "loaiHinh"
      | "yeuCauKinhNghiem"
      | "moHinhCongTy"
      | "postedWithin",
    value: string,
  ) => {
    setDraft((prev) => ({
      ...prev,
      [field]: prev[field] === value ? "" : value,
    }));
  };

  const toggleDraftSkill = (skill: string) => {
    setDraft((prev) => {
      const exists = prev.skills.some(
        (s) => s.toLowerCase() === skill.toLowerCase(),
      );
      return {
        ...prev,
        skills: exists
          ? prev.skills.filter((s) => s.toLowerCase() !== skill.toLowerCase())
          : [...prev.skills, skill],
      };
    });
  };

  const toggleDraftSalaryPreset = (value: string) => {
    setDraft((prev) => ({
      ...prev,
      salaryRange: prev.salaryRange === value ? "" : value,
      minSalaryMil: SALARY_SLIDER_MIN,
      maxSalaryMil: SALARY_SLIDER_MAX,
    }));
  };

  const handleResetDraft = () => {
    setDraft({
      capBac: "",
      hinhThucLamViec: "",
      loaiHinh: "",
      yeuCauKinhNghiem: "",
      salaryRange: "",
      skills: [],
      moHinhCongTy: "",
      postedWithin: "",
      minSalaryMil: SALARY_SLIDER_MIN,
      maxSalaryMil: SALARY_SLIDER_MAX,
      sortBy: "NEWEST",
    });
  };

  const handleApplyModal = () => {
    const hasCustomSlider =
      !draft.salaryRange &&
      (draft.minSalaryMil > SALARY_SLIDER_MIN ||
        draft.maxSalaryMil < SALARY_SLIDER_MAX);

    onApplyMultiple({
      capBac: draft.capBac || undefined,
      hinhThucLamViec: draft.hinhThucLamViec || undefined,
      loaiHinh: draft.loaiHinh || undefined,
      yeuCauKinhNghiem: draft.yeuCauKinhNghiem || undefined,
      salaryRange: draft.salaryRange || undefined,
      skills: draft.skills.length > 0 ? draft.skills.join(",") : undefined,
      moHinhCongTy: draft.moHinhCongTy || undefined,
      postedWithin: draft.postedWithin || undefined,
      mucLuongMin:
        hasCustomSlider && draft.minSalaryMil > SALARY_SLIDER_MIN
          ? String(draft.minSalaryMil * MILLION)
          : undefined,
      mucLuongMax:
        hasCustomSlider && draft.maxSalaryMil < SALARY_SLIDER_MAX
          ? String(draft.maxSalaryMil * MILLION)
          : undefined,
      sortBy: draft.sortBy || "NEWEST",
    });
    setIsModalOpen(false);
  };

  const hasCustomSalaryQuery = Boolean(
    filters.mucLuongMin || filters.mucLuongMax,
  );
  const salaryPresetLabel =
    SALARY_RANGES.find((r) => r.value === filters.salaryRange)?.label || "";

  return (
    <>
      <div className="mb-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-lg sm:text-xl font-bold text-text-primary tracking-tight">
            {totalResults} việc làm IT{" "}
            {filters.thanhPho ? `tại ${filters.thanhPho}` : "tại Việt Nam"}
            {filters.keyword ? (
              <span className="text-primary">
                {" "}
                • &ldquo;{filters.keyword}&rdquo;
              </span>
            ) : null}
          </h2>

          {activeCount > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
            >
              <RotateCcw size={13} />
              <span>Xóa {activeCount} bộ lọc</span>
            </button>
          )}
        </div>

        <div className="bg-surface-card border border-border-default rounded-xl px-3.5 py-2.5 shadow-xs flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <select
                aria-label="Cấp bậc"
                value={filters.capBac || ""}
                onChange={(e) => onFilterChange("capBac", e.target.value)}
                className={cn(
                  "h-9 pl-3.5 pr-8 rounded-full border text-xs sm:text-sm font-medium outline-none appearance-none cursor-pointer transition-colors",
                  filters.capBac
                    ? "border-primary bg-primary-light/70 text-primary"
                    : "border-border-default bg-surface-card text-text-primary hover:border-border-strong",
                )}
              >
                <option value="">Cấp bậc</option>
                {LEVELS.map((lvl) => (
                  <option key={lvl.value} value={lvl.value}>
                    {lvl.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={14}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
              />
            </div>

            <div className="relative">
              <select
                aria-label="Hình thức làm việc"
                value={filters.hinhThucLamViec || ""}
                onChange={(e) =>
                  onFilterChange("hinhThucLamViec", e.target.value)
                }
                className={cn(
                  "h-9 pl-3.5 pr-8 rounded-full border text-xs sm:text-sm font-medium outline-none appearance-none cursor-pointer transition-colors",
                  filters.hinhThucLamViec
                    ? "border-primary bg-primary-light/70 text-primary"
                    : "border-border-default bg-surface-card text-text-primary hover:border-border-strong",
                )}
              >
                <option value="">Hình thức</option>
                {WORK_MODELS.map((wm) => (
                  <option key={wm.value} value={wm.value}>
                    {wm.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={14}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
              />
            </div>

            <div className="relative">
              <select
                aria-label="Mức lương"
                value={filters.salaryRange || ""}
                onChange={(e) => {
                  onApplyMultiple({
                    salaryRange: e.target.value || undefined,
                    mucLuongMin: undefined,
                    mucLuongMax: undefined,
                  });
                }}
                className={cn(
                  "h-9 pl-3.5 pr-8 rounded-full border text-xs sm:text-sm font-medium outline-none appearance-none cursor-pointer transition-colors",
                  filters.salaryRange || hasCustomSalaryQuery
                    ? "border-primary bg-primary-light/70 text-primary"
                    : "border-border-default bg-surface-card text-text-primary hover:border-border-strong",
                )}
              >
                <option value="">
                  {hasCustomSalaryQuery && !salaryPresetLabel
                    ? "Mức lương (Tùy chỉnh)"
                    : "Mức lương"}
                </option>
                {SALARY_RANGES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={14}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
              />
            </div>

            <div className="relative">
              <select
                aria-label="Kinh nghiệm"
                value={
                  filters.yeuCauKinhNghiem !== undefined
                    ? String(filters.yeuCauKinhNghiem)
                    : ""
                }
                onChange={(e) =>
                  onFilterChange("yeuCauKinhNghiem", e.target.value)
                }
                className={cn(
                  "h-9 pl-3.5 pr-8 rounded-full border text-xs sm:text-sm font-medium outline-none appearance-none cursor-pointer transition-colors",
                  filters.yeuCauKinhNghiem !== undefined
                    ? "border-primary bg-primary-light/70 text-primary"
                    : "border-border-default bg-surface-card text-text-primary hover:border-border-strong",
                )}
              >
                <option value="">Kinh nghiệm</option>
                {EXPERIENCES.map((exp) => (
                  <option key={exp.value} value={exp.value}>
                    {exp.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={14}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
              />
            </div>

            <div className="relative">
              <select
                aria-label="Sắp xếp theo"
                value={filters.sortBy || "NEWEST"}
                onChange={(e) => onFilterChange("sortBy", e.target.value)}
                className="h-9 pl-3.5 pr-8 rounded-full border border-border-default bg-surface-card text-text-primary hover:border-border-strong text-xs sm:text-sm font-medium outline-none appearance-none cursor-pointer transition-colors"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={14}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={openModal}
            className={cn(
              "inline-flex items-center gap-2 h-9 px-3.5 rounded-lg border text-xs sm:text-sm font-semibold transition-colors shrink-0",
              activeCount > 0
                ? "border-primary bg-primary-light/60 text-primary hover:bg-primary-light"
                : "border-border-default bg-surface-card text-text-primary hover:border-primary hover:text-primary",
            )}
          >
            <Filter size={15} />
            <span>Bộ lọc</span>
            {activeCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-primary text-white text-[11px] font-bold tabular-nums">
                {activeCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {isModalOpen && (
        <JobFilterModal
          draft={draft}
          onClose={() => setIsModalOpen(false)}
          onToggleValue={toggleDraftValue}
          onToggleSkill={toggleDraftSkill}
          onToggleSalaryPreset={toggleDraftSalaryPreset}
          onMinSliderChange={(value) =>
            setDraft((prev) => ({
              ...prev,
              salaryRange: "",
              minSalaryMil: Math.min(value, prev.maxSalaryMil - 5),
            }))
          }
          onMaxSliderChange={(value) =>
            setDraft((prev) => ({
              ...prev,
              salaryRange: "",
              maxSalaryMil: Math.max(value, prev.minSalaryMil + 5),
            }))
          }
          onSortChange={(value) =>
            setDraft((prev) => ({ ...prev, sortBy: value }))
          }
          onReset={handleResetDraft}
          onApply={handleApplyModal}
        />
      )}
    </>
  );
}
