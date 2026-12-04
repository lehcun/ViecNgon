"use client";

import React from "react";
import type { AdminAuditLogSummary } from "@viecngon/types";
import { Activity, AlertTriangle, ShieldCheck, XOctagon } from "lucide-react";

interface AdminAuditLogsKpiBarProps {
  summary?: AdminAuditLogSummary;
  isLoading: boolean;
}

export default function AdminAuditLogsKpiBar({
  summary,
  isLoading,
}: AdminAuditLogsKpiBarProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="bg-surface-card border border-border-default rounded-xl p-4 animate-pulse flex items-center justify-between"
          >
            <div className="space-y-2">
              <div className="h-3.5 w-28 bg-surface-subtle rounded" />
              <div className="h-7 w-16 bg-surface-subtle rounded" />
            </div>
            <div className="w-10 h-10 rounded-xl bg-surface-subtle" />
          </div>
        ))}
      </div>
    );
  }

  const cards = [
    {
      label: "Tổng sự kiện",
      value: summary?.total ?? 0,
      icon: Activity,
      toneClass: "bg-info-light text-info-text border-info-border",
    },
    {
      label: "Cảnh báo bảo mật",
      value: summary?.securityAlerts ?? 0,
      icon: AlertTriangle,
      toneClass: "bg-warning-light text-warning-text border-warning-border",
    },
    {
      label: "Thao tác Admin",
      value: summary?.adminActions ?? 0,
      icon: ShieldCheck,
      toneClass: "bg-primary-light text-primary border-primary-subtle",
    },
    {
      label: "Thao tác lỗi",
      value: summary?.failedActions ?? 0,
      icon: XOctagon,
      toneClass: "bg-danger-light text-danger-text border-danger-border",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="bg-surface-card border border-border-default rounded-xl p-4 shadow-xs flex items-center justify-between gap-3"
          >
            <div>
              <p className="text-xs font-medium text-text-muted">
                {card.label}
              </p>
              <p className="text-2xl font-bold text-text-primary mt-1 tabular-nums">
                {card.value.toLocaleString("vi-VN")}
              </p>
            </div>
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${card.toneClass}`}
            >
              <Icon size={18} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
