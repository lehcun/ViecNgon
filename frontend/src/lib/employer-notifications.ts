import type {
  EmployerNotificationCategory,
  NotificationItemResponse,
} from "@viecngon/types";

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export type VnDateGroupKey = "TODAY" | "YESTERDAY" | "EARLIER";

export const DATE_GROUP_LABELS: Record<VnDateGroupKey, string> = {
  TODAY: "HÔM NAY",
  YESTERDAY: "HÔM QUA",
  EARLIER: "TRƯỚC ĐÓ",
};

export function classifyEmployerNotification(
  item: Pick<NotificationItemResponse, "title" | "content" | "actionUrl">,
): EmployerNotificationCategory {
  const text = `${item.title ?? ""} ${item.content ?? ""}`.toLowerCase();
  const url = (item.actionUrl ?? "").toLowerCase();

  if (
    text.includes("phỏng vấn") ||
    text.includes("google meet") ||
    text.includes("lịch pv") ||
    url.includes("quick=interviews")
  ) {
    return "INTERVIEW";
  }

  if (
    text.includes("kyb") ||
    text.includes("xác thực doanh nghiệp") ||
    text.includes("giấy phép kinh doanh") ||
    text.includes("mã số thuế")
  ) {
    return "SYSTEM";
  }

  if (
    text.includes("bàn giao") ||
    text.includes("phân quyền") ||
    text.includes("quản trị viên") ||
    text.includes("owner") ||
    url.includes("employer-permissions")
  ) {
    return "PERMISSION";
  }

  if (
    text.includes("chiến dịch") ||
    text.includes("gói") ||
    text.includes("vip") ||
    text.includes("kim cương") ||
    text.includes("thanh toán") ||
    url.includes("/campaigns") ||
    url.includes("/pricing")
  ) {
    return "CAMPAIGN";
  }

  if (
    text.includes("tin tuyển dụng") ||
    text.includes("phê duyệt") ||
    text.includes("duyệt tin") ||
    text.includes("cần chỉnh sửa") ||
    text.includes("từ chối tin") ||
    text.includes("tin \"") ||
    url.includes("/employer-jobs")
  ) {
    return "JOB";
  }

  if (
    text.includes("ứng viên") ||
    text.includes("ứng tuyển") ||
    text.includes("hồ sơ") ||
    text.includes("ai match") ||
    url.includes("/applications")
  ) {
    return "CANDIDATE";
  }

  return "SYSTEM";
}

function isSafeInternalPath(path?: string | null): path is string {
  if (!path) return false;
  const trimmed = path.trim();
  return (
    trimmed.startsWith("/") &&
    !trimmed.startsWith("//") &&
    !trimmed.includes("://")
  );
}

export function resolveEmployerNotificationTarget(
  item: NotificationItemResponse,
  category: EmployerNotificationCategory,
): { href: string | null; ctaLabel: string | null } {
  const text = `${item.title ?? ""} ${item.content ?? ""}`.toLowerCase();
  const rawUrl = item.actionUrl?.trim();

  if (category === "SYSTEM") {
    if (isSafeInternalPath(rawUrl)) {
      return { href: rawUrl, ctaLabel: "Xem chi tiết →" };
    }
    return { href: null, ctaLabel: null };
  }

  const fallbackByCategory: Record<
    Exclude<EmployerNotificationCategory, "SYSTEM">,
    string
  > = {
    CANDIDATE: "/applications",
    INTERVIEW: "/applications?quick=interviews",
    JOB: "/employer-jobs",
    CAMPAIGN: "/campaigns",
    PERMISSION: "/employer-permissions",
  };

  const href = isSafeInternalPath(rawUrl)
    ? rawUrl
    : fallbackByCategory[category];

  if (category === "CANDIDATE") {
    return { href, ctaLabel: "Xem hồ sơ →" };
  }
  if (category === "INTERVIEW") {
    return { href, ctaLabel: "Chi tiết lịch →" };
  }
  if (category === "CAMPAIGN") {
    return { href, ctaLabel: "Gia hạn chiến dịch →" };
  }
  if (category === "JOB") {
    if (text.includes("chỉnh sửa") || text.includes("từ chối")) {
      return { href, ctaLabel: "Chỉnh sửa tin →" };
    }
    return { href, ctaLabel: "Xem tin đăng →" };
  }
  return { href, ctaLabel: "Xem phân quyền →" };
}

export function extractAiScoreBadge(
  item: Pick<NotificationItemResponse, "title" | "content">,
): number | null {
  const text = `${item.title ?? ""} ${item.content ?? ""}`;
  if (!/ai|phù hợp/i.test(text)) return null;
  const match = text.match(/(\d{1,3})\s*%/);
  if (!match) return null;
  const score = Number(match[1]);
  if (Number.isNaN(score) || score < 0 || score > 100) return null;
  return score;
}

export function extractMeetUrl(
  item: Pick<NotificationItemResponse, "content" | "actionUrl">,
): string | null {
  const text = `${item.content ?? ""} ${item.actionUrl ?? ""}`;
  const match = text.match(/https:\/\/meet\.google\.com\/[a-zA-Z0-9-]+/i);
  return match ? match[0] : null;
}

export function getVnDateGroup(createdAt: string | Date): VnDateGroupKey {
  const createdMs = new Date(createdAt).getTime();
  if (Number.isNaN(createdMs)) return "EARLIER";

  const nowVn = new Date(Date.now() + VN_OFFSET_MS);
  const startOfTodayUtc =
    Date.UTC(nowVn.getUTCFullYear(), nowVn.getUTCMonth(), nowVn.getUTCDate()) -
    VN_OFFSET_MS;
  const startOfYesterdayUtc = startOfTodayUtc - DAY_MS;

  if (createdMs >= startOfTodayUtc) return "TODAY";
  if (createdMs >= startOfYesterdayUtc) return "YESTERDAY";
  return "EARLIER";
}
