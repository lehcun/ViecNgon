"use client";

import React, { useState } from "react";
import toast from "react-hot-toast";
import type { DashboardChartRange, EmployerScope } from "@viecngon/types";
import { useEmployerDashboardOverview } from "@/hooks/recruiter/useEmployerDashboardOverview";
import { ErrorState } from "@/components/ui/StateViews";
import { EmployerDashboardHero } from "./dashboard/EmployerDashboardHero";
import { EmployerKpiGrid } from "./dashboard/EmployerKpiGrid";
import { EmployerRecruitmentChart } from "./dashboard/EmployerRecruitmentChart";
import { EmployerActionQueueCard } from "./dashboard/EmployerActionQueueCard";
import { EmployerRecentJobsCard } from "./dashboard/EmployerRecentJobsCard";
import { EmployerRecentApplicantsCard } from "./dashboard/EmployerRecentApplicantsCard";
import { EmployerDashboardSkeleton } from "./dashboard/EmployerDashboardSkeleton";

const EmployerMainContent = () => {
  const [range, setRange] = useState<DashboardChartRange>("7d");
  const [selectedScope, setSelectedScope] = useState<EmployerScope | undefined>(
    undefined,
  );

  const { data, isLoading, isFetching, isError, refetch } =
    useEmployerDashboardOverview({
      range,
      scope: selectedScope,
    });

  const handleScopeChange = (nextScope: EmployerScope) => {
    if (nextScope === (data?.effectiveScope ?? selectedScope)) return;
    setSelectedScope(nextScope);
    toast.success(
      nextScope === "company"
        ? "Đang xem số liệu toàn công ty"
        : "Đang xem số liệu tin bạn phụ trách",
    );
  };

  if (isError && !data) {
    return (
      <ErrorState
        message="Không thể tải dữ liệu bảng điều khiển tuyển dụng. Vui lòng thử lại."
        onRetry={() => void refetch()}
      />
    );
  }

  if (isLoading || !data) {
    return <EmployerDashboardSkeleton />;
  }

  return (
    <div className="flex flex-col gap-6">
      <EmployerDashboardHero
        data={data}
        isFetching={isFetching}
        onScopeChange={handleScopeChange}
      />

      <EmployerKpiGrid kpis={data.kpis} />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <EmployerRecruitmentChart
          trend={data.trend}
          funnel={data.funnel}
          range={range}
          onRangeChange={setRange}
        />
        <EmployerActionQueueCard
          queue={data.actionQueue}
          effectiveScope={data.effectiveScope}
          canSwitchScope={data.canSwitchScope}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <EmployerRecentJobsCard jobs={data.recentJobs} />
        <EmployerRecentApplicantsCard applicants={data.recentApplicants} />
      </div>
    </div>
  );
};

export default EmployerMainContent;
