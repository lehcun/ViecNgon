"use client";

import { useQuery } from "@tanstack/react-query";
import type {
  CompanyDirectoryQuery,
  CompanyDirectoryResponse,
} from "@viecngon/types";
import { API_BASE_URL } from "@/lib/env";
import { companyKeys } from "@/queries/queryKeys";

export function useCompaniesDirectory(filters: CompanyDirectoryQuery) {
  const params = new URLSearchParams();
  if (filters.q?.trim()) params.set("q", filters.q.trim());
  if (filters.thanhPho?.trim()) params.set("thanhPho", filters.thanhPho.trim());
  if (filters.moHinhCongTy?.trim()) {
    params.set("moHinhCongTy", filters.moHinhCongTy.trim());
  }
  if (filters.hasActiveJobs === true || filters.hasActiveJobs === "true") {
    params.set("hasActiveJobs", "true");
  }
  if (filters.page) params.set("page", String(filters.page));
  if (filters.limit) params.set("limit", String(filters.limit));

  const queryString = params.toString();

  return useQuery<CompanyDirectoryResponse>({
    queryKey: companyKeys.directory({ ...filters }),
    staleTime: 2 * 60 * 1000,
    queryFn: async () => {
      const url = queryString
        ? `${API_BASE_URL}/company/directory?${queryString}`
        : `${API_BASE_URL}/company/directory`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) {
        throw new Error("Không thể tải danh sách công ty IT");
      }
      return res.json();
    },
  });
}
