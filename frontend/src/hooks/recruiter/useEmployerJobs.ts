"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  CompanyHrMemberItem,
  EmployerJobsResponse,
  EmployerJobsQueryParams,
  JobDeleteCheckResponse,
  ReassignEmployerJobResponse,
  RepostJobPayload,
} from "@viecngon/types";
import toast from "react-hot-toast";
import { API_BASE_URL } from "@/lib/env";
import { applicationKeys, jobKeys, recruiterKeys } from "@/queries/queryKeys";

export const EMPLOYER_JOBS_QUERY_KEY = ["employerJobs"] as const;

/**
 * Hook fetch danh sách tin tuyển dụng có tìm kiếm, lọc status và phân trang
 */
export function useEmployerJobs(params: EmployerJobsQueryParams = {}) {
  const {
    page = 1,
    limit = 10,
    search = "",
    status = "ALL",
    sortBy = "newest",
    scope = "mine",
    ownerHrId,
  } = params;

  return useQuery<EmployerJobsResponse, Error>({
    queryKey: [
      ...EMPLOYER_JOBS_QUERY_KEY,
      { page, limit, search, status, sortBy, scope, ownerHrId: ownerHrId ?? "" },
    ],
    queryFn: async ({ signal }) => {
      const searchParams = new URLSearchParams();
      if (page) searchParams.set("page", String(page));
      if (limit) searchParams.set("limit", String(limit));
      if (search && search.trim() !== "") searchParams.set("search", search.trim());
      if (status && status !== "ALL") searchParams.set("status", status);
      if (sortBy) searchParams.set("sortBy", sortBy);
      if (scope) searchParams.set("scope", scope);
      if (ownerHrId && ownerHrId.trim() !== "") {
        searchParams.set("ownerHrId", ownerHrId.trim());
      }

      const url = `${API_BASE_URL}/employer/jobs?${searchParams.toString()}`;

      const res = await fetch(url, {
        method: "GET",
        credentials: "include",
        signal,
      });

      if (!res.ok) {
        const errorJson = await res.json().catch(() => null);
        const errorMsg =
          (Array.isArray(errorJson?.message)
            ? errorJson.message[0]
            : errorJson?.message) || "Không thể tải danh sách tin tuyển dụng.";
        throw new Error(errorMsg);
      }

      return res.json() as Promise<EmployerJobsResponse>;
    },
    staleTime: 1000 * 60, // 1 phút
  });
}

/**
 * Hook Mutation đăng lại / gia hạn tin tuyển dụng (POST /employer/jobs/:id/repost)
 */
export function useRepostJob() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, { jobId: string; payload: RepostJobPayload }>({
    mutationFn: async ({ jobId, payload }) => {
      const res = await fetch(`${API_BASE_URL}/employer/jobs/${jobId}/repost`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.message || "Không thể đăng lại tin tuyển dụng.");
      }

      return res.json();
    },
    onSuccess: () => {
      toast.success("Đăng lại và gia hạn tin tuyển dụng thành công!");
      void queryClient.invalidateQueries({ queryKey: EMPLOYER_JOBS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ["recruiterMetrics"] });
    },
    onError: (error) => {
      toast.error(error.message || "Đã xảy ra lỗi khi đăng lại tin tuyển dụng.");
    },
  });
}

/**
 * Hook Mutation tạm ẩn / hiện tin tuyển dụng (PATCH /employer/jobs/:id/toggle-visibility)
 */
export function useToggleJobVisibility() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, string>({
    mutationFn: async (jobId: string) => {
      const res = await fetch(`${API_BASE_URL}/employer/jobs/${jobId}/toggle-visibility`, {
        method: "PATCH",
        credentials: "include",
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.message || "Không thể thay đổi trạng thái tin tuyển dụng.");
      }

      return res.json();
    },
    onSuccess: () => {
      toast.success("Đã cập nhật trạng thái hiển thị của tin!");
      void queryClient.invalidateQueries({ queryKey: EMPLOYER_JOBS_QUERY_KEY });
    },
    onError: (error) => {
      toast.error(error.message || "Lỗi cập nhật trạng thái tin.");
    },
  });
}

