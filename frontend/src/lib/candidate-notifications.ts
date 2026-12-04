import type { NotificationItemResponse } from "@viecngon/types";

const APPLIED_JOB_KEYWORDS = [
  "phỏng vấn",
  "ứng tuyển",
  "trúng tuyển",
  "hồ sơ",
  "email mới từ nhà tuyển dụng",
  "nhận xét phỏng vấn",
];

function isSafeInternalPath(path?: string | null): path is string {
  if (!path) return false;
  const trimmed = path.trim();
  return (
    trimmed.startsWith("/") &&
    !trimmed.startsWith("//") &&
    !trimmed.includes("://")
  );
}

/**
 * Xác định đường dẫn điều hướng an toàn khi Ứng viên click thông báo:
 * - Ưu tiên `actionUrl` lưu từ DB (cột `duongDan`), tự chuẩn hóa `/companies/<slug>` -> `/company/<slug>`.
 * - Fallback phân loại theo từ khóa cho các thông báo cũ chưa có `duongDan`.
 */
export function resolveCandidateNotificationHref(
  notif: Pick<NotificationItemResponse, "actionUrl" | "title" | "content">,
): string | null {
  if (isSafeInternalPath(notif.actionUrl)) {
    const trimmed = notif.actionUrl.trim();
    if (trimmed === "/companies") {
      return null;
    }
    return trimmed.replace(/^\/companies\//, "/company/");
  }

  const text = `${notif.title} ${notif.content}`.toLowerCase();

  if (APPLIED_JOB_KEYWORDS.some((kw) => text.includes(kw))) {
    const snippet = `${notif.title} ${notif.content}`.trim().slice(0, 220);
    return `/my-jobs/applied?notifText=${encodeURIComponent(snippet)}`;
  }

  return null;
}
