import type { NotificationItemResponse } from "@viecngon/types";
import { API_BASE_URL } from "@/lib/env";

export type AdminNotificationFilter = "ALL" | "UNREAD" | "READ";

export type AdminNotificationCategory =
  | "employer"
  | "job"
  | "review"
  | "package"
  | "system";

export function classifyAdminNotification(
  notif: Pick<NotificationItemResponse, "title" | "content">,
): { category: AdminNotificationCategory; href: string } {
  const text = `${notif.title} ${notif.content}`.toLowerCase();

  if (
    text.includes("đánh giá") ||
    text.includes("review") ||
    text.includes("báo cáo vi phạm")
  ) {
    const tab = text.includes("báo cáo") ? "REPORTED" : "CHO_DUYET";
    return { category: "review", href: `/admin/reviews?tab=${tab}` };
  }

  if (
    text.includes("nhà tuyển dụng") ||
    text.includes("chờ kích hoạt") ||
    text.includes("doanh nghiệp mới") ||
    text.includes("tài khoản")
  ) {
    return {
      category: "employer",
      href: "/admin/users?role=NHATUYENDUNG&status=CHUAKICHHOAT",
    };
  }

  if (
    text.includes("tin tuyển dụng") ||
    text.includes("kiểm duyệt tin") ||
    text.includes("việc làm") ||
    text.includes("chờ duyệt")
  ) {
    return { category: "job", href: "/admin/jobs?status=CHO_DUYET" };
  }

  if (
    text.includes("gói dịch vụ") ||
    text.includes("thanh toán") ||
    text.includes("giao dịch") ||
    text.includes("quảng cáo")
  ) {
    return { category: "package", href: "/admin/packages" };
  }

  return { category: "system", href: "/admin/notifications" };
}

export async function requestNotificationApi<T>(
  endpoint: string,
  options: RequestInit = {},
  fallbackError = "Đã có lỗi xảy ra khi thao tác thông báo.",
): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
    credentials: "include",
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const rawMsg = body?.message;
    const message = Array.isArray(rawMsg)
      ? rawMsg[0]
      : typeof rawMsg === "string"
        ? rawMsg
        : fallbackError;
    throw new Error(message);
  }

  return res.json();
}
