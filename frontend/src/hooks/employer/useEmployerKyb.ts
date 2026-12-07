"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  EmployerKybStatusResponse,
  ResubmitKybPayload,
} from "@viecngon/types";
import toast from "react-hot-toast";
import { throwApiFormError } from "@/lib/validation";
import { recruiterKeys } from "@/queries/queryKeys";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export function useEmployerKybStatus(enabled = true) {
  return useQuery<EmployerKybStatusResponse>({
    queryKey: recruiterKeys.kybStatus(),
    queryFn: async () => {
      const response = await fetch(`${API_URL}/recruiter/kyb-status`, {
        method: "GET",
        credentials: "include",
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || "Không thể tải trạng thái xác thực KYB.");
      }
      return response.json();
    },
    enabled,
    staleTime: 15 * 1000,
    retry: 1,
  });
}

export function useResubmitKyb() {
  const queryClient = useQueryClient();

  return useMutation<EmployerKybStatusResponse, Error, ResubmitKybPayload>({
    mutationFn: async (payload) => {
      const response = await fetch(`${API_URL}/recruiter/kyb-resubmit`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        await throwApiFormError(response, "Không thể nộp lại hồ sơ KYB.");
      }
      return response.json();
    },
    onSuccess: (data) => {
      toast.success("Đã cập nhật hồ sơ KYB và gửi lại Quản trị viên xét duyệt!");
      queryClient.setQueryData(recruiterKeys.kybStatus(), data);
    },
    onError: (error) => {
      toast.error(error.message || "Không thể nộp lại hồ sơ KYB.");
    },
  });
}
