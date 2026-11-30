"use client";

import Image from "next/image";
import { ArrowRight, Crown, MapPin } from "lucide-react";
import { CompanyLogo } from "@/components/ui/CompanyLogo";
import { cn } from "@/lib/utils";
import type { SpotlightBannerConfigResponse } from "@viecngon/types";

interface SpotlightBannerPreviewProps {
  config: SpotlightBannerConfigResponse;
  bannerCoverUrl: string;
  bannerCity: string;
  bannerTagline: string;
  bannerBadgeText: string;
  previewJobs: SpotlightBannerConfigResponse["availableJobs"];
}

export default function SpotlightBannerPreview({
  config,
  bannerCoverUrl,
  bannerCity,
  bannerTagline,
  bannerBadgeText,
  previewJobs,
}: SpotlightBannerPreviewProps) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
          Xem trước giao diện hiển thị (/jobs)
        </span>
        <span className="text-xs text-text-muted">
          Đang hiển thị{" "}
          <strong className="text-primary">{previewJobs.length}/5</strong> việc
          làm
        </span>
      </div>

      <div className="bg-surface-card rounded-xl border border-border-default shadow-sm overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-3 relative min-h-34 flex items-center justify-between lg:justify-end">
            {bannerCoverUrl.trim() ? (
              <div className="absolute inset-0 bg-slate-900">
                <Image
                  src={bannerCoverUrl.trim()}
                  alt="Xem trước ảnh nền"
                  fill
                  unoptimized
                  sizes="(max-width: 1024px) 100vw, 240px"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-linear-to-r from-slate-900/45 via-slate-900/20 to-transparent" />
              </div>
            ) : (
              <div className="absolute inset-0 bg-linear-to-br from-slate-900 via-primary-hover to-sky-700" />
            )}

            <div className="absolute top-2.5 left-0 z-10 px-2.5 py-0.5 rounded-r bg-warning text-white text-[11px] font-bold">
              Nhà tuyển dụng nổi bật
            </div>

            <div className="relative z-10 mx-auto lg:mx-0 lg:-mr-8 mt-5 lg:mt-0 w-20 h-20 rounded-xl bg-surface-card border border-border-default shadow-md p-1.5 flex items-center justify-center">
              <CompanyLogo
                src={config.logo}
                name={config.companyName}
                size="md"
                className="border-0 bg-transparent shadow-none"
              />
            </div>
          </div>

          <div
            className={cn(
              "px-4 py-3.5 lg:pl-12 lg:pr-4 flex flex-col justify-center",
              previewJobs.length > 0 ? "lg:col-span-5" : "lg:col-span-9",
            )}
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-bold text-text-primary line-clamp-1">
                {config.companyName}
              </span>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-warning text-white text-[10px] font-extrabold">
                <Crown size={10} className="fill-white" />
                {bannerBadgeText.trim() || "TOP HIRING"}
              </span>
            </div>

            {(bannerCity.trim() || config.defaultCity) && (
              <div className="flex items-center gap-1 text-xs text-text-muted mt-1">
                <MapPin size={12} className="shrink-0" />
                <span>{bannerCity.trim() || config.defaultCity}</span>
              </div>
            )}

            <p className="text-xs text-text-secondary line-clamp-2 mt-1.5">
              {bannerTagline.trim() || config.defaultTagline}
            </p>

            <span className="mt-2 text-xs font-semibold text-primary">
              Xem {config.activeJobsCount} việc làm &gt;
            </span>
          </div>

          {previewJobs.length > 0 && (
            <div className="lg:col-span-4 px-4 py-3.5 border-t lg:border-t-0 lg:border-l border-dashed border-border-default flex flex-col justify-center gap-1.5">
              {previewJobs.map((job) => (
                <div
                  key={job.id}
                  className="flex items-center gap-2 text-xs font-medium text-text-primary"
                >
                  <span className="w-4 h-4 rounded-full border border-danger-border bg-danger-bg/60 text-danger flex items-center justify-center shrink-0">
                    <ArrowRight size={9} />
                  </span>
                  <span className="truncate">{job.title}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
