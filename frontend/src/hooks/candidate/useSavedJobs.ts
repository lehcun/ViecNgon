"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SavedJobItem, ToggleSavedJobResponse } from "@viecngon/types";
import toast from "react-hot-toast";
import { API_BASE_URL } from "@/lib/env";
import { candidateKeys } from "@/queries/queryKeys";
import { useAuthStore } from "@/store/authStore";

export function useSavedJobIds() {
  const { isAuthenticated, user } = useAuthStore();
  const isCandidate = isAuthenticated && user?.role === "UNGVIEN";

  return useQuery<string[]>({
    queryKey: candidateKeys.savedJobIds(),
    enabled: isCandidate,
    staleTime: 60 * 1000,
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/candidate/saved-jobs/ids`, {
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error("Không thể tải danh sách việc làm đã lưu");
      }
      return res.json();
    },
  });
}

export function useSavedJobs() {
  const { isAuthenticated, user } = useAuthStore();
  const isCandidate = isAuthenticated && user?.role === "UNGVIEN";

  return useQuery<SavedJobItem[]>({
    queryKey: candidateKeys.savedJobs(),
    enabled: isCandidate,
    staleTime: 60 * 1000,
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/candidate/saved-jobs`, {
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error("Không thể tải danh sách việc làm đã lưu");
      }
      return res.json();
    },
  });
}

export function useToggleSaveJob() {
  const queryClient = useQueryClient();

  return useMutation<
    ToggleSavedJobResponse,
    Error,
    string,
    { previousIds?: string[] }
  >({
    mutationFn: async (jobId: string) => {
      const res = await fetch(
        `${API_BASE_URL}/candidate/saved-jobs/${encodeURIComponent(jobId)}/toggle`,
        {
          method: "POST",
          credentials: "include",
        },
      );
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Không thể cập nhật trạng thái lưu việc");
      }
      return res.json();
    },
    onMutate: async (jobId) => {
      await queryClient.cancelQueries({ queryKey: candidateKeys.savedJobIds() });
      const previousIds = queryClient.getQueryData<string[]>(
        candidateKeys.savedJobIds(),
      );
      queryClient.setQueryData<string[]>(candidateKeys.savedJobIds(), (old) => {
        const current = old ?? [];
        return current.includes(jobId)
          ? current.filter((id) => id !== jobId)
          : [...current, jobId];
      });
      return { previousIds };
    },
    onSuccess: (res) => {
      toast.success(res.message);
      void queryClient.invalidateQueries({ queryKey: candidateKeys.savedJobs() });
      void queryClient.invalidateQueries({
        queryKey: candidateKeys.savedJobIds(),
      });
    },
    onError: (err, _jobId, context) => {
      if (context?.previousIds) {
        queryClient.setQueryData(
          candidateKeys.savedJobIds(),
          context.previousIds,
        );
      }
      toast.error(err.message || "Không thể cập nhật việc làm đã lưu");
    },
  });
}
