"use client";

import React from "react";
import {
  Check,
  ChevronRight,
  Mail,
  MessageSquareText,
  Star,
  ThumbsUp,
} from "lucide-react";
import type { CompanyReviewItem } from "@viecngon/types";
import { cn } from "@/lib/utils";

function formatMonthYearVN(dateInput: string | Date): string {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "Gần đây";
  return `Tháng ${d.getMonth() + 1} ${d.getFullYear()}`;
}

interface CompanyDetailSidebarProps {
  companyName: string;
  latestReview: CompanyReviewItem | null;
  showLatestReview: boolean;
  isFollowing: boolean;
  isTogglingFollow: boolean;
  followerCount: number;
  onViewReviews: () => void;
  onToggleFollow: () => void;
  hideFollowCta?: boolean;
}

export function CompanyDetailSidebar({
  companyName,
  latestReview,
  showLatestReview,
  isFollowing,
  isTogglingFollow,
  followerCount,
  onViewReviews,
  onToggleFollow,
  hideFollowCta = false,
}: CompanyDetailSidebarProps) {
  return (
    <>
      {showLatestReview && (
        <div className="bg-surface-card rounded-xl border border-border-default p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-base font-bold text-text-primary">
              Đánh giá mới nhất
            </h3>
            <button
              type="button"
              onClick={onViewReviews}
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary hover:underline"
            >
              <span>Xem tất cả</span>
              <ChevronRight size={14} />
            </button>
          </div>

          {latestReview ? (
            <div className="bg-surface-page rounded-xl border border-border-default p-4 space-y-2.5">
              <p className="text-xs text-text-muted italic">
                {formatMonthYearVN(latestReview.createdAt)}
              </p>
              <p className="text-sm font-semibold text-text-primary line-clamp-2">
                {latestReview.title}
              </p>
              <div className="flex items-center gap-2">
                <div className="flex items-center text-amber-400">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <Star
                      key={idx}
                      size={14}
                      fill={
                        idx < Math.round(latestReview.rating)
                          ? "currentColor"
                          : "none"
                      }
                      className={
                        idx < Math.round(latestReview.rating)
                          ? "text-amber-400"
                          : "text-border-strong"
                      }
                    />
                  ))}
                </div>
                <span className="text-xs font-bold text-text-primary tabular-nums">
                  {latestReview.rating}
                </span>
              </div>
              {latestReview.recommend && (
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-success-text pt-0.5">
                  <ThumbsUp size={13} />
                  <span>Khuyến khích</span>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-surface-page rounded-xl border border-dashed border-border-default p-4 text-center space-y-2">
              <MessageSquareText
                size={20}
                className="mx-auto text-text-placeholder"
              />
              <p className="text-sm font-semibold text-text-primary">
                Chưa có đánh giá công khai
              </p>
              <p className="text-xs text-text-muted">
                Hãy là người đầu tiên chia sẻ trải nghiệm làm việc tại{" "}
                {companyName}.
              </p>
            </div>
          )}
        </div>
      )}

      {!hideFollowCta && (
        <div className="rounded-xl border border-primary-subtle bg-linear-to-br from-primary-light/85 via-surface-card to-primary-light/40 p-6 shadow-2xs">
          <h3 className="text-base font-bold text-text-primary leading-snug mb-2">
            Nhận thông báo việc làm qua email từ{" "}
            <span className="text-primary">{companyName}</span>
          </h3>
          <p className="text-xs sm:text-sm text-text-secondary leading-relaxed mb-4">
            Nhận thông báo qua email khi công ty này đăng việc làm mới phù hợp
            với hồ sơ của bạn.
          </p>
          <button
            type="button"
            onClick={onToggleFollow}
            disabled={isTogglingFollow}
            className={cn(
              "w-full h-10 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors border",
              isFollowing
                ? "bg-primary text-white border-primary hover:bg-primary-hover"
                : "bg-surface-card text-primary border-primary hover:bg-primary hover:text-white",
            )}
          >
            {isFollowing ? <Check size={16} /> : <Mail size={16} />}
            <span>{isFollowing ? "Đang theo dõi" : "Theo dõi"}</span>
          </button>
          {followerCount > 0 && (
            <p className="mt-2.5 text-center text-xs text-text-muted tabular-nums">
              {followerCount.toLocaleString("vi-VN")} người đang theo dõi
            </p>
          )}
        </div>
      )}
    </>
  );
}
