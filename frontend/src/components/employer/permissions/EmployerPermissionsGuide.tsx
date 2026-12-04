"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRightLeft,
  Briefcase,
  ChevronLeft,
  Shield,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import {
  ANTI_CONFLICT_WORKFLOW_STEPS,
  EMPLOYER_PERMISSION_GROUPS,
  PERMISSION_LEVEL_META,
} from "@/constants/employer-permissions";
import { useRecruiterProfile } from "@/hooks/recruiter/useRecruiterProfile";
import { CompanyTeamPanel } from "./CompanyTeamPanel";
import { ErrorState } from "@/components/ui/StateViews";

function PermissionsSkeleton() {
  return (
    <div className="max-w-7xl mx-auto p-6 md:p-8 space-y-6 animate-pulse">
      <div className="h-5 w-40 bg-surface-subtle rounded" />
      <div className="bg-surface-card border border-border-default rounded-2xl p-6 space-y-4">
        <div className="h-7 w-72 bg-surface-subtle rounded" />
        <div className="h-4 w-2/3 bg-surface-muted rounded" />
        <div className="flex gap-3 pt-2">
          <div className="h-10 w-40 bg-surface-subtle rounded-lg" />
          <div className="h-10 w-40 bg-surface-muted rounded-lg" />
        </div>
      </div>
      <div className="bg-surface-card border border-border-default rounded-2xl p-6 space-y-4">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="h-12 bg-surface-muted rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export default function EmployerPermissionsGuide() {
  const { recruiterProfile, isLoading, isError } = useRecruiterProfile();
  const [selectedTab, setSelectedTab] = useState<"team" | "permissions" | null>(
    null,
  );

  if (isLoading) {
    return <PermissionsSkeleton />;
  }

  if (isError) {
    return (
      <div className="max-w-7xl mx-auto p-6 md:p-8">
        <div className="bg-surface-card border border-border-default rounded-2xl p-6">
          <ErrorState
            title="Không thể tải thông tin vai trò nhà tuyển dụng"
            message="Vui lòng kiểm tra kết nối hoặc tải lại trang."
          />
        </div>
      </div>
    );
  }

  const isOwner = recruiterProfile?.companyRole === "OWNER";
  const activeTab = selectedTab ?? (isOwner ? "team" : "permissions");
  const companyName = recruiterProfile?.company?.name || "Quý doanh nghiệp";
  const hrName =
    recruiterProfile?.account?.userName ||
    recruiterProfile?.account?.email ||
    "Nhà tuyển dụng";

  return (
    <div className="max-w-7xl mx-auto p-6 md:p-8 space-y-6 pb-14">
      <div>
        <h1 className="text-2xl font-bold text-text-primary tracking-tight">
          {activeTab === "team"
            ? "Đội ngũ HR công ty"
            : "Hướng dẫn & Bảng phân quyền Nhà tuyển dụng"}
        </h1>
        <p className="text-sm text-text-muted mt-1">
          {activeTab === "team"
            ? `Theo dõi nhân sự tuyển dụng và khối lượng công việc thực tế tại ${companyName}.`
            : "Quy tắc cô lập dữ liệu giữa Quản trị viên công ty và HR tuyển dụng nhằm tránh chồng chéo thao tác ứng viên."}
        </p>

        <div
          role="tablist"
          aria-label="Đội ngũ và phân quyền nhà tuyển dụng"
          className="mt-5 flex items-center gap-2 border-b border-border-default"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "team"}
            onClick={() => setSelectedTab("team")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm border-b-2 transition-colors cursor-pointer ${
              activeTab === "team"
                ? "border-primary text-primary font-bold"
                : "border-transparent text-text-secondary hover:text-text-primary font-medium"
            }`}
          >
            <Users size={16} />
            <span>Đội ngũ HR công ty</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "permissions"}
            onClick={() => setSelectedTab("permissions")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm border-b-2 transition-colors cursor-pointer ${
              activeTab === "permissions"
                ? "border-primary text-primary font-bold"
                : "border-transparent text-text-secondary hover:text-text-primary font-medium"
            }`}
          >
            <ShieldCheck size={16} />
            <span>Bảng phân quyền &amp; Hướng dẫn</span>
          </button>
        </div>
      </div>

      {activeTab === "team" ? (
        <CompanyTeamPanel
          isOwner={isOwner}
          onSwitchToGuide={() => setSelectedTab("permissions")}
        />
      ) : (
        <>
          {/* Thẻ trạng thái vai trò hiện tại */}
          <section className="bg-surface-card border border-border-default rounded-2xl p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex items-start gap-4">
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                  isOwner
                    ? "bg-primary-light text-primary"
                    : "bg-info-light text-info-text"
                }`}
              >
                {isOwner ? <ShieldCheck size={24} /> : <UserCheck size={24} />}
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    Vai trò hiện tại của bạn tại {companyName}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                      isOwner
                        ? "bg-primary-light text-primary border-primary/20"
                        : "bg-info-light text-info-text border-info-border"
                    }`}
                  >
                    <Shield size={12} />
                    {isOwner
                      ? "Quản trị viên công ty (OWNER)"
                      : "HR tuyển dụng (RECRUITER)"}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-text-primary">
                  {hrName}
                </h2>
                <p className="text-sm text-text-secondary max-w-2xl leading-relaxed">
                  {isOwner
                    ? "Bạn có quyền quản trị hồ sơ công ty, mua gói dịch vụ, giám sát toàn công ty ở chế độ Chỉ đọc và bàn giao tin tuyển dụng giữa các HR."
                    : "Bạn có toàn quyền tạo tin mới (dùng chung credit công ty), sàng lọc CV, gửi email và lên lịch phỏng vấn cho các tin do chính bạn phụ trách."}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                href="/employer-jobs"
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold transition-colors"
              >
                <Briefcase size={16} />
                <span>Quản lý tin tuyển dụng</span>
              </Link>
              <Link
                href="/applications"
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-surface-card hover:bg-surface-subtle text-text-primary border border-border-default text-sm font-semibold transition-colors"
              >
                <Users size={16} />
                <span>Hồ sơ ứng viên</span>
              </Link>
            </div>
          </section>

          {/* Bảng phân quyền chi tiết */}
          <section className="bg-surface-card border border-border-default rounded-2xl shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-border-default flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-text-primary">
                  Bảng ma trận phân quyền chi tiết
                </h2>
                <p className="text-xs text-text-muted mt-0.5">
                  So sánh quyền truy cập và thao tác thực tế được bảo vệ đồng bộ
                  cả trên giao diện lẫn API Backend.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-200">
                <thead>
                  <tr className="bg-surface-subtle/80 border-b border-border-default text-[11px] font-bold uppercase tracking-wider text-text-muted">
                    <th className="py-3.5 px-6 w-[38%]">
                      Nhóm &amp; Chức năng
                    </th>
                    <th className="py-3.5 px-5 w-[31%]">
                      Quản trị viên công ty (OWNER)
                    </th>
                    <th className="py-3.5 px-5 w-[31%]">
                      HR tuyển dụng (RECRUITER)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle text-sm">
                  {EMPLOYER_PERMISSION_GROUPS.map((group) => (
                    <React.Fragment key={group.id}>
                      <tr className="bg-surface-page/80">
                        <td
                          colSpan={3}
                          className="py-2.5 px-6 text-xs font-bold uppercase tracking-wide text-text-primary"
                        >
                          {group.title}
                        </td>
                      </tr>
                      {group.rows.map((row) => {
                        const ownerBadge =
                          PERMISSION_LEVEL_META[row.ownerLevel];
                        const recruiterBadge =
                          PERMISSION_LEVEL_META[row.recruiterLevel];

                        return (
                          <tr
                            key={row.id}
                            className="hover:bg-surface-subtle/40 transition-colors"
                          >
                            <td className="py-4 px-6 align-top">
                              <p className="font-semibold text-text-primary">
                                {row.action}
                              </p>
                              <p className="text-xs text-text-muted mt-0.5 leading-relaxed">
                                {row.detail}
                              </p>
                            </td>
                            <td className="py-4 px-5 align-top">
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${ownerBadge.badgeClass}`}
                              >
                                {ownerBadge.label}
                              </span>
                              <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
                                {row.ownerNote}
                              </p>
                            </td>
                            <td className="py-4 px-5 align-top">
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${recruiterBadge.badgeClass}`}
                              >
                                {recruiterBadge.label}
                              </span>
                              <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
                                {row.recruiterNote}
                              </p>
                            </td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Quy trình 3 bước chống xung đột */}
          <section className="space-y-4">
            <div>
              <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
                <ArrowRightLeft size={18} className="text-primary" />
                <span>Quy trình 3 bước vận hành chống xung đột HR</span>
              </h2>
              <p className="text-xs text-text-muted mt-0.5">
                Áp dụng khi công ty có nhiều nhân sự tuyển dụng cùng hoạt động
                song song.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {ANTI_CONFLICT_WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="bg-surface-card border border-border-default rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-primary-light text-primary font-bold text-sm">
                      {item.step}
                    </div>
                    <h3 className="text-base font-bold text-text-primary">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <p className="text-[11px] font-semibold text-text-muted pt-3 border-t border-border-subtle">
                    {item.roleHint}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
