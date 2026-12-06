import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CandidateProfileResponse } from "@viecngon/types";
import { candidateKeys } from "@/queries/queryKeys";

export interface UploadCvResponse {
  message: string;
  fileId: string;
  fileName: string;
  fileUrl: string;
  uploadedAt: string;
  defaultCvType: "ONLINE" | "PDF";
}

export async function postCvFormData(
  endpoint: string,
  formData: FormData,
): Promise<UploadCvResponse> {
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}${endpoint}`,
    {
      method: "POST",
      credentials: "include",
      body: formData,
    },
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.message || "Đã xảy ra lỗi khi lưu CV");
  }

  return response.json();
}

function syncProfileCacheWithNewCv(
  queryClient: ReturnType<typeof useQueryClient>,
  result: UploadCvResponse,
) {
  const uploadedAt = result.uploadedAt
    ? new Date(result.uploadedAt)
    : new Date();
  const nextCvFile = {
    id: result.fileId,
    fileName: result.fileName,
    fileUrl: result.fileUrl,
    uploadedAt,
  };

  queryClient.setQueryData<CandidateProfileResponse>(
    candidateKeys.profile(),
    (prev) => {
      if (!prev) return prev;
      const existingOthers = (prev.uploadedCvs || []).filter(
        (item) => item.id !== result.fileId,
      );
      return {
        ...prev,
        cvUrl: result.fileUrl,
        defaultCvType: result.defaultCvType,
        defaultCvFileId: result.fileId,
        defaultCvFile: nextCvFile,
        uploadedCvs: [nextCvFile, ...existingOthers],
      };
    },
  );
}

export const useUploadGeneratedCv = () => {
  const queryClient = useQueryClient();

  return useMutation<UploadCvResponse, Error, FormData>({
    mutationFn: (formData: FormData) =>
      postCvFormData("/candidate/cv/upload-generated", formData),
    onSuccess: async (result) => {
      syncProfileCacheWithNewCv(queryClient, result);
      await queryClient.invalidateQueries({
        queryKey: candidateKeys.profile(),
      });
    },
  });
};

export const useUploadDirectCv = () => {
  const queryClient = useQueryClient();

  return useMutation<UploadCvResponse, Error, FormData>({
    mutationFn: (formData: FormData) =>
      postCvFormData("/candidate/cv/upload-file", formData),
    onSuccess: async (result) => {
      syncProfileCacheWithNewCv(queryClient, result);
      await queryClient.invalidateQueries({
        queryKey: candidateKeys.profile(),
      });
    },
  });
};
