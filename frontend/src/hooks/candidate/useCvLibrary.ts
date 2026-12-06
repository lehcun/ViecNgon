"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { API_BASE_URL } from "@/lib/env";
import { candidateKeys } from "@/queries/queryKeys";
import { postCvFormData, type UploadCvResponse } from "./useUploadGeneratedCv";

export function useUploadLibraryCv() {
  const queryClient = useQueryClient();

  return useMutation<UploadCvResponse, Error, FormData>({
    mutationFn: (formData: FormData) =>
      postCvFormData("/candidate/cv/upload-file", formData),
    onSuccess: () => {
      toast.success("Tải lên CV PDF thành công!");
      void queryClient.invalidateQueries({ queryKey: candidateKeys.profile() });
    },
    onError: (err) => {
      toast.error(err.message || "Không thể tải lên file CV");
    },
  });
}

export function useSetDefaultCvFile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (fileId: string) => {
      const res = await fetch(
        `${API_BASE_URL}/candidate/cv-files/${encodeURIComponent(fileId)}/default`,
        {
          method: "PATCH",
          credentials: "include",
        },
      );
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Không thể đặt làm CV mặc định");
      }
      return res.json();
    },
    onSuccess: () => {
      toast.success("Đã đặt làm CV mặc định");
      void queryClient.invalidateQueries({ queryKey: candidateKeys.profile() });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Không thể đặt làm CV mặc định");
    },
  });
}

export function useDeleteCvFileFromLibrary() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (fileId: string) => {
      const res = await fetch(
        `${API_BASE_URL}/candidate/cv-files/${encodeURIComponent(fileId)}`,
        {
          method: "DELETE",
          credentials: "include",
        },
      );
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Không thể xóa file CV");
      }
      return res.json();
    },
    onSuccess: () => {
      toast.success("Đã xóa CV khỏi thư viện");
      void queryClient.invalidateQueries({ queryKey: candidateKeys.profile() });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Không thể xóa file CV");
    },
  });
}
