import { useMutation } from "@tanstack/react-query";
import type {
  RequestEmployerOtpPayload,
  RequestEmployerOtpResponse,
  ResendRegistrationOtpPayload,
  ResendRegistrationOtpResponse,
  User,
  VerifyCandidateOtpPayload,
  VerifyCandidateOtpResponse,
  VerifyEmployerOtpPayload,
  VerifyEmployerOtpResponse,
} from "@viecngon/types";
import { throwApiFormError } from "@/lib/validation";
import { useAuthStore } from "@/store/authStore";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export function useVerifyCandidateOtp() {
  const { setUser } = useAuthStore();

  return useMutation({
    mutationFn: async (
      payload: VerifyCandidateOtpPayload,
    ): Promise<VerifyCandidateOtpResponse> => {
      const response = await fetch(
        `${API_URL}/auth/register/candidate/verify-otp`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          credentials: "include",
        },
      );

      if (!response.ok) {
        await throwApiFormError(response, "Xác thực mã OTP thất bại.");
      }

      return response.json() as Promise<VerifyCandidateOtpResponse>;
    },
    onSuccess: (res) => {
      if (res?.user) {
        setUser(res.user as User);
      }
    },
  });
}

export function useResendRegistrationOtp() {
  return useMutation({
    mutationFn: async (
      payload: ResendRegistrationOtpPayload,
    ): Promise<ResendRegistrationOtpResponse> => {
      const response = await fetch(`${API_URL}/auth/register/resend-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "include",
      });

      if (!response.ok) {
        await throwApiFormError(response, "Không thể gửi lại mã OTP.");
      }

      return response.json() as Promise<ResendRegistrationOtpResponse>;
    },
  });
}

export function useRequestEmployerOtp() {
  return useMutation({
    mutationFn: async (
      payload: RequestEmployerOtpPayload,
    ): Promise<RequestEmployerOtpResponse> => {
      const response = await fetch(
        `${API_URL}/auth/register/employer/request-otp`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          credentials: "include",
        },
      );

      if (!response.ok) {
        await throwApiFormError(
          response,
          "Không thể gửi mã OTP xác thực email.",
        );
      }

      return response.json() as Promise<RequestEmployerOtpResponse>;
    },
  });
}

export function useVerifyEmployerOtp() {
  return useMutation({
    mutationFn: async (
      payload: VerifyEmployerOtpPayload,
    ): Promise<VerifyEmployerOtpResponse> => {
      const response = await fetch(
        `${API_URL}/auth/register/employer/verify-otp`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          credentials: "include",
        },
      );

      if (!response.ok) {
        await throwApiFormError(response, "Xác thực mã OTP thất bại.");
      }

      return response.json() as Promise<VerifyEmployerOtpResponse>;
    },
  });
}
