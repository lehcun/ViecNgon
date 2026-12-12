import { useMutation } from "@tanstack/react-query";
import type { User } from "@viecngon/types";
import { useAuthStore } from "@/store/authStore";

interface GoogleAuthResponse {
  message: string;
  user: User;
}

export const useGoogleRegister = () => {
  const setUser = useAuthStore((state) => state.setUser);

  return useMutation({
    mutationFn: async ({ accessToken }: { accessToken: string }) => {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/google/register`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accessToken }),
          credentials: "include",
        },
      );

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || "Đăng ký bằng Google thất bại");
      }

      return res.json() as Promise<GoogleAuthResponse>;
    },
    onSuccess: (data) => setUser(data.user),
  });
};

export const useGoogleLogin = () => {
  const setUser = useAuthStore((state) => state.setUser);

  return useMutation({
    mutationFn: async ({ accessToken }: { accessToken: string }) => {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/google/login`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accessToken }),
          credentials: "include",
        },
      );

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || "Đăng nhập bằng Google thất bại");
      }

      return res.json() as Promise<GoogleAuthResponse>;
    },
    onSuccess: (data) => setUser(data.user),
  });
};
