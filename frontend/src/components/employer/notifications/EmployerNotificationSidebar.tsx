"use client";

import React, { useSyncExternalStore } from "react";
import toast from "react-hot-toast";
import {
  BellRing,
  Briefcase,
  CalendarClock,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { EmployerNotificationCategory } from "@viecngon/types";

const PREF_STORAGE_KEY = "viecngon_employer_notification_prefs_v1";

interface NotificationPrefs {
  emailNewCandidate: boolean;
  interviewReminder: boolean;
  jobAndCampaignAlerts: boolean;
}

const DEFAULT_PREFS: NotificationPrefs = {
  emailNewCandidate: true,
  interviewReminder: true,
  jobAndCampaignAlerts: true,
};

let cachedRaw: string | null = null;
let cachedParsed: NotificationPrefs = DEFAULT_PREFS;
const listeners = new Set<() => void>();

function subscribePrefs(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getPrefsSnapshot(): NotificationPrefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(PREF_STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    cachedParsed = raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : DEFAULT_PREFS;
    return cachedParsed;
  } catch {
    return DEFAULT_PREFS;
  }
}

function getServerPrefsSnapshot(): NotificationPrefs {
  return DEFAULT_PREFS;
}

function savePref(key: keyof NotificationPrefs, nextValue: boolean) {
  const current = getPrefsSnapshot();
  const updated = { ...current, [key]: nextValue };
  try {
    const serialized = JSON.stringify(updated);
    window.localStorage.setItem(PREF_STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedParsed = updated;
  } catch {
    // Ignore storage quota errors
  }
  listeners.forEach((l) => l());
  toast.success("Đã lưu tùy chọn thông báo");
}

interface EmployerNotificationSidebarProps {
  unreadSummary: {
    CANDIDATE: number;
    INTERVIEW: number;
    JOB: number;
    PERMISSION_AND_CAMPAIGN: number;
  };
  onSelectSummaryCategory: (
    category: EmployerNotificationCategory | "PERMISSION_SYSTEM",
  ) => void;
}

export function EmployerNotificationSidebar({
  unreadSummary,
  onSelectSummaryCategory,
}: EmployerNotificationSidebarProps) {
  const prefs = useSyncExternalStore(
    subscribePrefs,
    getPrefsSnapshot,
    getServerPrefsSnapshot,
  );

  const summaryRows = [
    {
      key: "CANDIDATE" as const,
      label: "Ứng viên mới",
      count: unreadSummary.CANDIDATE,
      icon: Users,
      iconClass: "bg-primary-light text-primary",
      pillClass: "bg-primary-light text-primary",
    },
    {
      key: "INTERVIEW" as const,
      label: "Lịch phỏng vấn",
      count: unreadSummary.INTERVIEW,
      icon: CalendarClock,
      iconClass: "bg-warning-light text-warning-text",
      pillClass: "bg-warning-light text-warning-text",
    },
    {
      key: "JOB" as const,
      label: "Kiểm duyệt tin",
      count: unreadSummary.JOB,
      icon: Briefcase,
      iconClass: "bg-success-light text-success-text",
      pillClass: "bg-success-light text-success-text",
    },
    {
      key: "PERMISSION_SYSTEM" as const,
      label: "Phân quyền & Gói dịch vụ",
      count: unreadSummary.PERMISSION_AND_CAMPAIGN,
      icon: ShieldCheck,
      iconClass: "bg-info-light text-info-text",
      pillClass: "bg-info-light text-info-text",
    },
  ];

  const prefItems: Array<{
    key: keyof NotificationPrefs;
    label: string;
    caption: string;
  }> = [
    {
      key: "emailNewCandidate",
      label: "Email khi có ứng viên mới",
      caption: "Gửi tức thì khi AI Match đạt trên 80%",
    },
    {
      key: "interviewReminder",
      label: "Nhắc lịch phỏng vấn trước 30 phút",
      caption: "Thông báo kèm liên kết Google Meet",
    },
    {
      key: "jobAndCampaignAlerts",
      label: "Cập nhật duyệt tin & chiến dịch VIP",
      caption: "Báo cáo hiệu quả và nhắc gia hạn",
    },
  ];

  return (
    <aside className="xl:col-span-4 space-y-5">
      <div className="bg-surface-card border border-border-default rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-text-primary">
            Tóm tắt chưa đọc
          </h2>
          <span className="text-xs font-medium text-text-muted">Hiện có</span>
        </div>

        <div className="divide-y divide-border-default">
          {summaryRows.map((row) => {
            const Icon = row.icon;
            return (
              <button
                key={row.key}
                type="button"
                onClick={() => onSelectSummaryCategory(row.key)}
                className="w-full py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 text-left hover:bg-surface-page/70 rounded-lg px-2 -mx-2 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${row.iconClass}`}
                  >
                    <Icon size={15} />
                  </span>
                  <span className="text-sm font-medium text-text-secondary truncate">
                    {row.label}
                  </span>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums shrink-0 ${
                    row.count > 0
                      ? row.pillClass
                      : "bg-surface-muted text-text-muted"
                  }`}
                >
                  {row.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-surface-card border border-border-default rounded-xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <BellRing size={16} className="text-primary" />
          <h2 className="text-base font-bold text-text-primary">
            Tùy chọn nhận thông báo
          </h2>
        </div>

        <div className="space-y-4">
          {prefItems.map((pref) => {
            const enabled = prefs[pref.key];
            return (
              <div
                key={pref.key}
                className="flex items-start justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-text-primary leading-snug">
                    {pref.label}
                  </p>
                  <p className="text-xs text-text-muted mt-0.5">
                    {pref.caption}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={pref.label}
                  onClick={() => savePref(pref.key, !enabled)}
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                    enabled ? "bg-primary" : "bg-border-strong"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                      enabled ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
