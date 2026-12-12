"use client";

import React from "react";
import Image from "next/image";
import {
  Award,
  Briefcase,
  Building2,
  Clock,
  ExternalLink,
  Globe,
  Images,
  Star,
  ThumbsUp,
  Users,
} from "lucide-react";
import type { CompanyDetailResponse } from "@viecngon/types";
import { sanitizeRichHtml, toSafeHttpUrl } from "@/lib/formatters";
import CompanyBranchesMap from "./CompanyBranchesMap";

function CountryFlagIcon({ country }: { country?: string | null }) {
  const normalized = (country || "").toLowerCase();

  if (
    normalized.includes("việt nam") ||
    normalized.includes("vietnam") ||
    normalized.includes("viet nam") ||
    !country
  ) {
    return (
      <svg
        viewBox="0 0 24 24"
        className="w-4 h-4 rounded-full shrink-0 border border-border-default"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="12" fill="#da251d" />
        <polygon
          points="12,5.5 13.7,10.2 18.6,10.2 14.6,13.1 16.1,17.8 12,14.9 7.9,17.8 9.4,13.1 5.4,10.2 10.3,10.2"
          fill="#ffff00"
        />
      </svg>
    );
  }
  if (
    normalized.includes("hàn") ||
    normalized.includes("korea") ||
    normalized.includes("han quoc")
  ) {
    return (
      <svg
        viewBox="0 0 24 24"
        className="w-4 h-4 rounded-full shrink-0 border border-border-default"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="12" fill="#ffffff" />
        <path d="M12 7a5 5 0 0 1 0 10 2.5 2.5 0 0 1 0-5 2.5 2.5 0 0 0 0-5z" fill="#cd2e3a" />
        <path d="M12 17a5 5 0 0 1 0-10 2.5 2.5 0 0 1 0 5 2.5 2.5 0 0 0 0 5z" fill="#0047a0" />
      </svg>
    );
  }
  if (normalized.includes("nhật") || normalized.includes("japan")) {
    return (
      <svg
        viewBox="0 0 24 24"
        className="w-4 h-4 rounded-full shrink-0 border border-border-default"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="12" fill="#ffffff" />
        <circle cx="12" cy="12" r="5" fill="#bc002d" />
      </svg>
    );
  }
  if (normalized.includes("singapore")) {
    return (
      <svg
        viewBox="0 0 24 24"
        className="w-4 h-4 rounded-full shrink-0 border border-border-default"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="12" fill="#ffffff" />
        <path d="M0 12a12 12 0 0 1 24 0z" fill="#ef3340" />
        <circle cx="8" cy="7.5" r="2.5" fill="#ffffff" />
      </svg>
    );
  }
  return <Globe size={15} className="text-primary shrink-0" />;
}

interface CompanyDetailAboutTabProps {
  company: CompanyDetailResponse;
  averageRating: number;
  recommendPercent: number;
  onOpenLightbox: (url: string) => void;
}

