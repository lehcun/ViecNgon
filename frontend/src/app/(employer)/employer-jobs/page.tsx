"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { FileQuestion } from "lucide-react";
import type { EmployerJobListItem, EmployerScope } from "@viecngon/types";
import {
  useEmployerJobs,
  useToggleJobVisibility,
  useDeleteEmployerJob,
} from "@/hooks/recruiter/useEmployerJobs";
import RepostJobModal from "@/components/employer/RepostJobModal";
import DeleteJobModal from "@/components/employer/DeleteJobModal";
import ReassignJobModal from "@/components/employer/jobs/ReassignJobModal";
import {
  EmployerJobsHeader,
  EmployerJobsSkeleton,
} from "@/components/employer/jobs/EmployerJobsHeader";
import EmployerJobsStatsAndFilters from "@/components/employer/jobs/EmployerJobsStatsAndFilters";
import EmployerJobsTable from "@/components/employer/jobs/EmployerJobsTable";
import {
  EmptyState,
  ErrorState,
  TableRowSkeleton,
} from "@/components/ui/StateViews";

function JobManagementContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentPage = Number(searchParams.get("page")) || 1;
  const currentStatus = searchParams.get("status") || "ALL";
  const urlSearch = searchParams.get("search") || "";
  const currentSortBy = searchParams.get("sortBy") || "newest";
  const requestedScope: EmployerScope =
    searchParams.get("scope") === "company" ? "company" : "mine";
  const ownerHrId =
    requestedScope === "company" ? searchParams.get("ownerHrId") || "" : "";
  const ownerHrName = searchParams.get("ownerHrName") || "";

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);
  if (urlSearch !== prevUrlSearch) {
    setPrevUrlSearch(urlSearch);
    setSearchInput(urlSearch);
  }

  const [repostModal, setRepostModal] = useState<{
    isOpen: boolean;
    jobId: string;
    jobTitle: string;
  }>({ isOpen: false, jobId: "", jobTitle: "" });

  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    jobId: string;
    jobTitle: string;
  }>({ isOpen: false, jobId: "", jobTitle: "" });

  const [reassignModal, setReassignModal] = useState<{
    isOpen: boolean;
    jobId: string;
    jobTitle: string;
    ownerHrId?: string;
    ownerHrName?: string;
  }>({ isOpen: false, jobId: "", jobTitle: "" });

  const {
    data: jobsResponse,
    isLoading,
    isError,
    error,
    refetch,
  } = useEmployerJobs({
    page: currentPage,
    limit: 10,
    search: urlSearch,
    status: currentStatus,
    sortBy: currentSortBy,
    scope: requestedScope,
    ownerHrId: ownerHrId || undefined,
  });

  const isOwner = jobsResponse?.companyRole === "OWNER";
  const currentScope: EmployerScope =
    isOwner && (jobsResponse?.scope ?? requestedScope) === "company"
      ? "company"
      : "mine";

  const { mutate: toggleVisibility } = useToggleJobVisibility();
  const { mutate: deleteJob, isPending: isDeleting } = useDeleteEmployerJob();

  const updateQueryParam = (updates: Record<string, string | number | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (
        value === null ||
        value === "" ||
        (key === "status" && value === "ALL") ||
        (key === "scope" && value === "mine")
      ) {
        params.delete(key);
      } else {
        params.set(key, String(value));
      }
    });
    router.push(`${pathname}?${params.toString()}`);
  };

  const counts = jobsResponse?.countsByStatus || {
    ALL: 0,
    DA_DUYET: 0,
    CHO_DUYET: 0,
    HET_HAN: 0,
    DA_AN: 0,
    TU_CHUOI: 0,
    NHAP: 0,
  };

  const totalPages = jobsResponse?.meta?.totalPages || 1;
  const jobList = jobsResponse?.data || [];

  return (
    <div className="flex flex-col w-full gap-6 pb-12 p-6 md:p-8 max-w-7xl mx-auto">
      <EmployerJobsHeader
        isOwner={isOwner}
        currentScope={currentScope}
        ownerHrId={ownerHrId}
        resolvedOwnerHrName={ownerHrName || jobList[0]?.ownerHrName || ownerHrId}
        onSelectMine={() =>
          updateQueryParam({
            scope: "mine",
            ownerHrId: null,
            ownerHrName: null,
            page: 1,
          })
        }
        onSelectCompany={() => updateQueryParam({ scope: "company", page: 1 })}
        onClearOwnerHr={() =>
          updateQueryParam({ ownerHrId: null, ownerHrName: null, page: 1 })
        }
      />

      <EmployerJobsStatsAndFilters
        counts={counts}
        currentStatus={currentStatus}
        searchInput={searchInput}
        currentSortBy={currentSortBy}
        onTabChange={(status) => updateQueryParam({ status, page: 1 })}
        onSearchInputChange={setSearchInput}
        onSearchSubmit={(e) => {
          e.preventDefault();
          updateQueryParam({ search: searchInput.trim(), page: 1 });
        }}
        onClearSearch={() => {
          setSearchInput("");
          updateQueryParam({ search: null, page: 1 });
        }}
        onSortChange={(e) =>
          updateQueryParam({ sortBy: e.target.value, page: 1 })
        }
      />

      <div className="bg-surface-card rounded-xl shadow-xs border border-border-default overflow-hidden flex flex-col">
        {isLoading ? (
          <div className="p-6 space-y-3">
            <TableRowSkeleton />
            <TableRowSkeleton />
            <TableRowSkeleton />
            <TableRowSkeleton />
          </div>
        ) : isError ? (
          <div className="p-6">
            <ErrorState
              title="Đã xảy ra lỗi khi tải danh sách tin"
              message={
                error?.message ||
                "Vui lòng kiểm tra lại kết nối mạng hoặc thử lại sau."
              }
              onRetry={() => void refetch()}
            />
          </div>
        ) : jobList.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<FileQuestion size={26} />}
              title="Không tìm thấy tin tuyển dụng nào"
              description={
                urlSearch || currentStatus !== "ALL"
                  ? "Không có tin nào phù hợp với bộ lọc hiện tại. Hãy thử xóa bộ lọc hoặc đổi từ khóa."
                  : "Doanh nghiệp của bạn chưa tạo bài đăng tuyển dụng nào."
              }
              actionLabel={
                urlSearch || currentStatus !== "ALL"
                  ? "Xóa bộ lọc"
                  : "Đăng tin tuyển dụng mới"
              }
              actionHref={
                urlSearch || currentStatus !== "ALL" ? undefined : "/post-job"
              }
              onAction={
                urlSearch || currentStatus !== "ALL"
                  ? () => router.push(pathname)
                  : undefined
              }
            />
          </div>
        ) : (
          <EmployerJobsTable
            jobList={jobList}
            currentPage={currentPage}
            totalPages={totalPages}
            totalCount={jobsResponse?.meta?.total || 0}
            isOwner={isOwner}
            showOwnerBadge={isOwner && currentScope === "company"}
            onPageChange={(page) => updateQueryParam({ page })}
            onToggleVisibility={(jobId) => toggleVisibility(jobId)}
            onOpenRepostModal={(job) =>
              setRepostModal({
                isOpen: true,
                jobId: job.id,
                jobTitle: job.title,
              })
            }
            onOpenDeleteModal={(job) =>
              setDeleteModal({
                isOpen: true,
                jobId: job.id,
                jobTitle: job.title,
              })
            }
            onOpenReassignModal={(job: EmployerJobListItem) =>
              setReassignModal({
                isOpen: true,
                jobId: job.id,
                jobTitle: job.title,
                ownerHrId: job.ownerHrId,
                ownerHrName: job.ownerHrName,
              })
            }
          />
        )}
      </div>

      <RepostJobModal
        isOpen={repostModal.isOpen}
        jobId={repostModal.jobId}
        jobTitle={repostModal.jobTitle}
        onClose={() =>
          setRepostModal({ isOpen: false, jobId: "", jobTitle: "" })
        }
      />

      <DeleteJobModal
        isOpen={deleteModal.isOpen}
        jobId={deleteModal.jobId}
        jobTitle={deleteModal.jobTitle}
        isLoading={isDeleting}
        onClose={() =>
          setDeleteModal({ isOpen: false, jobId: "", jobTitle: "" })
        }
        onConfirm={() => {
          deleteJob(deleteModal.jobId, {
            onSuccess: () => {
              setDeleteModal({ isOpen: false, jobId: "", jobTitle: "" });
            },
          });
        }}
      />

      <ReassignJobModal
        key={reassignModal.jobId || "reassign-job-closed"}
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

export default function JobManagementPage() {
  return (
    <Suspense fallback={<EmployerJobsSkeleton />}>
      <JobManagementContent />
    </Suspense>
  );
}
