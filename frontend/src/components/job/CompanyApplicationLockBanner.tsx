"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Briefcase,
  Clock,
  XCircle,
} from "lucide-react";
import type { CompanyApplicationLock } from "@viecngon/types";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDateVN } from "@/lib/formatters";

interface CompanyApplicationLockBannerProps {
  lock: CompanyApplicationLock;
  variant?: "inline" | "card";
}

function getLockVisualMeta(reason: CompanyApplicationLock["reason"]) {
  if (reason === "RECENTLY_HIRED") {
    return {
      toneClasses: "bg-info-light border-info-border text-info-text",
      heading: "Đã trúng tuyển gần đây tại công ty này",
      Icon: Award,
    };
  }
  if (reason === "RECENTLY_REJECTED") {
    return {
      toneClasses: "bg-danger-light border-danger-border text-danger-text",
      heading: "Hồ sơ gần đây chưa phù hợp tại công ty này",
      Icon: XCircle,
    };
  }
  return {
    toneClasses: "bg-warning-light border-warning-border text-warning-text",
    heading: "Đang có hồ sơ xử lý tại công ty này",
    Icon: AlertTriangle,
  };
}

export function CompanyApplicationLockBanner({
  lock,
  variant = "inline",
}: CompanyApplicationLockBannerProps) {
  const appliedHref = `/my-jobs/applied?applicationId=${encodeURIComponent(lock.applicationId)}`;
  const { toneClasses, heading, Icon } = getLockVisualMeta(lock.reason);
  const showEligibleDate =
    (lock.reason === "RECENTLY_HIRED" || lock.reason === "RECENTLY_REJECTED") &&
    Boolean(lock.eligibleAt);

  if (variant === "card") {
    return (
      <div
        data-testid="company-application-lock-banner"
        className={`p-6 rounded-xl border text-center space-y-4 mt-4 ${toneClasses}`}
      >
        <Icon size={40} className="mx-auto shrink-0" />
        <div className="space-y-2">
          <h2 className="text-lg font-bold text-text-main">{heading}</h2>
          <div className="flex justify-center">
            <StatusBadge type="application" status={lock.status} />
          </div>
          <p className="text-sm text-text-secondary max-w-lg mx-auto leading-relaxed">
            {lock.message}
          </p>
          {showEligibleDate && lock.eligibleAt && (
            <p className="text-xs font-semibold text-text-primary">
              Ngày có thể ứng tuyển lại: {formatDateVN(lock.eligibleAt)}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/jobs"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-border-default bg-surface-card text-text-main text-sm font-semibold hover:bg-surface-subtle transition-colors"
          >
            <Briefcase size={15} />
            <span>Khám phá công ty khác</span>
          </Link>
          <Link
            href={appliedHref}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold transition-colors"
          >
            <span>Xem đơn đã ứng tuyển</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="company-application-lock-banner"
      className={`flex-1 min-w-0 rounded-xl border p-3.5 text-left ${toneClasses}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Icon size={16} className="shrink-0" />
        <span className="text-xs sm:text-sm font-bold text-text-primary">
          {heading}
        </span>
        <StatusBadge type="application" status={lock.status} />
      </div>
      <p className="text-xs sm:text-sm text-text-secondary leading-relaxed mt-1.5">
        {lock.message}
      </p>
      {showEligibleDate && lock.eligibleAt && (
        <p className="text-xs font-semibold text-text-primary mt-1">
          Có thể ứng tuyển lại từ ngày: {formatDateVN(lock.eligibleAt)}
        </p>
      )}
      <Link
        href={appliedHref}
        className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-primary hover:underline mt-2"
      >
        <span>Xem hồ sơ đã nộp</span>
        <ArrowRight size={14} />
      </Link>
    </div>
  );
}

interface ReapplyCooldownBannerProps {
  status?: string | null;
  applicationId?: string | null;
  eligibleAt: string;
  variant?: "inline" | "card";
}

export function ReapplyCooldownBanner({
  status,
  applicationId,
  eligibleAt,
  variant = "inline",
}: ReapplyCooldownBannerProps) {
  const isWithdrawn = status === "DA_RUT";
  const dateText = formatDateVN(eligibleAt);
  const appliedHref = applicationId
    ? `/my-jobs/applied?applicationId=${encodeURIComponent(applicationId)}`
    : "/my-jobs/applied";
  const toneClasses = isWithdrawn
    ? "bg-surface-subtle border-border-default text-text-secondary"
    : "bg-danger-light border-danger-border text-danger-text";
  const heading = isWithdrawn
    ? "Đã rút đơn khỏi vị trí này"
    : "Hồ sơ tại vị trí này chưa phù hợp";
  const message = isWithdrawn
    ? `Bạn đã rút đơn khỏi vị trí này. Bạn có thể ứng tuyển lại từ ngày ${dateText}.`
    : `Hồ sơ của bạn ở vị trí này chưa phù hợp. Bạn có thể ứng tuyển lại từ ngày ${dateText}.`;

  if (variant === "card") {
    return (
      <div
        data-testid="reapply-cooldown-banner"
        className={`p-6 rounded-xl border text-center space-y-4 mt-4 ${toneClasses}`}
      >
        <Clock size={40} className="mx-auto shrink-0" />
        <div className="space-y-2">
          <h2 className="text-lg font-bold text-text-main">{heading}</h2>
          {status && (
            <div className="flex justify-center">
              <StatusBadge type="application" status={status} />
            </div>
          )}
          <p className="text-sm text-text-secondary max-w-lg mx-auto leading-relaxed">
            {message}
          </p>
          <p className="text-xs font-semibold text-text-primary">
            Ngày có thể ứng tuyển lại: {dateText}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/jobs"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-border-default bg-surface-card text-text-main text-sm font-semibold hover:bg-surface-subtle transition-colors"
          >
            <Briefcase size={15} />
            <span>Khám phá việc làm khác</span>
          </Link>
          <Link
            href={appliedHref}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold transition-colors"
          >
            <span>Xem đơn đã ứng tuyển</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="reapply-cooldown-banner"
      className={`flex-1 min-w-0 rounded-xl border p-3.5 text-left ${toneClasses}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Clock size={16} className="shrink-0" />
        <span className="text-xs sm:text-sm font-bold text-text-primary">
          {heading}
        </span>
        {status && <StatusBadge type="application" status={status} />}
      </div>
      <p className="text-xs sm:text-sm text-text-secondary leading-relaxed mt-1.5">
        {message}
      </p>
      <p className="text-xs font-semibold text-text-primary mt-1">
        Có thể ứng tuyển lại từ ngày: {dateText}
      </p>
      <Link
        href={appliedHref}
        className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-primary hover:underline mt-2"
      >
        <span>Xem hồ sơ đã nộp</span>
        <ArrowRight size={14} />
      </Link>
    </div>
  );
}
