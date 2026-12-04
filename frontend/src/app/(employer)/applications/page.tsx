"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  Users,
  Filter,
  ChevronLeft,
  Info,
  UserCheck,
} from "lucide-react";
import type { ApplicationItem, EmployerScope } from "@viecngon/types";
import { useEmployerApplication } from "@/hooks/recruiter/useEmployerCandidates";
import { useRecruiterProfile } from "@/hooks/recruiter/useRecruiterProfile";
import CandidateApplicationCard from "@/components/employer/CandidateApplicationCard";
import ReassignJobModal from "@/components/employer/jobs/ReassignJobModal";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";

function ApplicationsListSkeleton() {
  return (
    <div className="max-w-7xl mx-auto p-6 md:p-8 space-y-6 pb-10">
      <div className="space-y-2 animate-pulse">
        <div className="h-4 w-36 bg-surface-subtle rounded" />
        <div className="h-8 w-64 bg-surface-subtle rounded-lg" />
        <div className="h-4 w-80 bg-surface-muted rounded" />
      </div>
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, idx) => (
          <div
            key={idx}
            className="bg-surface-card border border-border-default rounded-xl p-5 animate-pulse flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-4 flex-1">
              <div className="w-12 h-12 rounded-full bg-surface-subtle shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="h-4 bg-surface-subtle rounded w-1/3" />
                <div className="h-3.5 bg-surface-muted rounded w-1/2" />
              </div>
            </div>
            <div className="flex gap-2">
              <div className="h-9 w-24 bg-surface-muted rounded-lg" />
              <div className="h-9 w-28 bg-surface-subtle rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function EmployerApplicationsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { recruiterProfile } = useRecruiterProfile();
  const isOwner = recruiterProfile?.companyRole === "OWNER";
  const currentScope: EmployerScope =
    isOwner && searchParams.get("scope") === "company" ? "company" : "mine";

  const { applications, isLoading, isError, error } =
    useEmployerApplication(currentScope);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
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
    } else {
      params.set("scope", "company");
    }
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const filteredApplications = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();

    return applications.filter((app) => {
      const matchKeyword =
        !keyword ||
        app.candidateName.toLowerCase().includes(keyword) ||
        app.jobTitle.toLowerCase().includes(keyword) ||
        (app.contactEmail && app.contactEmail.toLowerCase().includes(keyword));

      const matchStatus =
        statusFilter === "ALL" || app.status === statusFilter;

      return matchKeyword && matchStatus;
    });
  }, [applications, searchQuery, statusFilter]);

  return (
    <div className="max-w-7xl mx-auto p-6 md:p-8 space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/employer-dashboard"
            className="inline-flex items-center gap-1 text-sm text-text-muted hover:text-primary mb-2 transition-colors"
          >
            <ChevronLeft size={16} /> Quay lại Tổng quan
          </Link>
          <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2.5">
            <span>Hồ sơ ứng viên đã nộp</span>
            {!isLoading && !isError && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-light text-primary border border-primary/20">
                {applications.length}
              </span>
            )}
          </h1>
          <p className="text-sm text-text-muted mt-1">
            Sàng lọc, đánh giá độ phù hợp AI và lên lịch phỏng vấn cho từng ứng
            viên.
          </p>
        </div>

        {isOwner && (
          <div
            className="inline-flex items-center p-1 rounded-lg bg-surface-subtle border border-border-default self-start sm:self-auto"
            role="group"
            aria-label="Phạm vi hồ sơ ứng viên"
          >
            <button
              type="button"
              onClick={() => handleScopeChange("mine")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                currentScope === "mine"
                  ? "bg-surface-card text-text-primary shadow-xs"
                  : "text-text-muted hover:text-text-primary"
              }`}
            >
              <UserCheck size={14} />
              <span>Ứng viên của tôi</span>
            </button>
            <button
              type="button"
              onClick={() => handleScopeChange("company")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                currentScope === "company"
                  ? "bg-surface-card text-primary shadow-xs"
                  : "text-text-muted hover:text-text-primary"
              }`}
            >
              <Users size={14} />
              <span>Toàn công ty</span>
            </button>
          </div>
        )}
      </div>

      {isOwner && currentScope === "company" && (
        <div className="flex items-start gap-3 px-4 py-3 rounded-xl bg-info-soft border border-info-border text-xs text-info-text">
          <Info size={16} className="shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Bạn đang xem hồ sơ ứng tuyển toàn công ty. Các hồ sơ thuộc tin do HR khác phụ trách đang ở{" "}
            <strong>chế độ Chỉ đọc</strong> để tránh thao tác chồng chéo. Nhấn{" "}
            <strong>Bàn giao tin</strong> nếu cần chuyển quyền phụ trách trước khi xử lý.
          </p>
        </div>
      )}

      {/* Bộ lọc & Tìm kiếm */}
      <div className="bg-surface-card border border-border-default rounded-xl p-4 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên ứng viên, email hoặc vị trí tuyển dụng..."
            className="w-full h-10 pl-10 pr-4 text-sm text-text-primary bg-surface-page border border-border-default rounded-lg outline-none focus:bg-surface-card focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all"
          />
        </div>

        <div className="relative sm:w-56">
          <Filter
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Lọc theo trạng thái hồ sơ"
            className="w-full h-10 pl-10 pr-4 text-sm font-medium text-text-primary bg-surface-page border border-border-default rounded-lg outline-none focus:bg-surface-card focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all cursor-pointer"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="CHO_DUYET">Đã ứng tuyển</option>
            <option value="DANG_XEM_XET">Đang xem xét</option>
            <option value="PHONG_VAN">Phỏng vấn</option>
            <option value="DUOC_NHAN">Được nhận</option>
            <option value="BI_LOAI">Chưa phù hợp</option>
          </select>
        </div>
      </div>

      {/* Danh sách ứng viên */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-surface-card border border-border-default rounded-xl p-5 animate-pulse flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4 flex-1">
                <div className="w-12 h-12 rounded-full bg-surface-subtle shrink-0" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-surface-subtle rounded w-1/3" />
                  <div className="h-3.5 bg-surface-muted rounded w-1/2" />
                </div>
              </div>
              <div className="flex gap-2">
                <div className="h-9 w-24 bg-surface-muted rounded-lg" />
                <div className="h-9 w-28 bg-surface-subtle rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="bg-surface-card border border-border-default rounded-xl p-6">
          <ErrorState
            title="Không thể tải danh sách ứng viên"
            message={
              error instanceof Error
                ? error.message
                : "Vui lòng kiểm tra kết nối và thử lại."
            }
          />
        </div>
      ) : filteredApplications.length === 0 ? (
        <div className="bg-surface-card border border-border-default rounded-xl p-6">
          <EmptyState
            icon={<Users size={28} />}
            title={
              applications.length === 0
                ? "Chưa có hồ sơ ứng tuyển nào"
                : "Không tìm thấy ứng viên phù hợp bộ lọc"
            }
            description={
              applications.length === 0
                ? "Khi ứng viên nộp CV vào các tin tuyển dụng bạn phụ trách, danh sách hồ sơ sẽ hiển thị tại đây."
                : "Hãy thử thay đổi từ khóa tìm kiếm hoặc trạng thái lọc."
            }
            actionLabel={
              applications.length === 0 ? "Đăng tin tuyển dụng" : undefined
            }
            actionHref={applications.length === 0 ? "/post-job" : undefined}
          />
        </div>
      ) : (
        <div className="space-y-3">
          {filteredApplications.map((app) => (
            <CandidateApplicationCard
              key={app.applicationId}
              application={app}
              isOwner={isOwner}
              showOwnerBadge={isOwner && currentScope === "company"}
              onOpenReassignModal={(selectedApp: ApplicationItem) =>
                setReassignModal({
                  isOpen: true,
                  jobId: selectedApp.jobId,
                  jobTitle: selectedApp.jobTitle,
                  ownerHrId: selectedApp.ownerHrId,
                  ownerHrName: selectedApp.ownerHrName,
                })
              }
            />
          ))}
        </div>
      )}

      <ReassignJobModal
        key={reassignModal.jobId || "reassign-app-closed"}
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

export default function EmployerApplicationsPage() {
  return (
    <Suspense fallback={<ApplicationsListSkeleton />}>
      <EmployerApplicationsContent />
    </Suspense>
  );
}
