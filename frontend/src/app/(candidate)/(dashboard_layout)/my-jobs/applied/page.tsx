"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Briefcase } from "lucide-react";
import { useAppliedJobs } from "@/hooks/candidate/useAppliedJobs";
import { useFollowedCompanies } from "@/hooks/candidate/useFollowedCompanies";
import { useSavedJobs } from "@/hooks/candidate/useSavedJobs";
import AppliedJobsTabs, {
  type CandidateJobsTabKey,
} from "@/components/candidate/appliedJobs/AppliedJobsTabs";
import AppliedJobsFilter from "@/components/candidate/appliedJobs/AppliedJobsFilter";
import AppliedJobCard from "@/components/candidate/appliedJobs/AppliedJobCard";
import FollowedCompaniesTab from "@/components/candidate/appliedJobs/FollowedCompaniesTab";
import SavedJobsTab from "@/components/candidate/appliedJobs/SavedJobsTab";
import {
  EmptyState,
  ErrorState,
  JobCardSkeleton,
} from "@/components/ui/StateViews";

function AppliedJobsSkeleton() {
  return (
    <div className="bg-surface-card rounded-xl shadow-xs border border-border-default p-6 space-y-4">
      <div className="h-7 w-48 bg-surface-subtle animate-pulse rounded-lg mb-4" />
      <JobCardSkeleton />
      <JobCardSkeleton />
      <JobCardSkeleton />
    </div>
  );
}

function AppliedJobsContent() {
  const searchParams = useSearchParams();
  const queryApplicationId = searchParams.get("applicationId");
  const notifText = searchParams.get("notifText");
  const tabParam = searchParams.get("tab")?.toLowerCase();
  const urlTab: CandidateJobsTabKey =
    tabParam === "saved"
      ? "SAVED"
      : tabParam === "followed"
        ? "FOLLOWED"
        : "APPLIED";

  const [prevUrlTab, setPrevUrlTab] = useState<CandidateJobsTabKey>(urlTab);
  const [activeTab, setActiveTab] = useState<CandidateJobsTabKey>(urlTab);
  if (urlTab !== prevUrlTab) {
    setPrevUrlTab(urlTab);
    setActiveTab(urlTab);
  }
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [manualExpand, setManualExpand] = useState<{
    forTarget: string | null;
    id: string | null;
  } | null>(null);
  const [dismissedHighlightId, setDismissedHighlightId] = useState<
    string | null
  >(null);

  const { appliedJobs, isLoading, isError, error, refetch } = useAppliedJobs();
  const { data: savedJobs = [] } = useSavedJobs();
  const { data: followedCompanies = [] } = useFollowedCompanies();

  const sortedJobs = useMemo(() => {
    const list = [...appliedJobs];
    list.sort((a, b) => {
      const tA = new Date(a.appliedDate).getTime();
      const tB = new Date(b.appliedDate).getTime();
      return sortOrder === "newest" ? tB - tA : tA - tB;
    });
    return list;
  }, [appliedJobs, sortOrder]);

  const resolvedTargetId = useMemo(() => {
    if (queryApplicationId) return queryApplicationId;
    if (!notifText || sortedJobs.length === 0) return null;

    const normalizedNotifText = notifText.toLowerCase();
    const byLongestTitle = [...sortedJobs].sort(
      (a, b) => (b.job.title?.length ?? 0) - (a.job.title?.length ?? 0),
    );

    const matched = byLongestTitle.find((item) => {
      const title = (item.job.title || "").trim().toLowerCase();
      return title.length > 0 && normalizedNotifText.includes(title);
    });

    return matched?.applicationId ?? null;
  }, [queryApplicationId, notifText, sortedJobs]);

  const expandedJobId =
    manualExpand && manualExpand.forTarget === resolvedTargetId
      ? manualExpand.id
      : resolvedTargetId;

  const activeHighlightId =
    resolvedTargetId && dismissedHighlightId !== resolvedTargetId
      ? resolvedTargetId
      : null;

  useEffect(() => {
    if (!resolvedTargetId || isLoading) return;

    const targetEl = document.getElementById(
      `applied-job-${resolvedTargetId}`,
    );
    if (!targetEl) return;

    targetEl.scrollIntoView({ behavior: "smooth", block: "center" });

    const timer = window.setTimeout(() => {
      setDismissedHighlightId(resolvedTargetId);
    }, 2500);

    return () => window.clearTimeout(timer);
  }, [resolvedTargetId, isLoading, sortedJobs.length]);

  const toggleExpand = (id: string) => {
    setManualExpand({
      forTarget: resolvedTargetId,
      id: expandedJobId === id ? null : id,
    });
  };

  if (isLoading) {
    return <AppliedJobsSkeleton />;
  }

  if (isError) {
    return (
      <ErrorState
        message={error || "Đã có lỗi xảy ra khi tải dữ liệu."}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <main className="w-full bg-surface-card rounded-xl shadow-xs border border-border-default overflow-hidden">
      <header className="p-6 pb-0 border-b border-border-default">
        <div className="flex items-center gap-2.5 mb-5">
          <Briefcase size={24} className="text-primary" />
          <h1 className="text-xl sm:text-2xl font-bold text-text-main tracking-tight">
            Việc làm của tôi
          </h1>
        </div>
        <AppliedJobsTabs
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          appliedCount={appliedJobs.length}
          savedCount={savedJobs.length}
          followedCount={followedCompanies.length}
        />
      </header>

      <div className="p-6 pt-5">
        {activeTab === "APPLIED" && (
          <AppliedJobsFilter sortOrder={sortOrder} onSortChange={setSortOrder} />
        )}

        <div className={activeTab === "APPLIED" ? "flex flex-col gap-4 mt-5" : ""}>
          {activeTab === "SAVED" ? (
            <SavedJobsTab />
          ) : activeTab === "FOLLOWED" ? (
            <FollowedCompaniesTab />
          ) : sortedJobs.length === 0 ? (
            <EmptyState
              icon={<Briefcase size={24} />}
              title="Bạn chưa ứng tuyển công việc nào"
              description="Hoàn thiện hồ sơ ViecNgon và ứng tuyển vào vị trí IT phù hợp với bạn."
              actionLabel="Khám phá việc làm IT"
              actionHref="/jobs"
            />
          ) : (
            sortedJobs.map((item) => (
              <AppliedJobCard
                key={item.applicationId}
                item={item}
                isExpanded={expandedJobId === item.applicationId}
                isHighlighted={activeHighlightId === item.applicationId}
                onToggle={() => toggleExpand(item.applicationId)}
              />
            ))
          )}
        </div>
      </div>
    </main>
  );
}

export default function AppliedJobsPage() {
  return (
    <Suspense fallback={<AppliedJobsSkeleton />}>
      <AppliedJobsContent />
    </Suspense>
  );
}
