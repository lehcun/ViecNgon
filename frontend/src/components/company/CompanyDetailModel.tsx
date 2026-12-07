"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Bell, Building2, Check, MapPin, Star, X } from "lucide-react";
import { useParams } from "next/navigation";
import toast from "react-hot-toast";
import {
  useCompanyDetail,
  useCompanyFollow,
  useToggleCompanyFollow,
} from "@/hooks/company/useCompanyDetail";
import { useAuthStore } from "@/store/authStore";
import CompanyJobLists from "./CompanyJobLists";
import CompanyReviewsSection from "./CompanyReviewsSection";
import { CompanyDetailAboutTab } from "./CompanyDetailAboutTab";
import { CompanyDetailJobsTab } from "./CompanyDetailJobsTab";
import { CompanyDetailPostsTab } from "./CompanyDetailPostsTab";
import { CompanyDetailSidebar } from "./CompanyDetailSidebar";
import { CompanyLogo } from "@/components/ui/CompanyLogo";
import { VerifiedCompanyBadge } from "@/components/ui/VerifiedCompanyBadge";
import {
  DetailPaneSkeleton,
  ErrorState,
  JobCardSkeleton,
} from "@/components/ui/StateViews";
import { cn } from "@/lib/utils";

type CompanyDetailTab = "about" | "jobs" | "reviews" | "posts";

