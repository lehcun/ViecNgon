"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UpdateRecruiterAccountPayload } from "@viecngon/types";
import toast from "react-hot-toast";
import { recruiterKeys } from "@/queries/queryKeys";
import { useAuthStore } from "@/store/authStore";

interface UpdateRecruiterAccountResponse {
  message: string;
  account: {
    email: string;
    hoTen: string;
    chucVu: string | null;
    soDienThoai: string | null;
  };
}

export function useUpdateRecruiterAccount() {
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);

  return useMutation<
    UpdateRecruiterAccountResponse,
    Error,
    UpdateRecruiterAccountPayload
  >({
    mutationFn: async (payload) => {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/recruiter/account`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        },
      );
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        const raw = err?.message;
        throw new Error(
          Array.isArray(raw)
            ? raw[0]
            : typeof raw === "string"
              ? raw
              : "Không thể cập nhật thông tin tài khoản HR.",
        );
      }
      return response.json();
    },
    onSuccess: (data) => {
      toast.success(data.message);
      if (currentUser) {
        setUser({ ...currentUser, name: data.account.hoTen });
      }
      void queryClient.invalidateQueries({ queryKey: recruiterKeys.profile() });
      void queryClient.invalidateQueries({
        queryKey: recruiterKeys.companyProfile(),
      });
      void queryClient.invalidateQueries({
        queryKey: recruiterKeys.teamOverview(),
      });
    },
    onError: (err) => toast.error(err.message),
  });
}
