"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CompanyFollowResponse,
  FollowedCompanyItem,
} from "@viecngon/types";
import toast from "react-hot-toast";
import { API_BASE_URL } from "@/lib/env";
import { candidateKeys, companyKeys } from "@/queries/queryKeys";
import { useAuthStore } from "@/store/authStore";

export function useFollowedCompanies() {
  const { isAuthenticated, user } = useAuthStore();
  const isCandidate = isAuthenticated && user?.role === "UNGVIEN";

  return useQuery<FollowedCompanyItem[]>({
    queryKey: candidateKeys.followedCompanies(),
    enabled: isCandidate,
    staleTime: 60 * 1000,
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/candidate/followed-companies`, {
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error("Không thể tải danh sách công ty đang theo dõi");
      }
      return res.json();
    },
  });
}

export function useUnfollowCompany() {
  const queryClient = useQueryClient();

  return useMutation<CompanyFollowResponse, Error, string>({
    mutationFn: async (companyId: string) => {
      const res = await fetch(
        `${API_BASE_URL}/company/${encodeURIComponent(companyId)}/follow`,
        {
          method: "POST",
          credentials: "include",
        },
      );
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Không thể cập nhật theo dõi công ty");
      }
      return res.json();
    },
    onSuccess: (res, companyId) => {
      toast.success(res.message || "Đã cập nhật theo dõi công ty");
      void queryClient.invalidateQueries({
        queryKey: candidateKeys.followedCompanies(),
      });
      void queryClient.invalidateQueries({
        queryKey: companyKeys.followStatus(companyId),
      });
    },
    onError: (err) => {
      toast.error(err.message || "Có lỗi xảy ra");
    },
  });
}
