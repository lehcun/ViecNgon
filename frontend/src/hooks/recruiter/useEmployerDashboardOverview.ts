"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type {
  DashboardChartRange,
  EmployerDashboardOverviewResponse,
  EmployerScope,
} from "@viecngon/types";
import { recruiterKeys } from "@/queries/queryKeys";

interface UseEmployerDashboardOverviewParams {
  range: DashboardChartRange;
  scope?: EmployerScope;
}

const fetchEmployerDashboardOverview = async ({
  range,
  scope,
}: UseEmployerDashboardOverviewParams): Promise<EmployerDashboardOverviewResponse> => {
  const params = new URLSearchParams({ range });
  if (scope) {
    params.set("scope", scope);
  }

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/recruiter/dashboard/overview?${params.toString()}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
    },
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || "Không thể tải dữ liệu bảng điều khiển tuyển dụng.",
    );
  }

  return response.json();
};

export const useEmployerDashboardOverview = ({
  range,
  scope,
}: UseEmployerDashboardOverviewParams) => {
  return useQuery<EmployerDashboardOverviewResponse>({
    queryKey: recruiterKeys.dashboardOverview(range, scope),
    queryFn: () => fetchEmployerDashboardOverview({ range, scope }),
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
    retry: 1,
  });
};