export default function CompanyDetailModel() {
  const params = useParams();
  const rawSlug = params.slug;
  const slug = Array.isArray(rawSlug) ? rawSlug[0] : (rawSlug as string);

  const [activeTab, setActiveTab] = useState<CompanyDetailTab>("about");
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  const { user, isAuthenticated } = useAuthStore();
  const isCandidate = isAuthenticated && user?.role === "UNGVIEN";
  const isNonCandidateRole =
    isAuthenticated && Boolean(user?.role && user.role !== "UNGVIEN");

  const { company, isLoading, isError, refetch } = useCompanyDetail(slug);
  const { data: followStatus } = useCompanyFollow(company?.id, isCandidate);
  const { mutate: toggleFollow, isPending: isTogglingFollow } =
    useToggleCompanyFollow(company?.id ?? "", slug);

  const isFollowing = followStatus?.isFollowing ?? company?.isFollowing ?? false;
  const followerCount =
    followStatus?.followerCount ?? company?.followerCount ?? 0;

  const handleToggleFollow = () => {
    if (!company?.id) return;
    if (!isAuthenticated) {
      toast("Vui lòng đăng nhập tài khoản Ứng viên để theo dõi công ty.", {
        icon: "🔐",
      });
      return;
    }
    if (user?.role !== "UNGVIEN") {
      toast("Tính năng Theo dõi công ty chỉ dành cho tài khoản Ứng viên.");
      return;
    }
    toggleFollow();
  };

  if (isLoading) {
    return (
      <div className="bg-surface-page pb-16">
        <div className="bg-primary-dark pt-24 pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-6 animate-pulse">
            <div className="w-20 h-20 rounded-xl bg-white/10 shrink-0" />
            <div className="space-y-3 flex-1">
              <div className="h-8 bg-white/15 rounded w-64" />
              <div className="h-4 bg-white/10 rounded w-48" />
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8">
            <DetailPaneSkeleton />
          </div>
          <div className="lg:col-span-4 space-y-4">
            <JobCardSkeleton />
            <JobCardSkeleton />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !company) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-28">
        <ErrorState
          title="Không tìm thấy thông tin công ty"
          message="Hồ sơ công ty này hiện không khả dụng hoặc đường dẫn không tồn tại."
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const averageRating = company.reviewSummary?.averageRating ?? 0;
  const recommendPercent = company.reviewSummary?.recommendPercent ?? 0;
  const totalReviews = company.reviewSummary?.totalReviews ?? 0;
  const latestReview = company.reviewSummary?.latestReview ?? null;
  const totalPosts = company.totalPosts ?? 0;
  const headerCitiesText =
    company.citiesDisplay || company.city || "Việt Nam";

  const tabs: Array<{ key: CompanyDetailTab; label: string; count?: number }> = [
    { key: "about", label: "Giới thiệu" },
    { key: "jobs", label: "Việc làm", count: company.totalJobs },
    { key: "reviews", label: "Đánh giá", count: totalReviews },
    { key: "posts", label: "Bài viết", count: totalPosts },
  ];

  return (
    <div className="bg-surface-page pb-16">
      <section className="bg-linear-to-br from-primary-dark via-[#13294b] to-primary-dark pt-24 pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-5 min-w-0">
            <CompanyLogo src={company.logo} name={company.name} size="xl" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5 mb-2">
                <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  {company.name}
                </h1>
                {company.isVerified && <VerifiedCompanyBadge darkBg />}
              </div>
              <div className="flex flex-wrap items-center gap-4 text-sm text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={15} className="text-primary-disabled shrink-0" />
                  <span>{headerCitiesText}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Building2 size={15} className="text-primary-disabled shrink-0" />
                  <span className="tabular-nums">
                    {company.totalJobs} việc làm đang tuyển dụng
                  </span>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setActiveTab("jobs")}
                  className="h-9 inline-flex items-center px-4 bg-primary hover:bg-primary-hover text-white text-sm font-semibold rounded-lg transition-colors"
                >
                  Xem việc làm đang tuyển
                </button>
                {!(isAuthenticated && user?.role && user.role !== "UNGVIEN") && (
                  <button
                    type="button"
                    onClick={handleToggleFollow}
                    disabled={isTogglingFollow}
                    className="h-9 inline-flex items-center gap-1.5 px-4 bg-white/10 hover:bg-white/20 text-white border border-white/25 text-sm font-semibold rounded-lg transition-colors"
                  >
                    {isFollowing ? <Check size={15} /> : <Bell size={15} />}
                    <span>{isFollowing ? "Đang theo dõi" : "Theo dõi"}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab("reviews")}
            className="bg-white/10 hover:bg-white/15 backdrop-blur-xs rounded-xl px-5 py-4 flex items-center gap-6 border border-white/15 shrink-0 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <span className="text-3xl font-extrabold text-white tabular-nums leading-none">
                {Number(averageRating || 0).toFixed(1)}
              </span>
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => {
                    const filled = i + 1 <= Math.round(Number(averageRating || 0));
                    return (
                      <Star
                        key={i}
                        size={14}
                        fill={filled ? "currentColor" : "none"}
                        className={filled ? "text-amber-500" : "text-white/30"}
                      />
                    );
                  })}
                </div>
                <span className="text-xs font-medium text-slate-200 tabular-nums">
                  {totalReviews} đánh giá
                </span>
              </div>
            </div>
            <div className="w-px h-9 bg-white/15" />
            <div className="flex items-center gap-2.5">
              <span className="text-3xl font-extrabold text-white tabular-nums leading-none">
                {recommendPercent}
                <span className="text-base font-bold ml-0.5">%</span>
              </span>
              <span className="text-xs font-medium text-slate-200 leading-snug max-w-28">
                Khuyến khích làm việc tại đây
              </span>
            </div>
          </button>
        </div>
      </section>

      <div className="bg-surface-card border-b border-border-default sticky top-16 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="Điều hướng chi tiết công ty"
            className="flex items-center gap-6 sm:gap-8 overflow-x-auto no-scrollbar"
          >
            {tabs.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={cn(
                    "relative py-3.5 text-sm font-semibold whitespace-nowrap inline-flex items-center gap-2 border-b-2 transition-colors",
                    isActive
                      ? "text-primary border-primary"
                      : "text-text-secondary border-transparent hover:text-text-primary",
                  )}
                >
                  <span>{tab.label}</span>
                  {typeof tab.count === "number" && (
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-full text-xs font-bold tabular-nums",
                        isActive
                          ? "bg-primary-light text-primary"
                          : "bg-surface-muted text-text-muted",
                      )}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {!isNonCandidateRole && (
            <div className="hidden sm:flex items-center gap-2.5 py-2">
              <button
                type="button"
                onClick={() => setActiveTab("reviews")}
                className="h-9 px-3.5 rounded-lg text-xs font-semibold border border-border-default text-text-primary hover:bg-surface-muted transition-colors"
              >
                Viết đánh giá
              </button>
              <button
                type="button"
                onClick={handleToggleFollow}
                disabled={isTogglingFollow}
                className={cn(
                  "h-9 px-3.5 rounded-lg text-xs font-semibold border transition-colors inline-flex items-center gap-1.5",
                  isFollowing
                    ? "bg-primary text-white border-primary"
                    : "bg-surface-card text-primary border-primary hover:bg-primary-light",
                )}
              >
                {isFollowing ? <Check size={14} /> : <Bell size={14} />}
                <span>{isFollowing ? "Đang theo dõi" : "Theo dõi"}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 flex flex-col gap-6 min-w-0">
          {activeTab === "about" && (
            <CompanyDetailAboutTab
              company={company}
              averageRating={averageRating}
              recommendPercent={recommendPercent}
              onOpenLightbox={setLightboxImage}
            />
          )}
          {activeTab === "jobs" && (
            <CompanyDetailJobsTab activeJobs={company.activeJobs} />
          )}
          {activeTab === "reviews" && (
            <CompanyReviewsSection companyId={company.id} companyName={company.name} />
          )}
          {activeTab === "posts" && (
            <CompanyDetailPostsTab
              companyName={company.name}
              posts={company.posts ?? []}
              totalPosts={totalPosts}
              onBackToAbout={() => setActiveTab("about")}
            />
          )}
        </div>

        <div id="company-jobs" className="lg:col-span-4 min-w-0">
          <div className="sticky top-36 space-y-6">
            {activeTab === "about" && company.totalJobs > 0 && (
              <CompanyJobLists totalJobs={company.totalJobs} jobs={company.activeJobs} />
            )}
            <CompanyDetailSidebar
              companyName={company.name}
              latestReview={latestReview}
              showLatestReview={activeTab !== "reviews"}
              isFollowing={isFollowing}
              isTogglingFollow={isTogglingFollow}
              followerCount={followerCount}
              onViewReviews={() => setActiveTab("reviews")}
              onToggleFollow={handleToggleFollow}
              hideFollowCta={isNonCandidateRole}
            />
          </div>
        </div>
      </section>

      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <button
            type="button"
            aria-label="Đóng ảnh nền"
            tabIndex={-1}
            onClick={() => setLightboxImage(null)}
            className="fixed inset-0 bg-transparent cursor-default"
          />
          <button
            type="button"
            aria-label="Đóng ảnh"
            onClick={() => setLightboxImage(null)}
            className="absolute z-20 top-5 right-5 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors"
          >
            <X size={20} />
          </button>
          <div className="relative z-10 max-w-4xl w-full aspect-video rounded-2xl overflow-hidden bg-slate-900">
            <Image
              src={lightboxImage}
              alt="Xem ảnh công ty"
              fill
              unoptimized
              sizes="(max-width: 1024px) 100vw, 900px"
              className="object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