export function CompanyDetailAboutTab({
  company,
  averageRating,
  recommendPercent,
  onOpenLightbox,
}: CompanyDetailAboutTabProps) {
  const awards = company.awards ?? [];
  const introImages = company.sectionImages?.introImages ?? [];
  const cultureImages = company.sectionImages?.cultureImages ?? [];
  const branches = company.branches ?? [];

  return (
    <>
      <div className="bg-surface-card rounded-xl border border-border-default p-6">
        <div className="pb-3.5 mb-5 border-b border-dashed border-border-default">
          <h2 className="border-l-4 border-primary pl-3.5 pr-6 py-1.5 rounded-r-lg bg-linear-to-r from-primary-light via-primary-light/35 to-transparent text-lg sm:text-xl font-bold text-text-primary">
            Thông tin chung
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-y-6 gap-x-6 text-sm">
          <div className="min-w-0">
            <p className="text-xs text-text-muted mb-1.5 flex items-center gap-1.5">
              <Building2 size={14} /> Mô hình công ty
            </p>
            <p className="font-semibold text-text-primary truncate" title={company.companyModel || "Chưa cập nhật"}>
              {company.companyModel || "Chưa cập nhật"}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-xs text-text-muted mb-1.5 flex items-center gap-1.5">
              <Briefcase size={14} /> Lĩnh vực công ty
            </p>
            <p className="font-semibold text-text-primary truncate" title={company.industry || "Công nghệ thông tin"}>
              {company.industry || "Công nghệ thông tin"}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-xs text-text-muted mb-1.5 flex items-center gap-1.5">
              <Users size={14} /> Quy mô công ty
            </p>
            <p className="font-semibold text-text-primary truncate" title={company.size || "Chưa cập nhật"}>
              {company.size || "Chưa cập nhật"}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-xs text-text-muted mb-1.5 flex items-center gap-1.5">
              <Globe size={14} /> Quốc gia
            </p>
            <div className="font-semibold text-text-primary flex items-center gap-2 min-w-0" title={company.country || "Việt Nam"}>
              <CountryFlagIcon country={company.country} />
              <span className="truncate">{company.country || "Việt Nam"}</span>
            </div>
          </div>
          <div className="min-w-0">
            <p className="text-xs text-text-muted mb-1.5 flex items-center gap-1.5">
              <Clock size={14} /> Thời gian làm việc
            </p>
            <p className="font-semibold text-text-primary truncate" title={company.workingTime || "Đang cập nhật"}>
              {company.workingTime || "Đang cập nhật"}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-xs text-text-muted mb-1.5 flex items-center gap-1.5">
              <Clock size={14} /> Làm việc ngoài giờ
            </p>
            <p className="font-semibold text-text-primary truncate" title={company.otPolicy || "Đang cập nhật"}>
              {company.otPolicy || "Đang cập nhật"}
            </p>
          </div>
        </div>
      </div>

      {awards.length > 0 && (
        <div className="relative overflow-hidden rounded-xl border border-amber-300/80 bg-linear-to-br from-amber-50/90 via-[#fffaf0] to-orange-50/75 p-6">
          <div aria-hidden="true" className="pointer-events-none absolute -right-4 -bottom-6 text-amber-500/12">
            <Award size={180} strokeWidth={1.2} />
          </div>
          <h2 className="relative text-lg font-bold text-amber-700 mb-4 flex items-center gap-2">
            <Award size={20} className="text-amber-600" />
            <span>Giải thưởng</span>
          </h2>
          <div className="relative space-y-2.5">
            {awards.map((awardTitle, index) => (
              <div
                key={`${awardTitle}-${index}`}
                className="flex items-center justify-between bg-surface-card px-4 py-3.5 rounded-lg border border-amber-100/90 shadow-2xs gap-4"
              >
                <div className="font-semibold text-text-primary text-sm flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 bg-amber-50 border border-amber-200 rounded-full flex items-center justify-center text-amber-600 shrink-0">
                    <Award size={16} />
                  </div>
                  <span className="truncate">{awardTitle}</span>
                </div>
                {(company.reviewSummary?.totalReviews ?? 0) > 0 && (
                  <div className="flex items-center gap-4 text-xs font-semibold shrink-0">
                    <span className="inline-flex items-center gap-1 text-text-primary tabular-nums">
                      <Star size={14} className="text-amber-400" fill="currentColor" />
                      {averageRating.toFixed(1)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-success-text tabular-nums">
                      <ThumbsUp size={14} /> {recommendPercent}%
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
          <p className="relative mt-4 text-xs text-text-secondary leading-relaxed">
            Ghi nhận về thành tựu và môi trường làm việc của doanh nghiệp.
          </p>
        </div>
      )}

      <div className="bg-surface-card rounded-xl border border-border-default p-6">
        <div className="pb-3.5 mb-5 border-b border-dashed border-border-default">
          <h2 className="border-l-4 border-primary pl-3.5 pr-6 py-1.5 rounded-r-lg bg-linear-to-r from-primary-light via-primary-light/35 to-transparent text-lg sm:text-xl font-bold text-text-primary">
            Giới thiệu công ty
          </h2>
        </div>
        {company.description ? (
          <div
            className="prose prose-sm prose-slate max-w-none text-text-secondary leading-relaxed mb-6"
            dangerouslySetInnerHTML={{
              __html: sanitizeRichHtml(company.description),
            }}
          />
        ) : (
          <p className="text-sm text-text-muted italic mb-6">
            Chưa có mô tả chi tiết về công ty.
          </p>
        )}

        {introImages.length > 0 && (
          <div className="mb-6">
            <p className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Images size={14} className="text-primary" />
              Không gian &amp; Hình ảnh công ty
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {introImages.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => onOpenLightbox(imgUrl)}
                  className="relative aspect-video rounded-xl overflow-hidden border border-border-default bg-surface-muted group"
                >
                  <Image
                    src={imgUrl}
                    alt={`Hình ảnh ${company.name} ${idx + 1}`}
                    fill
                    unoptimized
                    sizes="(max-width: 640px) 50vw, 260px"
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </button>
              ))}
            </div>
          </div>
        )}

        {(() => {
          const safeWebsiteUrl = toSafeHttpUrl(company.website, true);
          if (!safeWebsiteUrl) return null;
          return (
            <div className="bg-surface-page border border-border-default rounded-lg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-text-primary flex items-center gap-2 mb-0.5">
                  <Globe size={16} className="text-primary" /> Website chính thức
                </h3>
                <p className="text-xs text-text-muted">
                  Tìm hiểu thêm về sản phẩm và văn hóa doanh nghiệp
                </p>
              </div>
              <a
                href={safeWebsiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-9 inline-flex items-center gap-1.5 px-4 bg-surface-card border border-primary text-primary text-xs font-semibold rounded-lg hover:bg-primary-light transition-colors shrink-0"
              >
                <span>Truy cập website</span>
                <ExternalLink size={14} />
              </a>
            </div>
          );
        })()}
      </div>

      {(company.expertise || company.skills.length > 0) && (
        <div className="bg-surface-card rounded-xl border border-border-default p-6">
          <div className="pb-3.5 mb-5 border-b border-dashed border-border-default">
            <h2 className="border-l-4 border-primary pl-3.5 pr-6 py-1.5 rounded-r-lg bg-linear-to-r from-primary-light via-primary-light/35 to-transparent text-lg sm:text-xl font-bold text-text-primary">
              Chuyên môn của chúng tôi
            </h2>
          </div>
          {company.expertise && company.expertise.includes("<") ? (
            <div
              className="prose prose-sm prose-slate max-w-none text-text-secondary leading-relaxed"
              dangerouslySetInnerHTML={{
                __html: sanitizeRichHtml(company.expertise),
              }}
            />
          ) : (
            <div className="flex flex-wrap gap-2">
              {company.skills.map((skill) => (
                <span
                  key={skill}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary-light text-primary border border-primary-subtle"
                >
                  {skill}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {(company.benefits || cultureImages.length > 0) && (
        <div className="bg-surface-card rounded-xl border border-border-default p-6">
          <div className="pb-3.5 mb-5 border-b border-dashed border-border-default">
            <h2 className="border-l-4 border-primary pl-3.5 pr-6 py-1.5 rounded-r-lg bg-linear-to-r from-primary-light via-primary-light/35 to-transparent text-lg sm:text-xl font-bold text-text-primary">
              Phúc lợi &amp; Đãi ngộ
            </h2>
          </div>
          {company.benefits && (
            <div
              className="prose prose-sm prose-slate max-w-none text-text-secondary leading-relaxed"
              dangerouslySetInnerHTML={{
                __html: sanitizeRichHtml(company.benefits),
              }}
            />
          )}
          {cultureImages.length > 0 && (
            <div className={company.benefits ? "mt-6" : ""}>
              <p className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <Images size={14} className="text-primary" />
                Hoạt động văn hóa &amp; Sự kiện
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {cultureImages.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => onOpenLightbox(imgUrl)}
                    className="relative aspect-video rounded-xl overflow-hidden border border-border-default bg-surface-muted group"
                  >
                    <Image
                      src={imgUrl}
                      alt={`Văn hóa ${company.name} ${idx + 1}`}
                      fill
                      unoptimized
                      sizes="(max-width: 640px) 50vw, 260px"
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {company.aboutMe && (
        <div className="bg-surface-card rounded-xl border border-border-default p-6">
          <div className="pb-3.5 mb-5 border-b border-dashed border-border-default">
            <h2 className="border-l-4 border-primary pl-3.5 pr-6 py-1.5 rounded-r-lg bg-linear-to-r from-primary-light via-primary-light/35 to-transparent text-lg sm:text-xl font-bold text-text-primary">
              Văn hóa &amp; Con người
            </h2>
          </div>
          <div
            className="prose prose-sm prose-slate max-w-none text-text-secondary leading-relaxed"
            dangerouslySetInnerHTML={{
              __html: sanitizeRichHtml(company.aboutMe),
            }}
          />
        </div>
      )}

      <CompanyBranchesMap branches={branches} companyName={company.name} />
    </>
  );
}
