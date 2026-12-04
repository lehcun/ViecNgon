"use client";

import React from "react";
import {
  BadgeCheck,
  Briefcase,
  Clock,
  ListFilter,
  RotateCcw,
  Search,
  X,
} from "lucide-react";

export const EMPLOYER_JOB_STATUS_TABS = [
  { key: "ALL", label: "Tất cả", dotColor: "bg-slate-400" },
  {
    key: "DA_DUYET",
    label: "Đang hiển thị / Đã duyệt",
    dotColor: "bg-success",
  },
  { key: "CHO_DUYET", label: "Chờ duyệt", dotColor: "bg-warning" },
  { key: "HET_HAN", label: "Hết hạn", dotColor: "bg-danger" },
  { key: "DA_AN", label: "Đã ẩn / Tạm dừng", dotColor: "bg-slate-400" },
  { key: "TU_CHOI", label: "Bị từ chối", dotColor: "bg-danger" },
  { key: "NHAP", label: "Nháp", dotColor: "bg-slate-400" },
] as const;

export interface EmployerJobStatusCounts {
  ALL: number;
  DA_DUYET: number;
  CHO_DUYET: number;
  HET_HAN: number;
  DA_AN: number;
  TU_CHOI?: number;
  TU_CHUOI: number;
  NHAP: number;
}

interface EmployerJobsStatsAndFiltersProps {
  counts: EmployerJobStatusCounts;
  currentStatus: string;
  searchInput: string;
  currentSortBy: string;
  onTabChange: (status: string) => void;
  onSearchInputChange: (value: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  onClearSearch: () => void;
  onSortChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
}

export default function EmployerJobsStatsAndFilters({
  counts,
  currentStatus,
  searchInput,
  currentSortBy,
  onTabChange,
  onSearchInputChange,
  onSearchSubmit,
  onClearSearch,
  onSortChange,
}: EmployerJobsStatsAndFiltersProps) {
  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface-card rounded-xl p-4 border border-border-default shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-text-muted font-semibold uppercase tracking-wider block">
              Tổng số tin
            </span>
            <span className="text-2xl font-bold text-text-main">
              {counts.ALL}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-primary-light text-primary flex items-center justify-center">
            <Briefcase size={19} />
          </div>
        </div>

        <div className="bg-surface-card rounded-xl p-4 border border-border-default shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-success-text font-semibold uppercase tracking-wider block">
              Đang hiển thị
            </span>
            <span className="text-2xl font-bold text-success-text">
              {counts.DA_DUYET}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-success-light text-success-text flex items-center justify-center">
            <BadgeCheck size={19} />
          </div>
        </div>

        <div className="bg-surface-card rounded-xl p-4 border border-border-default shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-warning-text font-semibold uppercase tracking-wider block">
              Chờ duyệt
            </span>
            <span className="text-2xl font-bold text-warning-text">
              {counts.CHO_DUYET}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-warning-light text-warning-text flex items-center justify-center">
            <Clock size={19} />
          </div>
        </div>

        <div className="bg-surface-card rounded-xl p-4 border border-border-default shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-danger-text font-semibold uppercase tracking-wider block">
              Hết hạn
            </span>
            <span className="text-2xl font-bold text-danger-text">
              {counts.HET_HAN}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-danger-soft text-danger-text flex items-center justify-center">
            <RotateCcw size={19} />
          </div>
        </div>
      </div>

      <div className="bg-surface-card rounded-xl border border-border-default shadow-xs p-4 space-y-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-border-subtle scrollbar-none">
          {EMPLOYER_JOB_STATUS_TABS.map((tab) => {
            const isSelected = currentStatus === tab.key;
            const count =
              tab.key === "TU_CHOI"
                ? (counts.TU_CHOI ?? counts.TU_CHUOI ?? 0)
                : (counts[tab.key as keyof typeof counts] ?? 0);

            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onTabChange(tab.key)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-primary text-white"
                    : "text-text-secondary hover:bg-surface-subtle hover:text-text-main"
                }`}
              >
                {!isSelected && (
                  <span className={`w-2 h-2 rounded-full ${tab.dotColor}`} />
                )}
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                    isSelected
                      ? "bg-white/25 text-white"
                      : "bg-surface-subtle text-text-muted"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <form
            onSubmit={onSearchSubmit}
            className="relative flex-1 max-w-md"
          >
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-subtle"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => onSearchInputChange(e.target.value)}
              placeholder="Tìm theo tiêu đề tin, vị trí, thành phố..."
              className="w-full h-10 pl-10 pr-9 text-xs bg-surface-subtle border border-border-default rounded-lg outline-none focus:bg-surface-card focus:ring-2 focus:ring-primary/15 focus:border-primary transition-all text-text-main"
            />
            {searchInput && (
              <button
                type="button"
                onClick={onClearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle hover:text-text-main p-0.5 cursor-pointer"
              >
                <X size={15} />
              </button>
            )}
          </form>

          <div className="flex items-center gap-2">
            <ListFilter size={15} className="text-text-subtle" />
            <select
              value={currentSortBy}
              onChange={onSortChange}
              className="h-10 text-xs font-semibold text-text-main bg-surface-subtle border border-border-default rounded-lg px-3 outline-none focus:bg-surface-card focus:border-primary cursor-pointer"
            >
              <option value="newest">Mới đăng nhất</option>
              <option value="expiring_soon">Sắp hết hạn</option>
              <option value="most_viewed">Lượt xem nhiều nhất</option>
            </select>
          </div>
        </div>
      </div>
    </>
  );
}
