import { useMutation } from "@tanstack/react-query";
import type {
  RegisterEmployerPayload,
  RegisterEmployerResponse,
} from "@viecngon/types";
import { throwApiFormError } from "@/lib/validation";

export type UploadBusinessLicenseInput =
  | File
  | {
      file: File;
      verifiedEmailToken?: string;
    };

export function useUploadBusinessLicense() {
  return useMutation({
    mutationFn: async (
      input: UploadBusinessLicenseInput,
    ): Promise<{ url: string }> => {
      const file = input instanceof File ? input : input.file;
      const verifiedEmailToken =
        input instanceof File ? undefined : input.verifiedEmailToken;

      const formData = new FormData();
      formData.append("file", file);

      const headers: Record<string, string> = {};
      if (verifiedEmailToken) {
        headers["x-verified-email-token"] = verifiedEmailToken;
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/register/employer/upload-license`,
        {
          method: "POST",
          headers,
          body: formData,
          credentials: "include",
        },
      );

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(
          err.message || "Tải lên Giấy phép kinh doanh thất bại.",
        );
      }

      return response.json() as Promise<{ url: string }>;
    },
  });
}

export function useRegisterEmployer() {
  return useMutation({
    mutationFn: async (
      payload: RegisterEmployerPayload,
    ): Promise<RegisterEmployerResponse> => {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/register/employer`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
          credentials: "include",
        },
      );

      if (!response.ok) {
        await throwApiFormError(
          response,
          "Đăng ký tài khoản Nhà tuyển dụng thất bại.",
        );
      }

      return response.json() as Promise<RegisterEmployerResponse>;
    },
  });
}
