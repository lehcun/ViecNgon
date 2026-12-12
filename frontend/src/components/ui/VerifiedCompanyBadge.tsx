"use client";

import React from "react";
import { BadgeCheck } from "lucide-react";
import { cn } from "@/lib/utils";

interface VerifiedCompanyBadgeProps {
  compact?: boolean;
  darkBg?: boolean;
  className?: string;
}

export function VerifiedCompanyBadge({
  compact = false,
  darkBg = false,
  className,
}: VerifiedCompanyBadgeProps) {
  return (
    <span
      title="Doanh nghiệp đã xác thực MST & Giấy phép kinh doanh"
      className={cn(
        "inline-flex items-center gap-1 rounded-full font-semibold shrink-0 border",
        compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-xs",
        darkBg
          ? "bg-success/20 text-emerald-200 border-emerald-400/40"
          : "bg-success-soft text-success-text border-success-border",
        className,
      )}
    >
      <BadgeCheck size={compact ? 12 : 14} className="shrink-0" />
      <span className="sr-only">Doanh nghiệp đã xác thực</span>
    </span>
  );
}
