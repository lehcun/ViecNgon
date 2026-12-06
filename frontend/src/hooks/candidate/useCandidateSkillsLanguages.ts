"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  CreateLanguagePayload,
  ReplaceCandidateSkillsPayload,
  UpdateLanguagePayload,
} from "@viecngon/types";
import toast from "react-hot-toast";
import { API_BASE_URL } from "@/lib/env";
import { candidateKeys } from "@/queries/queryKeys";

async function parseJsonOrThrow(res: Response, fallbackMsg: string) {
  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.message || fallbackMsg);
  }
  return res.json();
}

export function useReplaceCandidateSkills() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ReplaceCandidateSkillsPayload) => {
      const res = await fetch(`${API_BASE_URL}/candidate/skills`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      return parseJsonOrThrow(res, "Không thể cập nhật danh sách kỹ năng");
    },
    onSuccess: () => {
      toast.success("Cập nhật kỹ năng thành công!");
      void queryClient.invalidateQueries({ queryKey: candidateKeys.profile() });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Không thể cập nhật kỹ năng");
    },
  });
}

export function useCreateCandidateLanguage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateLanguagePayload) => {
      const res = await fetch(`${API_BASE_URL}/candidate/languages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      return parseJsonOrThrow(res, "Không thể thêm ngoại ngữ");
    },
    onSuccess: () => {
      toast.success("Đã thêm ngoại ngữ vào hồ sơ");
      void queryClient.invalidateQueries({ queryKey: candidateKeys.profile() });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Không thể thêm ngoại ngữ");
    },
  });
}

export function useUpdateCandidateLanguage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateLanguagePayload;
    }) => {
      const res = await fetch(
        `${API_BASE_URL}/candidate/languages/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        },
      );
      return parseJsonOrThrow(res, "Không thể cập nhật ngoại ngữ");
    },
    onSuccess: () => {
      toast.success("Đã cập nhật ngoại ngữ");
      void queryClient.invalidateQueries({ queryKey: candidateKeys.profile() });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Không thể cập nhật ngoại ngữ");
    },
  });
}

export function useDeleteCandidateLanguage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(
        `${API_BASE_URL}/candidate/languages/${encodeURIComponent(id)}`,
        {
          method: "DELETE",
          credentials: "include",
        },
      );
      return parseJsonOrThrow(res, "Không thể xóa ngoại ngữ");
    },
    onSuccess: () => {
      toast.success("Đã xóa ngoại ngữ");
      void queryClient.invalidateQueries({ queryKey: candidateKeys.profile() });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Không thể xóa ngoại ngữ");
    },
  });
}