/**
 * Hook kiểm tra ràng buộc dữ liệu trước khi xóa tin tuyển dụng (GET /employer/jobs/:id/delete-check)
 */
export function useEmployerJobDeleteCheck(
  jobId: string | null,
  enabled: boolean,
) {
  return useQuery<JobDeleteCheckResponse>({
    queryKey: jobKeys.employerDeleteCheck(jobId ?? ""),
    queryFn: async () => {
      const res = await fetch(
        `${API_BASE_URL}/employer/jobs/${jobId}/delete-check`,
        {
          method: "GET",
          credentials: "include",
        },
      );
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(
          errJson?.message || "Không thể kiểm tra ràng buộc xóa tin tuyển dụng.",
        );
      }
      return res.json();
    },
    enabled: Boolean(jobId && enabled),
    staleTime: 0,
    retry: false,
  });
}

/**
 * Hook Mutation xóa tin tuyển dụng có kiểm tra quyền sở hữu (DELETE /employer/jobs/:id)
 */
export function useDeleteEmployerJob() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, string>({
    mutationFn: async (jobId: string) => {
      const res = await fetch(`${API_BASE_URL}/employer/jobs/${jobId}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.message || "Không thể xóa tin tuyển dụng.");
      }

      return res.json();
    },
    onSuccess: () => {
      toast.success("Đã xóa tin tuyển dụng thành công!");
      void queryClient.invalidateQueries({ queryKey: EMPLOYER_JOBS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ["recruiterMetrics"] });
    },
    onError: (error) => {
      toast.error(error.message || "Đã xảy ra lỗi khi xóa tin tuyển dụng.");
    },
  });
}

/** Lấy danh sách HR cùng công ty để Owner bàn giao phụ trách tin tuyển dụng */
export function useCompanyHrMembers(enabled = true) {
  return useQuery<CompanyHrMemberItem[], Error>({
    queryKey: recruiterKeys.companyHrs(),
    queryFn: async ({ signal }) => {
      const res = await fetch(`${API_BASE_URL}/employer/jobs/company-hrs`, {
        method: "GET",
        credentials: "include",
        signal,
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(
          errJson?.message || "Không thể tải danh sách HR trong công ty.",
        );
      }
      return res.json() as Promise<CompanyHrMemberItem[]>;
    },
    enabled,
    staleTime: 1000 * 60 * 2,
  });
}

/** Owner chuyển quyền phụ trách tin tuyển dụng sang HR khác cùng công ty */
export function useReassignEmployerJob() {
  const queryClient = useQueryClient();

  return useMutation<
    ReassignEmployerJobResponse,
    Error,
    { jobId: string; targetMaNTD: string }
  >({
    mutationFn: async ({ jobId, targetMaNTD }) => {
      const res = await fetch(`${API_BASE_URL}/employer/jobs/${jobId}/reassign`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ targetMaNTD }),
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(
          errJson?.message || "Không thể bàn giao người phụ trách tin tuyển dụng.",
        );
      }
      return res.json() as Promise<ReassignEmployerJobResponse>;
    },
    onSuccess: (data, variables) => {
      toast.success(data?.message || "Đã bàn giao người phụ trách thành công!");
      void queryClient.invalidateQueries({ queryKey: EMPLOYER_JOBS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ["employerJobDetail", variables.jobId] });
      void queryClient.invalidateQueries({ queryKey: applicationKeys.all });
      void queryClient.invalidateQueries({ queryKey: ["application-detail"] });
      void queryClient.invalidateQueries({ queryKey: ["employer-application"] });
    },
    onError: (error) => {
      toast.error(error.message || "Lỗi khi bàn giao người phụ trách.");
    },
  });
}

