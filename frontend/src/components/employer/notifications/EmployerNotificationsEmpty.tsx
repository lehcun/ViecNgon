"use client";

import React from "react";
import { Bell, Check } from "lucide-react";

interface EmployerNotificationsEmptyProps {
  isEmptyUnread: boolean;
  onReset: () => void;
}

export function EmployerNotificationsEmpty({
  isEmptyUnread,
  onReset,
}: EmployerNotificationsEmptyProps) {
  return (
    <div className="py-16 px-6 text-center flex flex-col items-center justify-center">
      <div className="relative w-14 h-14 rounded-full bg-primary-light text-primary flex items-center justify-center mb-4">
        <Bell size={26} />
        <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center border-2 border-white">
          <Check size={11} />
        </span>
      </div>
      <h3 className="text-base font-bold text-text-primary mb-1">
        {isEmptyUnread
          ? "Bạn đã đọc hết thông báo"
          : "Không có thông báo phù hợp"}
      </h3>
      <p className="text-sm text-text-muted max-w-sm mb-5 leading-relaxed">
        Mọi cập nhật mới về ứng viên và tin tuyển dụng sẽ xuất hiện tại đây.
      </p>
      <button
        type="button"
        onClick={onReset}
        className="h-9 px-4 rounded-lg text-xs font-semibold bg-surface-card border border-border-default text-text-primary hover:bg-surface-muted transition-colors cursor-pointer"
      >
        Xem tất cả thông báo
      </button>
    </div>
  );
}
