"use client";

import {
  Briefcase,
  Check,
  CreditCard,
  ExternalLink,
  Info,
  MessageSquareQuote,
  Trash2,
  UserPlus,
} from "lucide-react";
import type { NotificationItemResponse } from "@viecngon/types";
import { formatRelativeTimeVN } from "@/lib/formatters";
import {
  classifyAdminNotification,
  type AdminNotificationCategory,
} from "@/hooks/admin/useAdminNotifications";

export function CategoryBadge({
  category,
}: {
  category: AdminNotificationCategory;
}) {
  const baseClass =
    "inline-flex items-center justify-center gap-1.5 w-36 h-7 px-2.5 rounded-lg text-xs font-semibold shrink-0 whitespace-nowrap";

  if (category === "employer") {
    return (
      <span className={`${baseClass} bg-warning-light text-warning-text`}>
        <UserPlus size={14} className="shrink-0" />
        Nhà tuyển dụng
      </span>
    );
  }
  if (category === "job") {
    return (
      <span className={`${baseClass} bg-primary-light text-primary`}>
        <Briefcase size={14} className="shrink-0" />
        Tin tuyển dụng
      </span>
    );
  }
  if (category === "review") {
    return (
      <span className={`${baseClass} bg-ai-light text-ai`}>
        <MessageSquareQuote size={14} className="shrink-0" />
        Đánh giá
      </span>
    );
  }
  if (category === "package") {
    return (
      <span className={`${baseClass} bg-success-light text-success-text`}>
        <CreditCard size={14} className="shrink-0" />
        Gói dịch vụ
      </span>
    );
  }
  return (
    <span className={`${baseClass} bg-info-light text-info-text`}>
      <Info size={14} className="shrink-0" />
      Hệ thống
    </span>
  );
}

interface AdminNotificationRowProps {
  notif: NotificationItemResponse;
  isDeletingOne: boolean;
  onOpenTarget: (notif: NotificationItemResponse) => void;
  onMarkAsRead: (id: string) => void;
  onRequestDelete: (notif: NotificationItemResponse) => void;
}

export default function AdminNotificationRow({
  notif,
  isDeletingOne,
  onOpenTarget,
  onMarkAsRead,
  onRequestDelete,
}: AdminNotificationRowProps) {
  const isUnread = notif.status === "CHUA_DOC";
  const { category, href } = classifyAdminNotification(notif);

  return (
    <div
      className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
        isUnread
          ? "bg-primary-light/35 hover:bg-primary-light/60"
          : "bg-surface-card hover:bg-surface-page"
      }`}
    >
      <div className="flex items-start gap-4 min-w-0 flex-1">
        <CategoryBadge category={category} />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isUnread ? "bg-primary" : "bg-transparent"
              }`}
              aria-hidden="true"
            />
            <p
              className={`text-sm truncate ${
                isUnread
                  ? "font-bold text-text-primary"
                  : "font-semibold text-text-secondary"
              }`}
            >
              {notif.title}
            </p>
          </div>
          <p className="text-xs text-text-secondary mt-1 pl-4 leading-relaxed">
            {notif.content}
          </p>
          <p className="text-[11px] text-text-muted mt-1.5 pl-4">
            {formatRelativeTimeVN(notif.createdAt) || "—"}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-end gap-1.5 sm:w-48 shrink-0 self-end sm:self-center">
        {href !== "/admin/notifications" && (
          <button
            type="button"
            onClick={() => onOpenTarget(notif)}
            className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-primary/30 bg-primary-light hover:bg-primary-subtle text-primary text-xs font-semibold transition-colors whitespace-nowrap"
          >
            Xử lý ngay
            <ExternalLink size={12} />
          </button>
        )}

        {isUnread && (
          <button
            type="button"
            onClick={() => onMarkAsRead(notif.id)}
            title="Đánh dấu đã đọc"
            aria-label={`Đánh dấu đã đọc ${notif.title}`}
            className="p-2 rounded-lg border border-border-default bg-surface-card hover:bg-surface-muted text-text-secondary hover:text-primary transition-colors shrink-0"
          >
            <Check size={14} />
          </button>
        )}

        <button
          type="button"
          disabled={isDeletingOne}
          onClick={() => onRequestDelete(notif)}
          title="Xóa thông báo"
          aria-label={`Xóa thông báo ${notif.title}`}
          className="p-2 rounded-lg border border-danger-border bg-surface-card hover:bg-danger-soft text-danger-text disabled:opacity-40 transition-colors shrink-0"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}
