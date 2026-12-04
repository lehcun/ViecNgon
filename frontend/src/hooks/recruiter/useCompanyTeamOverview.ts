"use client";

import { useQuery } from "@tanstack/react-query";
import type { CompanyTeamOverviewResponse } from "@viecngon/types";
import { recruiterKeys } from "@/queries/queryKeys";

interface UseCompanyTeamOverviewOptions {
  enabled?: boolean;
}

const fetchCompanyTeamOverview =
  async (): Promise<CompanyTeamOverviewResponse> => {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/recruiter/team`,
      {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      },
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.message || "Không thể tải danh sách đội ngũ HR công ty.",
      );
    }

    return response.json();
  };

export const useCompanyTeamOverview = (
  options?: UseCompanyTeamOverviewOptions,
) => {
  return useQuery<CompanyTeamOverviewResponse>({
    queryKey: recruiterKeys.teamOverview(),
    queryFn: fetchCompanyTeamOverview,
    enabled: Boolean(options?.enabled),
    staleTime: 60 * 1000,
    retry: 1,
  });
};
