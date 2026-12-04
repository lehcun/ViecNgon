"use client";

import React from "react";
import { Check } from "lucide-react";

export type TodayQuickFilterKey = "unreviewed" | "interviews" | "highAi" | null;

interface ApplicationsTodayStripProps {
  activeQuickFilter: TodayQuickFilterKey;
  onToggleQuickFilter: (key: Exclude<TodayQuickFilterKey, null>) => void;
  unreviewedCount: number;
  highMatchUnreviewedCount: number;
  todayInterviewsCount: number;
  todayInterviewTimes: string[];
  hasOnlineInterviewToday: boolean;
  highAiCount: number;
}

export function ApplicationsTodayStrip({
  activeQuickFilter,
  onToggleQuickFilter,
  unreviewedCount,
  highMatchUnreviewedCount,
  todayInterviewsCount,
  todayInterviewTimes,
  hasOnlineInterviewToday,
  highAiCount,
}: ApplicationsTodayStripProps) {
  const interviewSubtitle =
    todayInterviewsCount > 0
      ? `${todayInterviewTimes.slice(0, 3).join(" & ") || "Trong hôm nay"} • ${
          hasOnlineInterviewToday ? "Google Meet sẵn sàng" : "Phỏng vấn trực tiếp"
        }`
      : "Chưa có lịch phỏng vấn hôm nay";

  const unreviewedSubtitle =
    unreviewedCount > 0
      ? highMatchUnreviewedCount > 0
        ? `AI gợi ý ${highMatchUnreviewedCount} ứng viên ≥ 85% phù hợp`
        : "Kiểm tra và phản hồi sớm cho ứng viên"
      : "Tất cả hồ sơ mới đã được kiểm tra";

  const cards = [
    {
      key: "unreviewed" as const,
      dotClass: "bg-ai",
      title: `${unreviewedCount} hồ sơ mới chưa xem`,
      subtitle: unreviewedSubtitle,
      accentSubtitle: highMatchUnreviewedCount > 0 && unreviewedCount > 0,
    },
    {
      key: "interviews" as const,
      dotClass: "bg-primary",
      title: `${todayInterviewsCount} lịch phỏng vấn hôm nay`,
      subtitle: interviewSubtitle,
      accentSubtitle: false,
    },
    {
      key: "highAi" as const,
      dotClass: "bg-success",
      title: `${highAiCount} ứng viên AI phù hợp cao`,
      subtitle: "Độ phù hợp AI ≥ 80% trên các tin đang lọc",
      accentSubtitle: false,
    },
  ];

  return (
    <section
      aria-label="Việc cần xử lý hôm nay"
      className="grid grid-cols-1 md:grid-cols-3 gap-3"
    >
      {cards.map((card) => {
        const isActive = activeQuickFilter === card.key;
        return (
          <button
            key={card.key}
            type="button"
            aria-pressed={isActive}
            onClick={() => onToggleQuickFilter(card.key)}
            className={`text-left rounded-xl p-4 border transition-all cursor-pointer ${
              isActive
                ? "bg-primary-light/60 border-2 border-primary shadow-xs"
                : "bg-surface-card border-border-default hover:border-border-strong hover:shadow-xs"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${card.dotClass}`}
                />
                <span className="text-sm font-bold text-text-primary truncate">
                  {card.title}
                </span>
              </div>
              {isActive && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary text-white text-[11px] font-semibold shrink-0">
                  <Check size={11} />
                  Đang lọc
                </span>
              )}
            </div>
            <p
              className={`text-xs mt-1.5 pl-4.5 truncate ${
                card.accentSubtitle
                  ? "text-ai font-semibold"
                  : "text-text-muted"
              }`}
            >
              {card.subtitle}
            </p>
          </button>
        );
      })}
    </section>
  );
}
