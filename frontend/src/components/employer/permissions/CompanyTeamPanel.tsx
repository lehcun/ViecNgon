"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  CalendarClock,
  FileSearch,
  Lock,
  Mail,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { AccountStatus, CompanyTeamMemberWorkload } from "@viecngon/types";
import { useCompanyTeamOverview } from "@/hooks/recruiter/useCompanyTeamOverview";
import { EmployerRoleBadge } from "@/components/employer/dashboard/EmployerRoleBadge";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState, ErrorState, MetricCardSkeleton } from "@/components/ui/StateViews";
import { DeactivateHrModal } from "./DeactivateHrModal";
import { InviteHrModal } from "./InviteHrModal";
import { TeamInvitesList } from "./TeamInvitesList";
import { TeamMemberRowActions } from "./TeamMemberRowActions";
import { TeamSeatQuotaBanner } from "./TeamSeatQuotaBanner";
import { TransferOwnerModal } from "./TransferOwnerModal";

interface CompanyTeamPanelProps {
  isOwner: boolean;
  onSwitchToGuide: () => void;
}

const ACCOUNT_STATUS_META: Record<
  AccountStatus,
  { label: string; tone: "success" | "warning" | "danger" }
> = {
  HOATDONG: { label: "Hoạt động", tone: "success" },
  CHUAKICHHOAT: { label: "Chờ kích hoạt", tone: "warning" },
  KHOA: { label: "Đã khóa", tone: "danger" },
};

