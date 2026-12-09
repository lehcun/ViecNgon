import type { CompanyKybStatus } from "@viecngon/types";

export const COMPANY_KYB_META: Record<
  CompanyKybStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  CHO_XAC_THUC: {
    label: "Chờ xác thực",
    dotClass: "bg-warning",
    badgeClass:
      "bg-warning-soft text-warning-text border border-warning-border",
  },
  DA_XAC_THUC: {
    label: "Đã xác thực",
    dotClass: "bg-success",
    badgeClass:
      "bg-success-soft text-success-text border border-success-border",
  },
  TU_CHOI: {
    label: "Từ chối KYB",
    dotClass: "bg-danger",
    badgeClass: "bg-danger-soft text-danger-text border border-danger-border",
  },
  BI_DINH_CHI: {
    label: "Bị đình chỉ",
    dotClass: "bg-danger",
    badgeClass: "bg-danger text-white border border-danger",
  },
};

export function formatCompanyDate(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function isValidCompanyMediaUrl(url?: string | null): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/")
  );
}
