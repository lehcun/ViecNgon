"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  AdminCompanyActionResponse,
  AdminCompanyDetailResponse,
  AdminCompanyKybActionPayload,
  AdminCompanyListResponse,
  AdminCompanyPostActionResponse,
  AdminCompanyPostModeratePayload,
  AdminCompanyQueryParams,
  AdminCompanySuspendPayload,
  AdminCompanyUnsuspendPayload,
} from "@viecngon/types";
import { toast } from "react-hot-toast";
import { API_BASE_URL } from "@/lib/env";
import {
  adminCompanyKeys,
  adminJobKeys,
  companyKeys,
} from "@/queries/queryKeys";

async function requestAdminCompaniesApi<T>(
  endpoint: string,
  options: RequestInit = {},
  fallbackError = "Đã có lỗi xảy ra khi thao tác quản lý doanh nghiệp.",
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
    credentials: "include",
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    const rawMsg = errorBody?.message;
    const message = Array.isArray(rawMsg)
      ? rawMsg[0]
      : typeof rawMsg === "string"
        ? rawMsg
        : fallbackError;
    throw new Error(message);
  }

  return response.json();
}

function buildCompaniesQuery(params: AdminCompanyQueryParams): string {
  const search = new URLSearchParams();
  if (params.page) search.set("page", String(params.page));
  if (params.limit) search.set("limit", String(params.limit));
  if (params.q && params.q.trim()) search.set("q", params.q.trim());
  if (params.kybStatus && params.kybStatus !== "ALL") {
    search.set("kybStatus", params.kybStatus);
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export function useAdminCompanies(params: AdminCompanyQueryParams) {
  return useQuery<AdminCompanyListResponse>({
    queryKey: adminCompanyKeys.list(params),
    queryFn: () =>
      requestAdminCompaniesApi<AdminCompanyListResponse>(
        `/admin/companies${buildCompaniesQuery(params)}`,
        { method: "GET" },
        "Không thể tải danh sách doanh nghiệp.",
      ),
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
  });
}

export function useAdminCompanyDetail(companyId: string | null) {
  return useQuery<AdminCompanyDetailResponse>({
    queryKey: adminCompanyKeys.detail(companyId ?? ""),
    enabled: Boolean(companyId),
    queryFn: () =>
      requestAdminCompaniesApi<AdminCompanyDetailResponse>(
        `/admin/companies/${companyId}`,
        { method: "GET" },
        "Không thể tải chi tiết doanh nghiệp.",
      ),
  });
}

export function useModerateCompanyKyb() {
  const queryClient = useQueryClient();

  return useMutation<
    AdminCompanyActionResponse,
    Error,
    { companyId: string; payload: AdminCompanyKybActionPayload }
  >({
    mutationFn: ({ companyId, payload }) =>
      requestAdminCompaniesApi<AdminCompanyActionResponse>(
        `/admin/companies/${companyId}/kyb`,
        {
          method: "PATCH",
          body: JSON.stringify(payload),
        },
        "Không thể cập nhật trạng thái xác thực doanh nghiệp.",
      ),
    onSuccess: (data, variables) => {
      toast.success(data.message);
      void queryClient.invalidateQueries({ queryKey: adminCompanyKeys.all });
      void queryClient.invalidateQueries({
        queryKey: adminCompanyKeys.detail(variables.companyId),
      });
      void queryClient.invalidateQueries({ queryKey: companyKeys.all });
    },
    onError: (err) => toast.error(err.message),
  });
}

export function useSuspendCompany() {
  const queryClient = useQueryClient();

  return useMutation<
    AdminCompanyActionResponse,
    Error,
    { companyId: string; payload: AdminCompanySuspendPayload }
  >({
    mutationFn: ({ companyId, payload }) =>
      requestAdminCompaniesApi<AdminCompanyActionResponse>(
        `/admin/companies/${companyId}/suspend`,
        {
          method: "PATCH",
          body: JSON.stringify(payload),
        },
        "Không thể đình chỉ doanh nghiệp.",
      ),
    onSuccess: (data, variables) => {
      toast.success(data.message);
      void queryClient.invalidateQueries({ queryKey: adminCompanyKeys.all });
      void queryClient.invalidateQueries({
        queryKey: adminCompanyKeys.detail(variables.companyId),
      });
      void queryClient.invalidateQueries({ queryKey: adminJobKeys.all });
      void queryClient.invalidateQueries({ queryKey: companyKeys.all });
    },
    onError: (err) => toast.error(err.message),
  });
}

export function useUnsuspendCompany() {
  const queryClient = useQueryClient();

  return useMutation<
    AdminCompanyActionResponse,
    Error,
    { companyId: string; payload?: AdminCompanyUnsuspendPayload }
  >({
    mutationFn: ({ companyId, payload }) =>
      requestAdminCompaniesApi<AdminCompanyActionResponse>(
        `/admin/companies/${companyId}/unsuspend`,
        {
          method: "PATCH",
          body: JSON.stringify(payload ?? {}),
        },
        "Không thể gỡ đình chỉ doanh nghiệp.",
      ),
    onSuccess: (data, variables) => {
      toast.success(data.message);
      void queryClient.invalidateQueries({ queryKey: adminCompanyKeys.all });
      void queryClient.invalidateQueries({
        queryKey: adminCompanyKeys.detail(variables.companyId),
      });
      void queryClient.invalidateQueries({ queryKey: companyKeys.all });
    },
    onError: (err) => toast.error(err.message),
  });
}

export function useModerateCompanyPost() {
  const queryClient = useQueryClient();

  return useMutation<
    AdminCompanyPostActionResponse,
    Error,
    {
      companyId: string;
      postId: string;
      payload: AdminCompanyPostModeratePayload;
    }
  >({
    mutationFn: ({ companyId, postId, payload }) =>
      requestAdminCompaniesApi<AdminCompanyPostActionResponse>(
        `/admin/companies/${companyId}/posts/${postId}/moderate`,
        {
          method: "PATCH",
          body: JSON.stringify(payload),
        },
        "Không thể cập nhật trạng thái bài viết.",
      ),
    onSuccess: (data, variables) => {
      toast.success(data.message);
      void queryClient.invalidateQueries({
        queryKey: adminCompanyKeys.detail(variables.companyId),
      });
      void queryClient.invalidateQueries({ queryKey: companyKeys.all });
    },
    onError: (err) => toast.error(err.message),
  });
}
