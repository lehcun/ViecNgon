"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { Plus, FileQuestion } from "lucide-react";
import {
  useEmployerJobs,
  useToggleJobVisibility,
  useDeleteEmployerJob,
} from "@/hooks/recruiter/useEmployerJobs";
import RepostJobModal from "@/components/employer/RepostJobModal";
import DeleteJobModal from "@/components/employer/DeleteJobModal";
import EmployerJobsStatsAndFilters from "@/components/employer/jobs/EmployerJobsStatsAndFilters";
import EmployerJobsTable from "@/components/employer/jobs/EmployerJobsTable";
import {
  EmptyState,
  ErrorState,
  MetricCardSkeleton,
  TableRowSkeleton,
} from "@/components/ui/StateViews";

function EmployerJobsSkeleton() {
  return (
    <div className="flex flex-col w-full gap-6 pb-12 p-6 md:p-8 max-w-7xl mx-auto">
      <div className="h-14 w-72 bg-surface-subtle rounded-xl animate-pulse" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCardSkeleton />
        <MetricCardSkeleton />
        <MetricCardSkeleton />
        <MetricCardSkeleton />
      </div>
      <div className="bg-surface-card rounded-xl border border-border-default p-6 space-y-3">
        <TableRowSkeleton />
        <TableRowSkeleton />
        <TableRowSkeleton />
        <TableRowSkeleton />
      </div>
    </div>
  );
}

function JobManagementContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentPage = Number(searchParams.get("page")) || 1;
  const currentStatus = searchParams.get("status") || "ALL";
  const urlSearch = searchParams.get("search") || "";
  const currentSortBy = searchParams.get("sortBy") || "newest";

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
  });

  const { mutate: toggleVisibility } = useToggleJobVisibility();
  const { mutate: deleteJob, isPending: isDeleting } = useDeleteEmployerJob();

  const updateQueryParam = (updates: Record<string, string | number | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (
        value === null ||
        value === "" ||
        (key === "status" && value === "ALL")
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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-main tracking-tight">
            Quản lý bài đăng tuyển dụng
          </h1>
          <p className="text-sm text-text-muted mt-1">
            Theo dõi tình trạng kiểm duyệt, hạn nộp hồ sơ và hiệu suất tuyển
            dụng của các vị trí.
          </p>
        </div>

        <Link
          href="/post-job"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors w-fit"
        >
          <Plus size={18} />
          <span>Tạo tin tuyển dụng</span>
        </Link>
      </div>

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
