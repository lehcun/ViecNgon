"use client";

import React, { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface CompanyLogoProps {
  src?: string | null;
  name?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  shape?: "rounded" | "circle";
  className?: string;
}

const SIZE_MAP: Record<NonNullable<CompanyLogoProps["size"]>, string> = {
  sm: "w-10 h-10 text-xs",
  md: "w-12 h-12 text-sm",
  lg: "w-16 h-16 text-lg",
  xl: "w-20 h-20 text-xl",
};

const SIZE_PX_MAP: Record<NonNullable<CompanyLogoProps["size"]>, string> = {
  sm: "40px",
  md: "48px",
  lg: "64px",
  xl: "80px",
};

function isValidLogoSrc(src?: string | null): src is string {
  if (!src) return false;
  const trimmed = src.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/")
  );
}

function getInitials(name?: string | null): string {
  if (!name) return "VN";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function CompanyLogo({
  src,
  name,
  size = "md",
  shape = "rounded",
  className,
}: CompanyLogoProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const shapeClass = shape === "circle" ? "rounded-full" : "rounded-lg";
  const validSrc = isValidLogoSrc(src) ? src : null;
  const showFallback = !validSrc || failedSrc === validSrc;

  return (
    <div
      className={cn(
        "relative shrink-0 border border-border-default bg-surface-card flex items-center justify-center overflow-hidden",
        SIZE_MAP[size],
        shapeClass,
        showFallback && "bg-primary-light text-primary font-bold",
        className,
      )}
    >
      {showFallback ? (
        <span aria-hidden="true">{getInitials(name)}</span>
      ) : (
        <Image
          src={validSrc}
          alt={name ? `Logo ${name}` : "Logo"}
          fill
          unoptimized
          sizes={SIZE_PX_MAP[size]}
          className="object-cover"
          onError={() => setFailedSrc(validSrc)}
        />
      )}
    </div>
  );
}
