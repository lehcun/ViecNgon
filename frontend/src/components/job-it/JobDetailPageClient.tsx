"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronRight, Home } from "lucide-react";
import CompanyInfoAside from "@/components/job-it/CompanyInfoAside";
import JobDetailMain from "@/components/job-it/JobDetailMain";
import { useJobDetail } from "@/hooks/job/useJobDetail";

export default function JobDetailPageClient() {
  const params = useParams();
  const slug = Array.isArray(params?.slug) ? params.slug[0] : params?.slug || "";
  const { job, isLoading } = useJobDetail(slug);

  return (
    <div className="min-h-screen bg-surface-page pt-20 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-xs sm:text-sm text-text-muted mb-6 flex-wrap"
        >
          <Link
            href="/"
            className="inline-flex items-center gap-1 hover:text-primary transition-colors"
          >
            <Home size={14} />
            <span>Trang chủ</span>
          </Link>
          <ChevronRight size={14} className="text-text-placeholder" />
          <Link href="/jobs" className="hover:text-primary transition-colors">
            Việc làm IT
          </Link>
          {job?.title && (
            <>
              <ChevronRight size={14} className="text-text-placeholder" />
              <span className="text-text-primary font-medium line-clamp-1">
                {job.title}
              </span>
            </>
          )}
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 min-w-0">
            <JobDetailMain job={job} isLoading={isLoading} />
          </div>
          <aside className="lg:col-span-4 min-w-0">
            <CompanyInfoAside company={job?.company} isLoading={isLoading} />
          </aside>
        </div>
      </div>
    </div>
  );
}
