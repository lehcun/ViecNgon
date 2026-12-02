import { useMutation } from "@tanstack/react-query";
import type {
  ResendVerificationResponse,
  VerifyEmailResponse,
} from "@viecngon/types";
import { throwApiFormError } from "@/lib/validation";

export const useVerifyEmail = () => {
  return useMutation<VerifyEmailResponse, Error, { token: string }>({
    mutationFn: async ({ token }) => {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/verify-email`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ token }),
        },
      );

      if (!response.ok) {
        await throwApiFormError(
          response,
          "Liên kết xác nhận không hợp lệ hoặc đã hết hạn.",
        );
      }

      return response.json();
    },
  });
};

export const useResendVerification = () => {
  return useMutation<ResendVerificationResponse, Error, { email: string }>({
    mutationFn: async ({ email }) => {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/resend-verification`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ email }),
        },
      );

      if (!response.ok) {
        await throwApiFormError(
          response,
          "Không thể gửi lại email xác nhận lúc này. Vui lòng thử lại sau.",
        );
      }

      return response.json();
    },
  });
};
