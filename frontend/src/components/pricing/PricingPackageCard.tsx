"use client";

import React from "react";
import {
  Check,
  Crown,
  Flame,
  Loader2,
  ShoppingBag,
  Sparkles,
  Star,
} from "lucide-react";
import type { PackageResponse } from "@viecngon/types";
import { formatVnd } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface PricingPackageCardProps {
  pkg: PackageResponse;
  index?: number;
  totalCount?: number;
  isPurchasing: boolean;
  disabled: boolean;
  onPurchase: (pkg: PackageResponse) => void;
}

function renderTierTitle(title: string, isPopular: boolean, isDiamond: boolean) {
  const clean = title.split(" /")[0].trim();
  const accentMatch = clean.match(/\b(Plus|VIP|Kim Cương|Diamond)\s*$/i);
  if (!accentMatch) {
    return <span>{clean}</span>;
  }
  const suffix = accentMatch[0];
  const prefix = clean.slice(0, clean.length - suffix.length).trimEnd();
  return (
    <>
      <span>{prefix} </span>
      <span
        className={cn(
          isPopular
            ? "text-vip"
            : isDiamond
              ? "text-primary"
              : "text-danger-text",
        )}
      >
        {suffix}
      </span>
    </>
  );
}

export default function PricingPackageCard({
  pkg,
  index = 0,
  totalCount = 4,
  isPurchasing,
  disabled,
  onPurchase,
}: PricingPackageCardProps) {
  const level = pkg.priorityLevel ?? 1;
  const isPopular = Boolean(pkg.isPopular);
  const isVip = level === 3;
  const isDiamond = level >= 4;
  const isHighlighted = isPopular || isDiamond;

  const badgeLabel =
    pkg.badgeText ||
    (isPopular
      ? "Phổ biến nhất"
      : isDiamond
        ? "Giá trị nhất"
        : isVip
          ? "VIP Đẩy Tin"
          : null);

  const isFirst = index === 0;
  const isLast = index === totalCount - 1;
  const isOddSurface = !isHighlighted && index % 2 === 0;

  return (
    <div
      className={cn(
        "relative h-full flex flex-col border transition-colors duration-200",
        isHighlighted
          ? "bg-surface-card border-border-strong z-10"
          : isOddSurface
            ? "bg-surface-muted/70 border-border-default hover:bg-surface-card"
            : "bg-surface-card border-border-default",
        badgeLabel
          ? "rounded-b-2xl rounded-t-none lg:rounded-none mt-7 lg:mt-0"
          : "rounded-2xl lg:rounded-none",
        !badgeLabel && isFirst && "lg:rounded-tl-2xl lg:rounded-bl-2xl",
        !badgeLabel && isLast && "lg:rounded-tr-2xl lg:rounded-br-2xl",
        badgeLabel && isFirst && "lg:rounded-bl-2xl",
        badgeLabel && isLast && "lg:rounded-br-2xl",
        index > 0 && "lg:-ml-px",
      )}
    >
      {badgeLabel && (
        <div
          className={cn(
            "absolute -top-7.5 -left-px -right-px h-7.5 rounded-t-xl text-white text-[11px] font-bold px-3 flex items-center justify-center gap-1.5 uppercase tracking-wider whitespace-nowrap shadow-xs",
            isPopular
              ? "bg-vip"
              : isDiamond
                ? "bg-primary"
                : "bg-danger",
          )}
        >
          {isPopular && <Star size={12} className="fill-white shrink-0" />}
          {isDiamond && <Crown size={12} className="shrink-0" />}
          {isVip && !isPopular && !isDiamond && (
            <Flame size={12} className="fill-white shrink-0" />
          )}
          <span>{badgeLabel}</span>
        </div>
      )}

      <div className="p-5 sm:p-6 flex-1 flex flex-col">
        {/* Khối đầu căn thẳng hàng giữa các cột */}
        <div className="flex flex-col justify-between min-h-48 pb-5 border-b border-border-default">
          <div>
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-lg font-bold text-text-primary leading-snug">
                {renderTierTitle(pkg.tieuDe, isPopular, isDiamond)}
              </h3>
              {pkg.loaiQuangCao && (
                <span
                  className={cn(
                    "text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wide shrink-0 border",
                    isDiamond
                      ? "bg-primary-light text-primary border-primary-subtle"
                      : isPopular || isVip
                        ? "bg-vip-light text-vip border-vip-border"
                        : "bg-surface-card text-text-secondary border-border-default",
                  )}
                >
                  {pkg.loaiQuangCao.replace("_", " ")}
                </span>
              )}
            </div>

            <p className="text-xs text-text-muted leading-relaxed mt-1.5 line-clamp-2 min-h-8">
              {pkg.description ||
                `Gói hiển thị ${pkg.thoiGianHieuLuc} ngày dành cho ${pkg.soLuotDangTin} tin tuyển dụng.`}
            </p>
          </div>

          <div className="mt-4">
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold text-text-primary tabular-nums">
                {pkg.gia === 0 ? "Miễn phí" : formatVnd(pkg.gia)}
              </span>
            </div>
            <p className="text-xs font-medium text-text-secondary mt-0.5 tabular-nums">
              {pkg.soLuotDangTin} tin tuyển dụng · {pkg.thoiGianHieuLuc} ngày
            </p>

            <button
              type="button"
              onClick={() => onPurchase(pkg)}
              disabled={disabled}
              className={cn(
                "mt-4 w-full h-10 px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer",
                "bg-surface-card text-primary border border-primary hover:bg-primary hover:text-white shadow-xs",
                "disabled:opacity-50 disabled:cursor-not-allowed",
              )}
            >
              {isPurchasing ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Đang xử lý...</span>
                </>
              ) : (
                <>
                  <ShoppingBag size={15} />
                  <span>Chọn {pkg.tieuDe.split(" /")[0]}</span>
                </>
              )}
            </button>

            <div
              className={cn(
                "items-center",
                pkg.inheritedFrom
                  ? "mt-3 flex lg:min-h-8"
                  : "hidden lg:flex lg:mt-3 lg:min-h-8",
              )}
            >
              {pkg.inheritedFrom && (
                <div className="w-full px-2.5 py-1.5 rounded-lg bg-primary-light/70 border border-primary/15 text-[11px] font-semibold text-primary flex items-center gap-1.5">
                  <Sparkles size={12} className="shrink-0" />
                  <span className="truncate">{pkg.inheritedFrom}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Danh sách quyền lợi */}
        <div className="pt-5 space-y-3 flex-1">
          <p className="text-[11px] font-bold text-text-muted uppercase tracking-wider">
            Quyền lợi đặc biệt:
          </p>

          <ul className="space-y-2.5">
            {pkg.features.map((feat, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 text-xs sm:text-[13px] text-text-secondary leading-relaxed"
              >
                <span className="w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-white bg-primary">
                  <Check size={10} strokeWidth={3} />
                </span>
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
