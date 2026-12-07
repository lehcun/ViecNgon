"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import type {
  DeleteCandidateAccountPayload,
  DeleteCandidateAccountResponse,
} from "@viecngon/types";
import toast from "react-hot-toast";
import { useAuthStore } from "@/store/authStore";

export function useDeleteCandidateAccount() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const clearAuth = useAuthStore((state) => state.clearAuth);

  return useMutation<
    DeleteCandidateAccountResponse,
    Error,
    DeleteCandidateAccountPayload
  >({
    mutationFn: async (payload) => {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/candidate/account`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        },
      );

      if (!response.ok) {
        const err = await response.json().catch(() => null);
        const raw = err?.message;
        const msg = Array.isArray(raw)
          ? raw[0]
          : typeof raw === "string"
            ? raw
            : "Không thể xóa tài khoản. Vui lòng thử lại.";
        throw new Error(msg);
      }

      return response.json();
    },
    onSuccess: (data) => {
      toast.success(data.message);
      clearAuth();
      queryClient.clear();
      router.push("/");
      router.refresh();
    },
    onError: (err) => {
      toast.error(err.message || "Không thể xóa tài khoản.");
    },
  });
}
