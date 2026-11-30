import type { AdminJobStatus } from "@viecngon/types";

export const JOB_STATUS_META: Record<
  AdminJobStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  CHO_DUYET: {
    label: "Chờ duyệt",
    dotClass: "bg-warning",
    badgeClass:
      "bg-warning-soft text-warning-text border border-warning-border",
  },
  DA_DUYET: {
    label: "Đang tuyển",
    dotClass: "bg-success",
    badgeClass:
      "bg-success-soft text-success-text border border-success-border",
  },
  TU_CHOI: {
    label: "Từ chối",
    dotClass: "bg-danger",
    badgeClass: "bg-danger-soft text-danger-text border border-danger-border",
  },
  DA_AN: {
    label: "Đã ẩn",
    dotClass: "bg-text-muted",
    badgeClass:
      "bg-surface-muted text-text-secondary border border-border-default",
  },
  HET_HAN: {
    label: "Hết hạn",
    dotClass: "bg-text-placeholder",
    badgeClass:
      "bg-surface-muted text-text-muted border border-border-default",
  },
};

export function formatSalaryRange(
  min: number | null,
  max: number | null,
): string {
  const fmt = (val: number) => {
    if (val >= 1_000_000) {
      const tr = val / 1_000_000;
      return `${Number.isInteger(tr) ? tr : tr.toFixed(1)} tr`;
    }
    return `${val.toLocaleString("vi-VN")} đ`;
  };
  if (min && max) return `${fmt(min)} - ${fmt(max)}`;
  if (min) return `Từ ${fmt(min)}`;
  if (max) return `Đến ${fmt(max)}`;
  return "Thỏa thuận";
}

export function formatDateVi(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function isValidImageSrc(url: string | null | undefined): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/")
  );
}
