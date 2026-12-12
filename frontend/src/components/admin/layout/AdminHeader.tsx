"use client";

import React from "react";
import AdminUserDropdown from "./AdminUserDropdown";
import AdminNotificationDropdown from "./AdminNotificationDropdown";

export default function AdminHeader() {
  return (
    <header className="h-16 bg-surface-card border-b border-border-default px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
      <div className="text-sm font-semibold text-text-secondary">
        Bảng điều khiển Quản trị viên
      </div>

      {/* Nhóm trạng thái, Thông báo & Tài khoản Admin */}
      <div className="flex items-center gap-3">
        <div className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-success-light border border-success-border text-xs font-semibold text-success-text">
          <span className="w-2 h-2 rounded-full bg-success" />
          <span>Hệ thống hoạt động ổn định</span>
        </div>

        <AdminNotificationDropdown />

        <AdminUserDropdown />
      </div>
    </header>
  );
}
