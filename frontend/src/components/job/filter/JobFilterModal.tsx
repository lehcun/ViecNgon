"use client";

import React from "react";
import { Check, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  COMPANY_MODELS,
  EXPERIENCES,
  FilterDraftState,
  JOB_TYPES,
  LEVELS,
  POPULAR_SKILL_FILTERS,
  POSTED_WITHIN_OPTIONS,
  SALARY_RANGES,
  SALARY_SLIDER_MAX,
  SALARY_SLIDER_MIN,
  SORT_OPTIONS,
  WORK_MODELS,
} from "./jobFilterConstants";

interface JobFilterModalProps {
  draft: FilterDraftState;
  onClose: () => void;
  onToggleValue: (
    field:
      | "capBac"
      | "hinhThucLamViec"
      | "loaiHinh"
      | "yeuCauKinhNghiem"
      | "moHinhCongTy"
      | "postedWithin",
    value: string,
  ) => void;
  onToggleSkill: (skill: string) => void;
  onToggleSalaryPreset: (value: string) => void;
  onMinSliderChange: (value: number) => void;
  onMaxSliderChange: (value: number) => void;
  onSortChange: (value: string) => void;
  onReset: () => void;
  onApply: () => void;
}

interface ChipGroupProps {
  title: string;
  options: Array<{ label: string; value: string }>;
  selectedValue: string;
  onSelect: (value: string) => void;
  alwaysShowPlus?: boolean;
}

