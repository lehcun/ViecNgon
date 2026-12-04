import { useQuery } from "@tanstack/react-query";
import type { ApplicationItem, EmployerScope } from "@viecngon/types";
import { applicationKeys } from "@/queries/queryKeys";

export const useEmployerApplication = (scope: EmployerScope = "mine") => {
  const {
    data: applications = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<ApplicationItem[]>({
    queryKey: applicationKeys.employerList(scope),
    queryFn: async () => {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/applications/employer?scope=${scope}`,
        {
          method: "GET",
          credentials: "include",
        },
      );

      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        throw new Error(errData?.message || "Lỗi khi tải danh sách ứng viên");
      }

      return response.json();
    },
    staleTime: 60 * 1000,
    retry: 1,
  });

  return {
    applications,
    isLoading,
    isError,
    error,
    refetch,
  };
};
