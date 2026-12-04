"use client";

import React from "react";
import Link from "next/link";
import { Building2, Loader2, Plus, User } from "lucide-react";
import type {
  EmployerDashboardOverviewResponse,
  EmployerScope,
} from "@viecngon/types";
import { EmployerRoleBadge } from "./EmployerRoleBadge";

interface EmployerDashboardHeroProps {
  data: EmployerDashboardOverviewResponse;
  isFetching: boolean;
  onScopeChange: (scope: EmployerScope) => void;
}

export function EmployerDashboardHero({
  data,
  isFetching,
  onScopeChange,
}: EmployerDashboardHeroProps) {
  const isCompanyScope = data.effectiveScope === "company";

  return (
    <section className="bg-primary-dark rounded-2xl p-6 md:p-7 border border-slate-800 shadow-sm relative overflow-hidden">
      <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5 mb-2.5">
            <EmployerRoleBadge
              role={data.role}
              companyName={data.companyName}
              variant="dark"
            />
            <Link
              href="/employer-permissions"
              className="text-xs font-semibold text-sky-300 hover:text-white underline underline-offset-4 transition-colors"
            >
              Xem bảng phân quyền HR
            </Link>
          </div>

          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight mb-1.5">
            Xin chào, {data.companyName}
          </h1>

          <p className="text-sm text-slate-300 leading-relaxed">
            {isCompanyScope ? (
              <>
                Phạm vi toàn công ty • Đang quản lý{" "}
                <span className="font-bold text-white tabular-nums">
                  {data.kpis.totalJobs.count} tin tuyển dụng
                </span>{" "}
                và{" "}
                <span className="font-bold text-white tabular-nums">
                  {data.kpis.totalApplications.count} hồ sơ ứng tuyển
                </span>
                .
              </>
            ) : (
              <>
                Phạm vi của bạn ({data.recruiterName}) • Đang phụ trách{" "}
                <span className="font-bold text-white tabular-nums">
                  {data.kpis.totalJobs.count} tin tuyển dụng
                </span>{" "}
                và{" "}
                <span className="font-bold text-white tabular-nums">
                  {data.kpis.totalApplications.count} hồ sơ ứng tuyển
                </span>
                .
              </>
            )}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0">
          {data.canSwitchScope && (
            <div
              role="group"
              aria-label="Phạm vi dữ liệu"
              className="inline-flex items-center bg-white/10 border border-white/15 rounded-lg p-1"
            >
              <button
                type="button"
                aria-pressed={isCompanyScope}
                onClick={() => onScopeChange("company")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  isCompanyScope
                    ? "bg-white text-primary-dark shadow-xs"
                    : "text-slate-200 hover:text-white hover:bg-white/10"
                }`}
              >
                <Building2 size={13} />
                <span>Toàn công ty</span>
              </button>
              <button
                type="button"
                aria-pressed={!isCompanyScope}
                onClick={() => onScopeChange("mine")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  !isCompanyScope
                    ? "bg-white text-primary-dark shadow-xs"
                    : "text-slate-200 hover:text-white hover:bg-white/10"
                }`}
              >
                <User size={13} />
                <span>Của tôi</span>
              </button>
              {isFetching && (
                <Loader2
                  size={14}
                  className="animate-spin text-sky-300 mx-1.5 shrink-0"
                  aria-label="Đang cập nhật dữ liệu"
                />
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={`/applications?status=CHO_DUYET&quick=unreviewed${
                data.canSwitchScope && isCompanyScope ? "&scope=company" : ""
              }`}
              className="inline-flex items-center justify-center bg-white/10 hover:bg-white/20 text-white border border-white/20 px-4 py-2.5 rounded-lg font-semibold text-sm transition-colors"
            >
              Xem hồ sơ chờ duyệt
            </Link>
            <Link
              href="/post-job"
              className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white px-5 py-2.5 rounded-lg font-semibold text-sm transition-colors shadow-xs"
            >
              <Plus size={18} />
              <span>Tạo tin tuyển dụng mới</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