function FilterChipGroup({
  title,
  options,
  selectedValue,
  onSelect,
  alwaysShowPlus = true,
}: ChipGroupProps) {
  return (
    <div>
      <h4 className="text-sm font-bold text-text-primary mb-3">{title}</h4>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const selected = selectedValue === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onSelect(opt.value)}
              className={cn(
                "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-sm font-medium transition-colors",
                selected
                  ? "border-primary bg-primary-light text-primary font-semibold"
                  : "border-border-default bg-surface-card text-text-secondary hover:border-border-strong",
              )}
            >
              <span>{opt.label}</span>
              {selected ? (
                <Check size={14} />
              ) : alwaysShowPlus ? (
                <Plus size={14} />
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function JobFilterModal({
  draft,
  onClose,
  onToggleValue,
  onToggleSkill,
  onToggleSalaryPreset,
  onMinSliderChange,
  onMaxSliderChange,
  onSortChange,
  onReset,
  onApply,
}: JobFilterModalProps) {
  const skillOptions = Array.from(
    new Set([...POPULAR_SKILL_FILTERS, ...draft.skills]),
  );
  const activeSalaryLabel =
    draft.salaryRange === "NEGOTIABLE"
      ? "Thỏa thuận"
      : draft.salaryRange
        ? SALARY_RANGES.find((r) => r.value === draft.salaryRange)?.label
        : `${draft.minSalaryMil} triệu - ${draft.maxSalaryMil}${draft.maxSalaryMil >= SALARY_SLIDER_MAX ? "+" : ""} triệu VNĐ`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="job-filter-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
    >
      <button
        type="button"
        aria-label="Đóng bộ lọc"
        tabIndex={-1}
        onClick={onClose}
        className="fixed inset-0 bg-transparent cursor-default"
      />
      <div className="relative z-10 w-full max-w-2xl bg-surface-card rounded-2xl border border-border-default shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
        <div className="px-6 py-4 border-b border-border-default flex items-center justify-between bg-surface-card">
          <h3
            id="job-filter-modal-title"
            className="text-lg font-bold text-text-primary"
          >
            Bộ lọc
          </h3>
          <button
            type="button"
            aria-label="Đóng bộ lọc"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-surface-muted transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto">
          <FilterChipGroup
            title="Cấp bậc"
            options={LEVELS}
            selectedValue={draft.capBac}
            onSelect={(val) => onToggleValue("capBac", val)}
          />

          <FilterChipGroup
            title="Hình thức làm việc"
            options={WORK_MODELS}
            selectedValue={draft.hinhThucLamViec}
            onSelect={(val) => onToggleValue("hinhThucLamViec", val)}
          />

          <div>
            <h4 className="text-sm font-bold text-text-primary mb-3">
              Mức lương
            </h4>

            <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-4">
              <span className="text-sm font-medium text-text-primary min-w-43.75 tabular-nums">
                {activeSalaryLabel}
              </span>

              <div className="relative flex-1 h-9 rounded-full border border-border-default bg-surface-page px-3 flex items-center">
                <div className="relative w-full h-1.5 bg-border-default rounded-full">
                  <div
                    className="absolute top-0 bottom-0 rounded-full bg-success"
                    style={{
                      left: `${draft.minSalaryMil}%`,
                      right: `${100 - draft.maxSalaryMil}%`,
                    }}
                  />
                  <input
                    type="range"
                    aria-label="Mức lương tối thiểu (triệu VNĐ)"
                    min={SALARY_SLIDER_MIN}
                    max={SALARY_SLIDER_MAX}
                    step={5}
                    value={draft.minSalaryMil}
                    onChange={(e) => onMinSliderChange(Number(e.target.value))}
                    className="pointer-events-none absolute inset-0 w-full h-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-success [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:cursor-pointer"
                  />
                  <input
                    type="range"
                    aria-label="Mức lương tối đa (triệu VNĐ)"
                    min={SALARY_SLIDER_MIN}
                    max={SALARY_SLIDER_MAX}
                    step={5}
                    value={draft.maxSalaryMil}
                    onChange={(e) => onMaxSliderChange(Number(e.target.value))}
                    className="pointer-events-none absolute inset-0 w-full h-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-success [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {SALARY_RANGES.map((range) => {
                const selected = draft.salaryRange === range.value;
                return (
                  <button
                    key={range.value}
                    type="button"
                    onClick={() => onToggleSalaryPreset(range.value)}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-sm font-medium transition-colors",
                      selected
                        ? "border-primary bg-primary-light text-primary font-semibold"
                        : "border-border-default bg-surface-card text-text-secondary hover:border-border-strong",
                    )}
                  >
                    <span>{range.label}</span>
                    {selected ? <Check size={14} /> : <Plus size={14} />}
                  </button>
                );
              })}
            </div>
          </div>

          <FilterChipGroup
            title="Kinh nghiệm"
            options={EXPERIENCES}
            selectedValue={draft.yeuCauKinhNghiem}
            onSelect={(val) => onToggleValue("yeuCauKinhNghiem", val)}
          />

          <FilterChipGroup
            title="Loại hình công việc"
            options={JOB_TYPES}
            selectedValue={draft.loaiHinh}
            onSelect={(val) => onToggleValue("loaiHinh", val)}
          />

          <FilterChipGroup
            title="Mô hình công ty"
            options={COMPANY_MODELS}
            selectedValue={draft.moHinhCongTy}
            onSelect={(val) => onToggleValue("moHinhCongTy", val)}
          />

          <FilterChipGroup
            title="Thời gian đăng"
            options={POSTED_WITHIN_OPTIONS}
            selectedValue={draft.postedWithin}
            onSelect={(val) => onToggleValue("postedWithin", val)}
          />

          <div>
            <h4 className="text-sm font-bold text-text-primary mb-3">
              Kỹ năng chuyên môn
            </h4>
            <div className="flex flex-wrap gap-2">
              {skillOptions.map((skill) => {
                const selected = draft.skills.some(
                  (s) => s.toLowerCase() === skill.toLowerCase(),
                );
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => onToggleSkill(skill)}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-sm font-medium transition-colors",
                      selected
                        ? "border-primary bg-primary-light text-primary font-semibold"
                        : "border-border-default bg-surface-card text-text-secondary hover:border-border-strong",
                    )}
                  >
                    <span>{skill}</span>
                    {selected ? <Check size={14} /> : <Plus size={14} />}
                  </button>
                );
              })}
            </div>
          </div>

          <FilterChipGroup
            title="Sắp xếp theo"
            options={SORT_OPTIONS}
            selectedValue={draft.sortBy}
            onSelect={onSortChange}
            alwaysShowPlus={false}
          />
        </div>

        <div className="px-6 py-4 border-t border-border-default bg-surface-card flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onReset}
            className="text-sm font-semibold text-primary hover:underline"
          >
            Đặt lại bộ lọc
          </button>

          <button
            type="button"
            onClick={onApply}
            className="px-8 py-2.5 rounded-lg bg-primary hover:bg-primary-hover active:bg-primary-active text-white text-sm font-semibold transition-colors shadow-xs"
          >
            Áp dụng
          </button>
        </div>
      </div>
    </div>
  );
}
