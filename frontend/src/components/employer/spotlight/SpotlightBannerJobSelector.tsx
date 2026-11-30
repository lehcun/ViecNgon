"use client";

import { ArrowDown, ArrowUp, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SpotlightBannerConfigResponse } from "@viecngon/types";

interface SpotlightBannerJobSelectorProps {
  availableJobs: SpotlightBannerConfigResponse["availableJobs"];
  selectedJobIds: string[];
  onToggleJob: (jobId: string) => void;
  onMoveJob: (jobId: string, direction: "up" | "down") => void;
  onClearAll: () => void;
}

export default function SpotlightBannerJobSelector({
  availableJobs,
  selectedJobIds,
  onToggleJob,
  onMoveJob,
  onClearAll,
}: SpotlightBannerJobSelectorProps) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div>
          <h4 className="text-sm font-semibold text-text-primary">
            Chọn việc làm hiển thị trên Banner (0 → 5 vị trí)
          </h4>
          <p className="text-xs text-text-muted">
            Bạn có thể chọn từ 0 đến 5 việc làm đang tuyển và sắp xếp thứ tự ưu
            tiên hiển thị.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-full bg-primary-light text-primary text-xs font-bold tabular-nums">
            Đã chọn: {selectedJobIds.length}/5
          </span>
          {selectedJobIds.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="text-xs font-semibold text-danger-text hover:underline"
            >
              Bỏ chọn hết (0 tin)
            </button>
          )}
        </div>
      </div>

      {availableJobs.length === 0 ? (
        <div className="p-4 rounded-xl border border-dashed border-border-default text-xs text-text-muted text-center">
          Công ty hiện chưa có tin tuyển dụng nào ở trạng thái Đang tuyển.
        </div>
      ) : (
        <div className="border border-border-default rounded-xl divide-y divide-border-default max-h-56 overflow-y-auto bg-surface-page/50">
          {availableJobs.map((job) => {
            const orderIdx = selectedJobIds.indexOf(job.id);
            const isChecked = orderIdx !== -1;
            const isDisabled = !isChecked && selectedJobIds.length >= 5;

            return (
              <div
                key={job.id}
                className={cn(
                  "px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors",
                  isChecked ? "bg-primary-light/35" : "bg-surface-card",
                  isDisabled && "opacity-55",
                )}
              >
                <button
                  type="button"
                  disabled={isDisabled}
                  onClick={() => onToggleJob(job.id)}
                  className="flex-1 flex items-center gap-3 text-left min-w-0 disabled:cursor-not-allowed"
                >
                  <span
                    className={cn(
                      "w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors",
                      isChecked
                        ? "bg-primary border-primary text-white"
                        : "border-border-strong bg-surface-card",
                    )}
                  >
                    {isChecked && <Check size={13} />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-text-primary truncate">
                      {job.title}
                    </p>
                    {job.city && (
                      <p className="text-xs text-text-muted truncate">
                        {job.city}
                      </p>
                    )}
                  </div>
                </button>

                {isChecked && (
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-[11px] font-bold text-primary mr-1 tabular-nums">
                      #{orderIdx + 1}
                    </span>
                    <button
                      type="button"
                      aria-label="Đưa lên trên"
                      disabled={orderIdx === 0}
                      onClick={() => onMoveJob(job.id, "up")}
                      className="w-7 h-7 rounded-md border border-border-default bg-surface-card flex items-center justify-center text-text-secondary hover:text-primary disabled:opacity-40"
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      aria-label="Đưa xuống dưới"
                      disabled={orderIdx === selectedJobIds.length - 1}
                      onClick={() => onMoveJob(job.id, "down")}
                      className="w-7 h-7 rounded-md border border-border-default bg-surface-card flex items-center justify-center text-text-secondary hover:text-primary disabled:opacity-40"
                    >
                      <ArrowDown size={13} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
