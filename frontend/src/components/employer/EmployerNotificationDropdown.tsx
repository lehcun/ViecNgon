"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  BellRing,
  CalendarClock,
  Check,
  Megaphone,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { NotificationItemResponse } from "@viecngon/types";
import { useEmployerNotifications } from "@/hooks/recruiter/useEmployerNotifications";
import {
  classifyEmployerNotification,
  resolveEmployerNotificationTarget,
} from "@/lib/employer-notifications";
import { formatRelativeTimeVN } from "@/lib/formatters";

export default function EmployerNotificationDropdown() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const {
    notifications,
    unreadCount,
    isLoading,
    markAsRead,
    markAllAsRead,
    isMarkingAllRead,
  } = useEmployerNotifications({
      filter: "ALL",
      page: 1,
      limit: 5,
    });

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    if (isOpen) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const handleNotificationClick = (notif: NotificationItemResponse) => {
    if (notif.status === "CHUA_DOC") {
      markAsRead(notif.id);
    }
    const category = classifyEmployerNotification(notif);
    const { href } = resolveEmployerNotificationTarget(notif, category);
    setIsOpen(false);
    if (href) {
      router.push(href);
    }
  };

  const renderCategoryIcon = (notif: NotificationItemResponse) => {
    const category = classifyEmployerNotification(notif);
    if (category === "INTERVIEW") return <CalendarClock size={16} />;
    if (category === "CAMPAIGN") return <Megaphone size={16} />;
    if (category === "PERMISSION") return <ShieldCheck size={16} />;
    if (category === "CANDIDATE") return <Users size={16} />;
    return <Bell size={16} />;
  };

  return (
    <div className="relative inline-block" ref={dropdownRef}>
      <button
        type="button"
        aria-label="Thông báo nhà tuyển dụng"
        onClick={() => setIsOpen((prev) => !prev)}
        className="relative p-2 text-text-muted hover:text-primary hover:bg-primary-light/60 rounded-full transition-colors focus:outline-none flex items-center justify-center h-10 w-10 cursor-pointer"
      >
        <Bell
          size={20}
          className={unreadCount > 0 ? "fill-primary/15 text-primary" : ""}
        />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-4.5 h-4.5 px-1 flex items-center justify-center bg-danger text-white text-[10px] font-bold rounded-full border-2 border-white shadow-xs tabular-nums">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-surface-card rounded-2xl shadow-xl border border-border-default z-50 overflow-hidden origin-top-right animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-border-default bg-surface-page/70">
            <h3 className="font-bold text-text-primary text-xs uppercase tracking-wider">
              Thông báo ({unreadCount > 0 ? `${unreadCount} mới` : "Mới nhất"})
            </h3>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllAsRead()}
                disabled={isMarkingAllRead}
                className="text-xs font-semibold text-primary hover:text-primary-hover flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Check size={14} /> Đã đọc tất cả
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-border-default">
            {isLoading ? (
              <div className="p-4 space-y-3 animate-pulse">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div key={idx} className="h-14 bg-surface-muted rounded-xl" />
                ))}
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                <div className="w-12 h-12 bg-surface-muted rounded-full flex items-center justify-center mb-3 text-text-muted">
                  <BellRing size={22} />
                </div>
                <p className="text-sm font-semibold text-text-primary">
                  Chưa có thông báo nào
                </p>
                <p className="text-xs text-text-muted mt-1 max-w-56">
                  Khi có ứng viên nộp hồ sơ hoặc lịch phỏng vấn mới, thông báo sẽ hiển thị tại đây.
                </p>
              </div>
            ) : (
              notifications.slice(0, 5).map((notif) => {
                const isUnread = notif.status === "CHUA_DOC";
                return (
                  <button
                    key={notif.id}
                    type="button"
                    onClick={() => handleNotificationClick(notif)}
                    className={`w-full relative flex items-start gap-3 p-3.5 text-left transition-colors cursor-pointer ${
                      isUnread
                        ? "bg-primary-light/45 hover:bg-primary-light/75"
                        : "bg-surface-card hover:bg-surface-page"
                    }`}
                  >
                    <div
                      className={`mt-0.5 shrink-0 w-9 h-9 rounded-lg flex items-center justify-center ${
                        isUnread
                          ? "bg-primary-light text-primary"
                          : "bg-surface-muted text-text-muted"
                      }`}
                    >
                      {renderCategoryIcon(notif)}
                    </div>

                    <div className="flex-1 min-w-0 pr-4">
                      <p
                        className={`text-xs leading-snug line-clamp-1 ${
                          isUnread
                            ? "font-bold text-text-primary"
                            : "font-semibold text-text-secondary"
                        }`}
                      >
                        {notif.title}
                      </p>
                      <p className="text-xs text-text-muted leading-relaxed line-clamp-2 mt-0.5">
                        {notif.content}
                      </p>
                      <p className="text-[11px] font-medium text-text-placeholder mt-1 tabular-nums">
                        {formatRelativeTimeVN(notif.createdAt)}
                      </p>
                    </div>

                    {isUnread && (
                      <span className="absolute right-3.5 top-4 w-2 h-2 bg-primary rounded-full" />
                    )}
                  </button>
                );
              })
            )}
          </div>

          <div className="border-t border-border-default bg-surface-page/70">
            <Link
              href="/employer-notifications"
              onClick={() => setIsOpen(false)}
              className="w-full py-3 px-4 text-xs font-bold text-primary hover:text-primary-hover hover:bg-primary-light/40 flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Xem tất cả thông báo</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
