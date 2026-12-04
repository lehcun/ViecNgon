"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Users, X } from "lucide-react";
import type { ApplicationItem, EmployerScope } from "@viecngon/types";
import { useEmployerApplication } from "@/hooks/recruiter/useEmployerCandidates";
import { useRecruiterProfile } from "@/hooks/recruiter/useRecruiterProfile";
import {
  ApplicationsListSkeleton,
  ApplicationsPageHeader,
} from "@/components/employer/applications/ApplicationsPageHeader";
import {
  ApplicationsTodayStrip,
  type TodayQuickFilterKey,
} from "@/components/employer/applications/ApplicationsTodayStrip";
import {
  ApplicationsFilterBar,
  type AiMatchFilterKey,
  type ApplicationSortKey,
  type EducationFilterKey,
  type PipelineTabKey,
} from "@/components/employer/applications/ApplicationsFilterBar";
import {
  computeTabCounts,
  computeTodayStats,
  extractJobFilterOptions,
  filterAndSortApplications,
  resolveInitialFilterState,
} from "@/components/employer/applications/employer-applications.util";
import CandidateApplicationCard from "@/components/employer/CandidateApplicationCard";
import ReassignJobModal from "@/components/employer/jobs/ReassignJobModal";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";

function EmployerApplicationsInner({
  initialStatusParam,
  initialQuickParam,
}: {
  initialStatusParam: string | null;
  initialQuickParam: string | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { recruiterProfile } = useRecruiterProfile();
  const companyRole = recruiterProfile?.companyRole ?? "RECRUITER";
  const companyName = recruiterProfile?.company?.name;
  const isOwner = companyRole === "OWNER";
  const currentScope: EmployerScope =
    isOwner && searchParams.get("scope") === "company" ? "company" : "mine";
  const ownerHrId =
    currentScope === "company" ? searchParams.get("ownerHrId") || "" : "";
  const ownerHrName = searchParams.get("ownerHrName") || "";

  const { applications, isLoading, isError, error } =
    useEmployerApplication(currentScope);

  const initialFilters = resolveInitialFilterState(
    initialStatusParam,
    initialQuickParam,
  );

  const [statusTab, setStatusTab] = useState<PipelineTabKey>(
    initialFilters.statusTab,
  );
  const [activeQuickFilter, setActiveQuickFilter] =
    useState<TodayQuickFilterKey>(initialFilters.quickFilter);
  const [searchQuery, setSearchQuery] = useState("");
  const [jobFilter, setJobFilter] = useState("ALL");
  const [aiFilter, setAiFilter] = useState<AiMatchFilterKey>(
    initialFilters.aiFilter,
  );
  const [educationFilter, setEducationFilter] =
    useState<EducationFilterKey>("ALL");
  const [sortBy, setSortBy] = useState<ApplicationSortKey>("NEWEST");
  const [includeInactiveJobs, setIncludeInactiveJobs] = useState(false);
  const [reassignModal, setReassignModal] = useState<{
    isOpen: boolean;
    jobId: string;
    jobTitle: string;
    ownerHrId?: string;
    ownerHrName?: string;
  }>({ isOpen: false, jobId: "", jobTitle: "" });

  const handleScopeChange = (nextScope: EmployerScope) => {
    const params = new URLSearchParams(searchParams.toString());
    if (nextScope === "mine") {
      params.delete("scope");
      params.delete("ownerHrId");
      params.delete("ownerHrName");
    } else {
      params.set("scope", "company");
    }
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const clearOwnerHrHref = useMemo(() => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("ownerHrId");
    params.delete("ownerHrName");
    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }, [pathname, searchParams]);

  const inactiveJobAppsCount = useMemo(
    () =>
      applications.filter(
        (app) =>
          app.isJobActive === false && (!ownerHrId || app.ownerHrId === ownerHrId),
      ).length,
    [applications, ownerHrId],
  );
  const baseApplications = useMemo(
    () =>
      applications.filter(
        (app) =>
          (includeInactiveJobs || app.isJobActive !== false) &&
          (!ownerHrId || app.ownerHrId === ownerHrId),
      ),
    [applications, includeInactiveJobs, ownerHrId],
  );
  const jobOptions = useMemo(() => extractJobFilterOptions(baseApplications), [baseApplications]);
  const tabCounts = useMemo(() => computeTabCounts(baseApplications), [baseApplications]);
  const todayStats = useMemo(() => computeTodayStats(baseApplications), [baseApplications]);
  const filteredApplications = useMemo(
    () =>
      filterAndSortApplications(baseApplications, {
        statusTab, activeQuickFilter, searchQuery, jobFilter, aiFilter, educationFilter, sortBy,
        ownerHrId: ownerHrId || undefined,
      }),
    [baseApplications, statusTab, activeQuickFilter, searchQuery, jobFilter, aiFilter, educationFilter, sortBy, ownerHrId],
  );

  const handleToggleQuickFilter = (key: Exclude<TodayQuickFilterKey, null>) => {
    if (activeQuickFilter === key) {
      setActiveQuickFilter(null);
      if (key === "unreviewed" && statusTab === "CHO_DUYET") setStatusTab("ALL");
      if (key === "highAi" && aiFilter === "HIGH") setAiFilter("ALL");
      return;
    }
    setActiveQuickFilter(key);
    setStatusTab(key === "unreviewed" ? "CHO_DUYET" : "ALL");
    setAiFilter(key === "highAi" ? "HIGH" : "ALL");
  };

  const handleResetFilters = () => {
    setStatusTab("ALL");
    setActiveQuickFilter(null);
    setSearchQuery("");
    setJobFilter("ALL");
    setAiFilter("ALL");
    setEducationFilter("ALL");
    setSortBy("NEWEST");
  };

  const hasActiveFilters =
    statusTab !== "ALL" ||
    activeQuickFilter !== null ||
    searchQuery.trim() !== "" ||
    jobFilter !== "ALL" ||
    aiFilter !== "ALL" ||
    educationFilter !== "ALL" ||
    sortBy !== "NEWEST";

  return (
    <div className="max-w-7xl mx-auto p-6 md:p-8 space-y-5 pb-10">
      <ApplicationsPageHeader
        totalCount={baseApplications.length}
        isLoading={isLoading}
        isError={isError}
        companyRole={companyRole}
        companyName={companyName}
        isOwner={isOwner}
        currentScope={currentScope}
        includeInactiveJobs={includeInactiveJobs}
        onScopeChange={handleScopeChange}
      />

      {isOwner && currentScope === "company" && ownerHrId && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-primary-light/60 border border-primary/25 text-xs">
          <span className="font-semibold text-primary">
            Đang lọc hồ sơ của HR:{" "}
            {ownerHrName || baseApplications[0]?.ownerHrName || ownerHrId}
          </span>
          <Link
            href={clearOwnerHrHref}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-card border border-primary/30 text-primary font-semibold hover:bg-primary-light transition-colors"
          >
            <span>Bỏ lọc HR</span>
            <X size={12} />
          </Link>
        </div>
      )}

      {!isLoading && !isError && (
        <ApplicationsTodayStrip
          activeQuickFilter={activeQuickFilter}
          onToggleQuickFilter={handleToggleQuickFilter}
          {...todayStats}
        />
      )}

      {isLoading ? (
        <ApplicationsListSkeleton />
      ) : isError ? (
        <ErrorState
          message={
            error instanceof Error
              ? error.message
              : "Không thể tải danh sách hồ sơ ứng tuyển."
          }
          onRetry={() => window.location.reload()}
        />
      ) : (
        <div className="bg-surface-card border border-border-default rounded-xl shadow-xs overflow-hidden">
          <ApplicationsFilterBar
            statusTab={statusTab}
            onStatusTabChange={(nextTab) => {
              setStatusTab(nextTab);
              if (activeQuickFilter === "unreviewed" && nextTab !== "CHO_DUYET") {
                setActiveQuickFilter(null);
              }
            }}
            tabCounts={tabCounts}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            jobFilter={jobFilter}
            onJobFilterChange={setJobFilter}
            jobOptions={jobOptions}
            aiFilter={aiFilter}
            onAiFilterChange={(val) => {
              setAiFilter(val);
              if (activeQuickFilter === "highAi" && val !== "HIGH") {
                setActiveQuickFilter(null);
              }
            }}
            educationFilter={educationFilter}
            onEducationFilterChange={setEducationFilter}
            sortBy={sortBy}
            onSortByChange={setSortBy}
            includeInactiveJobs={includeInactiveJobs}
            onToggleInactiveJobs={() => setIncludeInactiveJobs((prev) => !prev)}
            inactiveJobAppsCount={inactiveJobAppsCount}
            hasActiveFilters={hasActiveFilters}
            onResetFilters={handleResetFilters}
          />

          {filteredApplications.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Users size={24} />}
                title={
                  applications.length === 0
                    ? "Chưa có ứng viên nào nộp đơn"
                    : !includeInactiveJobs &&
                        baseApplications.length === 0 &&
                        inactiveJobAppsCount > 0
                      ? "Các tin đang tuyển chưa có hồ sơ nào"
                      : "Không tìm thấy ứng viên phù hợp"
                }
                description={
                  applications.length === 0
                    ? "Hồ sơ của các ứng viên nộp vào tin tuyển dụng của bạn sẽ xuất hiện tại đây."
                    : !includeInactiveJobs &&
                        inactiveJobAppsCount > 0 &&
                        baseApplications.length === 0
                      ? `Hiện có ${inactiveJobAppsCount} hồ sơ thuộc tin đã đóng hoặc hết hạn đang được ẩn.`
                      : "Thử thay đổi bộ lọc, từ khóa hoặc bật xem cả tin đã đóng/hết hạn."
                }
                actionLabel={
                  hasActiveFilters
                    ? "Xóa bộ lọc"
                    : !includeInactiveJobs && inactiveJobAppsCount > 0
                      ? "Hiện cả tin đã đóng/hết hạn"
                      : undefined
                }
                onAction={
                  hasActiveFilters
                    ? handleResetFilters
                    : !includeInactiveJobs && inactiveJobAppsCount > 0
                      ? () => setIncludeInactiveJobs(true)
                      : undefined
                }
              />
            </div>
          ) : (
            <div className="divide-y divide-border-default">
              {filteredApplications.map((app: ApplicationItem) => (
                <CandidateApplicationCard
                  key={app.applicationId}
                  application={app}
                  isOwner={isOwner}
                  showOwnerBadge={isOwner && currentScope === "company"}
                  showInactiveJobBadge={includeInactiveJobs}
                  onOpenReassignModal={(item) =>
                    setReassignModal({
                      isOpen: true,
                      jobId: item.jobId,
                      jobTitle: item.jobTitle,
                      ownerHrId: item.ownerHrId,
                      ownerHrName: item.ownerHrName,
                    })
                  }
                />
              ))}
            </div>
          )}
        </div>
      )}

      <ReassignJobModal
        isOpen={reassignModal.isOpen}
        jobId={reassignModal.jobId}
        jobTitle={reassignModal.jobTitle}
        currentOwnerHrId={reassignModal.ownerHrId}
        currentOwnerHrName={reassignModal.ownerHrName}
        onClose={() =>
          setReassignModal({ isOpen: false, jobId: "", jobTitle: "" })
        }
      />
    </div>
  );
}

function EmployerApplicationsContent() {
  const searchParams = useSearchParams();
  const initialStatusParam = searchParams.get("status");
  const initialQuickParam = searchParams.get("quick");
  return (
    <EmployerApplicationsInner
      key={`${initialStatusParam ?? "ALL"}:${initialQuickParam ?? "none"}`}
      initialStatusParam={initialStatusParam}
      initialQuickParam={initialQuickParam}
    />
  );
}

export default function EmployerApplicationsPage() {
  return (
    <Suspense fallback={<ApplicationsListSkeleton />}>
      <EmployerApplicationsContent />
    </Suspense>
  );
}
