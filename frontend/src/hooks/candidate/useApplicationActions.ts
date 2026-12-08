"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  RespondInterviewPayload,
  WithdrawApplicationPayload,
} from "@viecngon/types";
import toast from "react-hot-toast";
import { API_BASE_URL } from "@/lib/env";
import { candidateKeys } from "@/queries/queryKeys";

export function useWithdrawApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      applicationId,
      payload,
    }: {
      applicationId: string;
      payload: WithdrawApplicationPayload;
    }) => {
      const res = await fetch(
        `${API_BASE_URL}/candidate/applications/${encodeURIComponent(applicationId)}/withdraw`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        },
      );
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Không thể rút đơn ứng tuyển");
      }
      return res.json();
    },
    onSuccess: () => {
      toast.success("Đã rút đơn ứng tuyển");
      void queryClient.invalidateQueries({ queryKey: ["jobDetail"] });
      void queryClient.invalidateQueries({ queryKey: ["jobs-search"] });
      void queryClient.invalidateQueries({
        queryKey: candidateKeys.appliedJobs(),
      });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Không thể rút đơn ứng tuyển");
    },
  });
}

export function useRespondInterview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      applicationId,
      interviewId,
      payload,
    }: {
      applicationId: string;
      interviewId: string;
      payload: RespondInterviewPayload;
    }) => {
      const res = await fetch(
        `${API_BASE_URL}/candidate/applications/${encodeURIComponent(applicationId)}/interviews/${encodeURIComponent(interviewId)}/respond`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        },
      );
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Không thể gửi phản hồi lịch phỏng vấn");
      }
      return res.json();
    },
    onSuccess: () => {
      toast.success("Đã gửi phản hồi lịch phỏng vấn tới Nhà tuyển dụng");
      void queryClient.invalidateQueries({
        queryKey: candidateKeys.appliedJobs(),
      });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Không thể gửi phản hồi");
    },
  });
}
