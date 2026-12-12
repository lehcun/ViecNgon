import { useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  ApplicationDetailResponse,
  ApplicationItem,
  UpdateApplicationStatusPayload,
  UpdateApplicationStatusResponse,
} from "@viecngon/types";
import { toast } from "react-hot-toast";
import { applicationKeys, recruiterKeys } from "@/queries/queryKeys";

export const useUpdateApplicationStatus = () => {
  const queryClient = useQueryClient();

  return useMutation<
    UpdateApplicationStatusResponse,
    Error,
    UpdateApplicationStatusPayload,
    {
      prevDetail?: ApplicationDetailResponse;
      prevLists: Array<[readonly unknown[], ApplicationItem[] | undefined]>;
      maDon: string;
    }
  >({
    mutationFn: async ({
      maDon,
      status,
      sendEmail,
      emailSubject,
      emailContent,
    }) => {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/applications/employer/${maDon}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status,
            ...(typeof sendEmail === "boolean" ? { sendEmail } : {}),
            ...(emailSubject ? { emailSubject } : {}),
            ...(emailContent ? { emailContent } : {}),
          }),
          credentials: "include",
        },
      );

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        const msg = Array.isArray(errData?.message)
          ? errData.message[0]
          : errData?.message;
        throw new Error(msg || "Cập nhật trạng thái thất bại");
      }

      return res.json();
    },
    onMutate: async ({ maDon, status }) => {
      const employerListsKey = [...applicationKeys.all, "employer"] as const;
      await Promise.all([
        queryClient.cancelQueries({ queryKey: ["application-detail", maDon] }),
        queryClient.cancelQueries({ queryKey: employerListsKey }),
      ]);

      const prevDetail = queryClient.getQueryData<ApplicationDetailResponse>([
        "application-detail",
        maDon,
      ]);
      const prevLists = queryClient.getQueriesData<ApplicationItem[]>({
        queryKey: employerListsKey,
      });

      if (prevDetail) {
        queryClient.setQueryData<ApplicationDetailResponse>(
          ["application-detail", maDon],
          { ...prevDetail, status },
        );
      }

      queryClient.setQueriesData<ApplicationItem[]>(
        { queryKey: employerListsKey },
        (old) =>
          old?.map((item) =>
            item.applicationId === maDon ? { ...item, status } : item,
          ),
      );

      return { prevDetail, prevLists, maDon };
    },
    onSuccess: (data, variables) => {
      if (data?.emailWarning) {
        toast.error(data.emailWarning);
      } else if (data?.emailSent) {
        toast.success(
          "Đã cập nhật trạng thái và gửi email thông báo cho ứng viên!",
        );
      } else {
        toast.success("Đã cập nhật trạng thái ứng viên!");
      }

      void queryClient.invalidateQueries({
        queryKey: ["application-detail", variables.maDon],
      });
      void queryClient.invalidateQueries({ queryKey: applicationKeys.all });
      void queryClient.invalidateQueries({ queryKey: recruiterKeys.profile() });
      void queryClient.invalidateQueries({ queryKey: recruiterKeys.all });
    },
    onError: (error, _variables, context) => {
      if (context?.prevDetail) {
        queryClient.setQueryData(
          ["application-detail", context.maDon],
          context.prevDetail,
        );
      }
      if (context?.prevLists) {
        for (const [key, snapshot] of context.prevLists) {
          queryClient.setQueryData(key, snapshot);
        }
      }
      toast.error(error.message);
    },
  });
};
