"use client";

import React, { useSyncExternalStore } from "react";
import { Crown, UserCheck } from "lucide-react";
import type { EmployerCompanyRole } from "@viecngon/types";
import { cn } from "@/lib/utils";

const subscribeNoop = () => () => {};

interface EmployerRoleBadgeProps {
  role: EmployerCompanyRole;
  companyName?: string | null;
  variant?: "dark" | "light";
  compact?: boolean;
  className?: string;
}

export function EmployerRoleBadge({
  role,
  companyName,
  variant = "light",
  compact = false,
  className,
}: EmployerRoleBadgeProps) {
  const isHydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );

  if (!isHydrated) {
    return (
      <span
        data-testid="employer-role-badge"
        aria-hidden="true"
        className={cn(
          "inline-block h-6 w-36 rounded-full bg-surface-subtle animate-pulse",
          className,
        )}
      />
    );
  }

  const isOwner = role === "OWNER";

  const toneClass = isOwner
    ? variant === "dark"
      ? "bg-amber-400/20 text-amber-200 border-amber-400/60 shadow-xs"
      : "bg-amber-100 text-amber-900 border-amber-300"
    : variant === "dark"
      ? "bg-sky-400/20 text-sky-100 border-sky-400/60 shadow-xs"
      : "bg-primary-light text-primary border-primary/35";

  const label = isOwner
    ? compact
      ? "OWNER • Quản trị"
      : "Quản trị viên công ty • OWNER"
    : compact
      ? "HR tuyển dụng"
      : companyName
        ? `HR tuyển dụng • ${companyName}`
        : "HR tuyển dụng";

  return (
    <span
      data-testid="employer-role-badge"
      data-role={role}
      className={cn(
        "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap",
        toneClass,
        className,
      )}
    >
      {isOwner ? (
        <Crown size={13} className="shrink-0" />
      ) : (
        <UserCheck size={13} className="shrink-0" />
      )}
      <span className="truncate max-w-60">{label}</span>
    </span>
  );
}
