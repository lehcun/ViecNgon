import { useQuery } from "@tanstack/react-query";
import type {
  CampaignResponse,
  CampaignStatus,
  EmployerQuotaSummary,
} from "@viecngon/types";
import { API_BASE_URL } from "@/lib/env";
import { packageKeys } from "@/queries/queryKeys";

export function normalizeCampaignStatus(
  rawStatus?: string | null,
  ngayKetThuc?: string | Date | null,
): CampaignStatus {
  const key = (rawStatus ?? "").toUpperCase().trim();

  if (key === "CHO_THANH_TOAN" || key === "CHỜ THANH TOÁN") {
    return "CHO_THANH_TOAN";
  }

  if (
    key === "DA_KET_THUC" ||
    key === "ĐÃ KẾT THÚC" ||
    key === "HET_HAN" ||
    key === "HẾT HẠN"
  ) {
    return "DA_KET_THUC";
  }

  if (key === "DANG_CHAY" || key === "ĐANG CHẠY" || key === "ACTIVE") {
    if (ngayKetThuc) {
      const endOfDay = new Date(ngayKetThuc);
      endOfDay.setHours(23, 59, 59, 999);
      if (
        !Number.isNaN(endOfDay.getTime()) &&
        endOfDay.getTime() < Date.now()
      ) {
        return "DA_KET_THUC";
      }
    }
    return "DANG_CHAY";
  }

  return "DA_KET_THUC";
}

export function calculateRemainingJobCredits(
  campaigns: CampaignResponse[],
): number {
  return campaigns.reduce((sum, campaign) => {
    const status = normalizeCampaignStatus(
      campaign.trangThai,
      campaign.ngayKetThuc,
    );
    if (status !== "DANG_CHAY") return sum;
    return sum + Math.max(0, Number(campaign.soLuotConLai) || 0);
  }, 0);
}

export function getHighestActiveCampaign(
  campaigns: CampaignResponse[],
): CampaignResponse | null {
  const active = campaigns.filter(
    (c) => normalizeCampaignStatus(c.trangThai, c.ngayKetThuc) === "DANG_CHAY",
  );
  if (active.length === 0) return null;
  return active.reduce((best, current) => {
    const bestPriority = Number(best.priorityLevel) || 0;
    const currentPriority = Number(current.priorityLevel) || 0;
    return currentPriority > bestPriority ? current : best;
  }, active[0]);
}

interface UseCampaignsOptions {
  enabled?: boolean;
}

export const useCampaigns = (options?: UseCampaignsOptions) => {
  const enabled = options?.enabled ?? true;
  const query = useQuery<CampaignResponse[]>({
    queryKey: packageKeys.myCampaigns(),
    enabled,
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/campaigns/my-campaigns`, {
        method: "GET",
        credentials: "include",
      });

      if (!res.ok) throw new Error("Lỗi khi tải danh sách chiến dịch");
      return res.json();
    },
    staleTime: 0, // Luôn fetch mới nhất để HR thấy được số lượt đăng tin bị trừ
  });

  const campaigns = query.data || [];
  const activeCampaigns = campaigns.filter(
    (c) => normalizeCampaignStatus(c.trangThai, c.ngayKetThuc) === "DANG_CHAY",
  );
  const remainingCredits = calculateRemainingJobCredits(campaigns);
  const highestActiveCampaign = getHighestActiveCampaign(campaigns);

  return {
    campaigns,
    activeCampaigns,
    remainingCredits,
    highestActiveCampaign,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
};

export const useEmployerQuota = (options?: UseCampaignsOptions) => {
  const enabled = options?.enabled ?? true;
  return useQuery<EmployerQuotaSummary>({
    queryKey: packageKeys.quota(),
    enabled,
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/campaigns/quota`, {
        method: "GET",
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error("Lỗi khi tải thông tin lượt đăng tin");
      }
      return res.json();
    },
    staleTime: 0,
  });
};
