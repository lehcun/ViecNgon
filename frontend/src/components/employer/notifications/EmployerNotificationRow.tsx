"use client";

import React from "react";
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  Check,
  CheckCircle2,
  ExternalLink,
  Megaphone,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import type {
  EmployerNotificationCategory,
  NotificationItemResponse,
} from "@viecngon/types";
import { formatRelativeTimeVN } from "@/lib/formatters";
import {
  classifyEmployerNotification,
  extractAiScoreBadge,
  extractMeetUrl,
  resolveEmployerNotificationTarget,
} from "@/lib/employer-notifications";
import { StatusBadge, getAiScoreTone } from "@/components/ui/StatusBadge";

interface EmployerNotificationRowProps {
  item: NotificationItemResponse;
  onNavigate: (item: NotificationItemResponse, href: string) => void;
  onMarkAsRead: (id: string) => void;
  onDelete: (id: string) => void;
}

function getCategoryVisual(
  category: EmployerNotificationCategory,
  title: string,
) {
  const lower = title.toLowerCase();
  if (category === "CANDIDATE") {
    return {
      icon: Users,
      boxClass: "bg-primary-light text-primary border-primary-subtle",
    };
  }
  if (category === "INTERVIEW") {
    return {
      icon: CalendarClock,
      boxClass: "bg-warning-light text-warning-text border-warning-border",
    };
  }
  if (category === "JOB") {
    if (lower.includes("chỉnh sửa") || lower.includes("từ chối")) {
      return {
        icon: AlertTriangle,
        boxClass: "bg-danger-light text-danger-text border-danger-border",
      };
    }
    return {
      icon: CheckCircle2,
      boxClass: "bg-success-light text-success-text border-success-border",
    };
  }
  if (category === "PERMISSION") {
    return {
      icon: ShieldCheck,
      boxClass: "bg-info-light text-info-text border-info-border",
    };
  }
  if (category === "CAMPAIGN") {
    return {
      icon: Megaphone,
      boxClass: "bg-vip-light text-vip border-vip-border",
    };
  }
  return {
    icon: Bell,
    boxClass: "bg-surface-muted text-text-secondary border-border-default",
  };
}

export function EmployerNotificationRow({
  item,
  onNavigate,
  onMarkAsRead,
  onDelete,
}: EmployerNotificationRowProps) {
  const isUnread = item.status === "CHUA_DOC";
  const category = classifyEmployerNotification(item);
  const { href, ctaLabel } = resolveEmployerNotificationTarget(item, category);
  const aiScore = extractAiScoreBadge(item);
  const meetUrl = extractMeetUrl(item);
  const { icon: Icon, boxClass } = getCategoryVisual(category, item.title);
  const isClickable = Boolean(href || isUnread);

  const handleRowActivate = () => {
    if (href) {
      onNavigate(item, href);
      return;
    }
    if (isUnread) {
      onMarkAsRead(item.id);
    }
  };

  return (
    <div
      className={`group px-5 py-4 flex items-start justify-between gap-4 transition-colors ${
        isUnread
          ? "bg-primary-light/45 border-l-3 border-l-primary hover:bg-primary-light/70"
          : "bg-surface-card hover:bg-surface-page/80"
      }`}
    >
      <div
        role={isClickable ? "button" : undefined}
        tabIndex={isClickable ? 0 : undefined}
        onClick={isClickable ? handleRowActivate : undefined}
        onKeyDown={
          isClickable
            ? (e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleRowActivate();
                }
              }
            : undefined
        }
        className={`flex items-start gap-3.5 min-w-0 flex-1 text-left ${
          isClickable ? "cursor-pointer" : "cursor-default"
        }`}
      >
        <div
          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${boxClass}`}
        >
          <Icon size={18} />
        </div>

        <div className="min-w-0 flex-1">
          <p
            className={`text-sm leading-snug ${
              isUnread
                ? "font-bold text-text-primary"
                : "font-semibold text-text-secondary"
            }`}
          >
            {item.title}
          </p>
          <p className="text-xs text-text-muted mt-1 leading-relaxed line-clamp-2">
            {item.content}
          </p>

          {(aiScore !== null || meetUrl || ctaLabel) && (
            <div className="flex flex-wrap items-center gap-2.5 mt-2.5">
              {aiScore !== null && (
                <StatusBadge
                  type="custom"
                  tone={getAiScoreTone(aiScore)}
                  label={`AI Match ${aiScore}%`}
                  icon={<Sparkles size={11} />}
                  className="tabular-nums"
                />
              )}
              {meetUrl && (
                <a
                  href={meetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-surface-muted text-text-primary hover:bg-surface-subtle border border-border-default transition-colors"
                >
                  <ExternalLink size={11} />
                  <span>Mở Google Meet</span>
                </a>
              )}
              {ctaLabel && (
                <span className="text-xs font-semibold text-primary group-hover:underline">
                  {ctaLabel}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col items-end gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium text-text-muted whitespace-nowrap tabular-nums">
            {formatRelativeTimeVN(item.createdAt)}
          </span>
          {isUnread && (
            <span
              title="Chưa đọc"
              className="w-2 h-2 rounded-full bg-primary shrink-0"
            />
          )}
        </div>

        <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
          {isUnread && (
            <button
              type="button"
              title="Đánh dấu đã đọc"
              aria-label="Đánh dấu đã đọc"
              onClick={() => onMarkAsRead(item.id)}
              className="p-1.5 rounded-lg text-text-muted hover:text-primary hover:bg-primary-light transition-colors cursor-pointer"
            >
              <Check size={14} />
            </button>
          )}
          <button
            type="button"
            title="Xóa thông báo"
            aria-label="Xóa thông báo"
            onClick={() => onDelete(item.id)}
            className="p-1.5 rounded-lg text-text-muted hover:text-danger-text hover:bg-danger-soft transition-colors cursor-pointer"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