export function CompanyTeamPanel({
  isOwner,
  onSwitchToGuide,
}: CompanyTeamPanelProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | AccountStatus>("ALL");
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [deactivateTarget, setDeactivateTarget] =
    useState<CompanyTeamMemberWorkload | null>(null);
  const [transferOwnerTarget, setTransferOwnerTarget] =
    useState<CompanyTeamMemberWorkload | null>(null);

  const { data, isLoading, isError, error, refetch } = useCompanyTeamOverview({
    enabled: isOwner,
  });

  const activeHandoverCandidates = useMemo(
    () =>
      (data?.members ?? []).filter(
        (m) =>
          m.accountStatus === "HOATDONG" &&
          m.maNTD !== deactivateTarget?.maNTD,
      ),
    [data?.members, deactivateTarget?.maNTD],
  );

  const filteredMembers = useMemo(() => {
    const members = data?.members ?? [];
    const kw = searchQuery.trim().toLowerCase();
    return members.filter((m) => {
      if (statusFilter !== "ALL" && m.accountStatus !== statusFilter) return false;
      if (!kw) return true;
      return (
        m.hoTen.toLowerCase().includes(kw) ||
        m.email.toLowerCase().includes(kw) ||
        (m.chucVu ?? "").toLowerCase().includes(kw)
      );
    });
  }, [data?.members, searchQuery, statusFilter]);

  if (!isOwner) {
    return (
      <div className="bg-surface-card border border-border-default rounded-2xl p-8 text-center flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-full bg-warning-light text-warning-text flex items-center justify-center mb-3">
          <Lock size={22} />
        </div>
        <h2 className="text-lg font-bold text-text-primary mb-1">
          Khu vực dành riêng cho Quản trị viên công ty (OWNER)
        </h2>
        <p className="text-sm text-text-muted max-w-lg mb-5 leading-relaxed">
          Chỉ tài khoản Quản trị viên công ty mới có quyền theo dõi toàn bộ danh sách HR và khối lượng công việc của doanh nghiệp.
        </p>
        <button
          type="button"
          onClick={onSwitchToGuide}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          <ShieldCheck size={16} />
          <span>Xem Bảng phân quyền &amp; Hướng dẫn</span>
        </button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCardSkeleton />
          <MetricCardSkeleton />
          <MetricCardSkeleton />
          <MetricCardSkeleton />
        </div>
        <div className="bg-surface-card border border-border-default rounded-2xl p-5 space-y-3 animate-pulse">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-14 bg-surface-muted rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <ErrorState
        message={
          error instanceof Error
            ? error.message
            : "Không thể tải dữ liệu đội ngũ HR công ty."
        }
        onRetry={() => void refetch()}
      />
    );
  }

  const kpis = [
    {
      label: "Tổng nhân sự HR",
      value: data.summary.totalMembers,
      sub: `${data.summary.activeMembers} đang hoạt động`,
      icon: Users,
      iconClass: "bg-primary-light text-primary",
    },
    {
      label: "Tin đang tuyển",
      value: data.summary.totalActiveJobs,
      sub: "Trên toàn công ty",
      icon: Briefcase,
      iconClass: "bg-success-light text-success-text",
    },
    {
      label: "Hồ sơ mới chưa xem",
      value: data.summary.totalUnreviewedApplications,
      sub: "Thuộc các tin đang mở",
      icon: FileSearch,
      iconClass: "bg-warning-light text-warning-text",
    },
    {
      label: "Lịch PV hôm nay",
      value: data.summary.totalTodayInterviews,
      sub: "Đang chờ thực hiện",
      icon: CalendarClock,
      iconClass: "bg-info-light text-info-text",
    },
  ];

  return (
    <div className="space-y-5">
      {data.seatQuota && (
        <TeamSeatQuotaBanner
          quota={data.seatQuota}
          onOpenInvite={() => setIsInviteOpen(true)}
        />
      )}

      {(data.pendingInvites ?? []).length > 0 && (
        <TeamInvitesList invites={data.pendingInvites ?? []} />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="bg-surface-card border border-border-default rounded-xl p-5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  {kpi.label}
                </span>
                <span className={`w-9 h-9 rounded-lg flex items-center justify-center ${kpi.iconClass}`}>
                  <Icon size={17} />
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <span className="text-3xl font-bold text-text-primary tabular-nums">
                  {kpi.value}
                </span>
                <span className="text-xs text-text-muted">{kpi.sub}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-surface-card border border-border-default rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-border-default bg-surface-page/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên, email, chức vụ..."
              className="w-full h-9 pl-9 pr-3 text-sm bg-surface-card border border-border-default rounded-lg outline-none focus:border-primary text-text-primary placeholder:text-text-placeholder"
            />
          </div>

          <select
            aria-label="Lọc theo trạng thái tài khoản"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "ALL" | AccountStatus)}
            className="h-9 px-3 text-xs font-semibold bg-surface-card border border-border-default rounded-lg outline-none focus:border-primary text-text-primary cursor-pointer"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="HOATDONG">Hoạt động</option>
            <option value="CHUAKICHHOAT">Chờ kích hoạt</option>
            <option value="KHOA">Đã khóa</option>
          </select>
        </div>

        {filteredMembers.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Users size={22} />}
              title="Không tìm thấy nhân sự HR phù hợp"
              description="Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc trạng thái tài khoản."
              actionLabel="Xóa bộ lọc"
              onAction={() => {
                setSearchQuery("");
                setStatusFilter("ALL");
              }}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border-default bg-surface-page/70 text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  <th className="py-3 px-5">Nhân sự HR</th>
                  <th className="py-3 px-4">Vai trò &amp; Trạng thái</th>
                  <th className="py-3 px-4 text-center whitespace-nowrap">Tin đang mở</th>
                  <th className="py-3 px-4 text-center whitespace-nowrap">Hồ sơ chưa xem</th>
                  <th className="py-3 px-4 text-center whitespace-nowrap">PV hôm nay</th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">Điều phối nhanh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-default text-sm">
                {filteredMembers.map((member) => {
                  const statusMeta = ACCOUNT_STATUS_META[member.accountStatus] ?? {
                    label: member.accountStatus,
                    tone: "warning" as const,
                  };
                  const hrQuery = `scope=company&ownerHrId=${encodeURIComponent(member.maNTD)}&ownerHrName=${encodeURIComponent(member.hoTen)}`;
                  const jobsHref = member.isCurrentUser
                    ? "/employer-jobs"
                    : `/employer-jobs?${hrQuery}`;
                  const appsHref = member.isCurrentUser
                    ? "/applications"
                    : `/applications?${hrQuery}`;
                  const unreviewedHref = member.isCurrentUser
                    ? "/applications?status=CHO_DUYET&quick=unreviewed"
                    : `/applications?${hrQuery}&status=CHO_DUYET&quick=unreviewed`;

                  return (
                    <tr
                      key={member.maNTD}
                      className="hover:bg-surface-page/60 transition-colors"
                    >
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-primary-light text-primary font-bold text-xs flex items-center justify-center shrink-0 uppercase border border-primary-subtle">
                            {member.hoTen.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-bold text-text-primary truncate">
                                {member.hoTen}
                              </span>
                              {member.isCurrentUser && (
                                <span className="px-1.5 py-0.5 rounded bg-surface-muted text-text-secondary text-[10px] font-bold">
                                  Bạn
                                </span>
                              )}
                              {member.isCorporateEmail && (
                                <span className="px-1.5 py-0.5 rounded bg-info-light text-info-text border border-info-border text-[10px] font-semibold">
                                  Email DN
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-text-muted flex items-center gap-1 truncate mt-0.5">
                              <Mail size={11} className="shrink-0" />
                              <span className="truncate">{member.email}</span>
                              {member.chucVu ? ` • ${member.chucVu}` : ""}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <EmployerRoleBadge
                            role={member.vaiTroTrongCongTy}
                            variant="light"
                            compact
                          />
                          <StatusBadge
                            type="custom"
                            tone={statusMeta.tone}
                            label={statusMeta.label}
                          />
                        </div>
                      </td>
                      <td className="py-4 px-4 text-center tabular-nums">
                        <span className="font-bold text-text-primary">
                          {member.activeJobsCount}
                        </span>
                        <span className="text-xs text-text-muted">
                          /{member.totalJobsCount} tin
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center tabular-nums">
                        {member.unreviewedApplicationsCount > 0 ? (
                          <Link
                            href={unreviewedHref}
                            className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold bg-warning-light text-warning-text hover:ring-2 hover:ring-warning/30 transition-all"
                          >
                            {member.unreviewedApplicationsCount} chưa xem
                          </Link>
                        ) : (
                          <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold bg-surface-muted text-text-muted">
                            0 chưa xem
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-center tabular-nums font-semibold text-text-primary">
                        {member.todayInterviewsCount}
                      </td>
                      <td className="py-4 px-5 text-right">
                        <TeamMemberRowActions
                          member={member}
                          ownersCount={data.summary.ownersCount}
                          onRequestDeactivate={setDeactivateTarget}
                          onRequestTransferOwner={setTransferOwnerTarget}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <InviteHrModal
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
      />

      <DeactivateHrModal
        key={deactivateTarget?.maNTD ?? "closed"}
        member={deactivateTarget}
        handoverCandidates={activeHandoverCandidates}
        onClose={() => setDeactivateTarget(null)}
      />

      <TransferOwnerModal
        key={transferOwnerTarget?.maNTD ?? "transfer-closed"}
        member={transferOwnerTarget}
        onClose={() => setTransferOwnerTarget(null)}
      />
    </div>
  );
}
