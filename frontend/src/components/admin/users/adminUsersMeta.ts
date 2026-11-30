import type { AdminUserRole, AdminUserStatus } from "@viecngon/types";

export const ROLE_META: Record<
  AdminUserRole,
  { label: string; badgeClass: string }
> = {
  ADMIN: {
    label: "Quản trị viên",
    badgeClass: "bg-ai-light text-ai border border-ai-border",
  },
  NHATUYENDUNG: {
    label: "Nhà tuyển dụng",
    badgeClass: "bg-info-soft text-info-text border border-info-border",
  },
  UNGVIEN: {
    label: "Ứng viên",
    badgeClass:
      "bg-surface-muted text-text-secondary border border-border-default",
  },
};

export const STATUS_META: Record<
  AdminUserStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  HOATDONG: {
    label: "Hoạt động",
    dotClass: "bg-success",
    badgeClass:
      "bg-success-soft text-success-text border border-success-border",
  },
  KHOA: {
    label: "Đã khóa",
    dotClass: "bg-danger",
    badgeClass: "bg-danger-soft text-danger-text border border-danger-border",
  },
  CHUAKICHHOAT: {
    label: "Chưa kích hoạt",
    dotClass: "bg-warning",
    badgeClass:
      "bg-warning-soft text-warning-text border border-warning-border",
  },
};

export function formatDateVi(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function getInitials(name: string, email: string): string {
  const source = (name || email || "U").trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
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
