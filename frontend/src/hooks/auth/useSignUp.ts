import { useMutation } from "@tanstack/react-query";
import type {
  RegisterCandidateResponse,
  SignupPayload,
  User,
} from "@viecngon/types";
import { useAuthStore } from "@/store/authStore";
import { throwApiFormError } from "@/lib/validation";

export interface CandidateSignupInput extends SignupPayload {
  websiteTrap?: string;
}

export const useSignup = () => {
  const { setUser } = useAuthStore();

  return useMutation({
    mutationFn: async (
      data: CandidateSignupInput,
    ): Promise<RegisterCandidateResponse> => {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/register/candidate`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: data.email,
            name: data.name,
            hoTen: data.hoTen || data.name,
            password: data.password,
            soDienThoai: data.soDienThoai,
            websiteTrap: data.websiteTrap || "",
            acceptedPrivacyPolicy: Boolean(data.acceptedPrivacyPolicy),
          }),
          credentials: "include",
        },
      );

      if (!response.ok) {
        await throwApiFormError(response, "Đăng ký thất bại");
      }

      return response.json();
    },
    onSuccess: (res) => {
      if (!res?.requiresEmailVerification && res?.user) {
        setUser(res.user as User);
      }
    },
  });
};
