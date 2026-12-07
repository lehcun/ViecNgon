import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ParseCvResponse } from "@viecngon/types";
import toast from "react-hot-toast";
import { candidateKeys } from "@/queries/queryKeys";

export type ParseCvMutationInput =
  | File
  | { file: File; aiConsentAccepted?: boolean };

export const useParseCv = () => {
  const queryClient = useQueryClient();

  return useMutation<ParseCvResponse, Error, ParseCvMutationInput>({
    mutationFn: async (input: ParseCvMutationInput) => {
      const file = input instanceof File ? input : input.file;
      const aiConsentAccepted =
        input instanceof File ? false : Boolean(input.aiConsentAccepted);

      const formData = new FormData();
      formData.append("file", file);
      if (aiConsentAccepted) {
        formData.append("aiConsentAccepted", "true");
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/candidate/cv/parse`,
        {
          method: "POST",
          credentials: "include",
          body: formData,
        },
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(
          errorData?.message || "Không thể phân tích file CV. Vui lòng thử lại.",
        );
      }

      return response.json();
    },
    onSuccess: () => {
      toast.success("AI đã bóc tách dữ liệu CV thành công!");
      void queryClient.invalidateQueries({ queryKey: candidateKeys.profile() });
    },
    onError: (error) => {
      toast.error(error.message || "Có lỗi xảy ra khi bóc tách CV.");
    },
  });
};
