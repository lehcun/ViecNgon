"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import EmployerNotificationDropdown from "./EmployerNotificationDropdown";
import LogoViecNgon from "../LogoViecNgon";
import EmployerDashboardDropdown from "./EmployerDashboardDropdown";
import { EMPLOYER_MENU_ITEMS } from "./EmployerSidebar";
import { useEmployerNotifications } from "@/hooks/recruiter/useEmployerNotifications";

function resolveEmployerPageTitle(pathname: string): string {
  const matched = EMPLOYER_MENU_ITEMS.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  if (matched) return matched.name;
  if (pathname.startsWith("/company-profile")) return "Hồ sơ công ty";
  return "Cổng Nhà tuyển dụng";
}

export default function EmployerNavbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { unreadCount } = useEmployerNotifications({ limit: 1 });
  const currentPageTitle = resolveEmployerPageTitle(pathname);

  return (
    <>
      <header className="h-16 bg-surface-card border-b border-border-default px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            aria-label="Mở menu điều hướng"
            onClick={() => setMobileOpen(true)}
            className="lg:hidden p-2 -ml-1 rounded-lg text-text-secondary hover:text-primary hover:bg-surface-muted transition-colors cursor-pointer"
          >
            <Menu size={20} />
          </button>

          <div className="lg:hidden shrink-0">
            <LogoViecNgon
              role="employer"
              logoTextColor="text-text-primary"
              href="/employer-dashboard"
            />
          </div>

          <div className="hidden lg:flex items-center gap-2 min-w-0">
            <span className="text-xs font-medium text-text-muted">
              Nhà tuyển dụng
            </span>
            <span className="text-text-placeholder">/</span>
            <span className="text-sm font-bold text-text-primary truncate">
              {currentPageTitle}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <div className="text-text-secondary hover:text-primary transition-colors">
            <EmployerNotificationDropdown />
          </div>

          <div className="h-6 w-px bg-border-default hidden md:block" />

          <EmployerDashboardDropdown />
        </div>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          />

          <aside className="relative w-72 max-w-[85vw] bg-primary-dark text-slate-300 h-full flex flex-col border-r border-slate-800 shadow-2xl z-10">
            <div className="h-16 px-5 border-b border-slate-800 flex items-center justify-between shrink-0">
              <LogoViecNgon
                role="employer"
                logoTextColor="text-white"
                href="/employer-dashboard"
              />
              <button
                type="button"
                aria-label="Đóng menu điều hướng"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 px-3">
              <div className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase px-3 mb-2">
                Nhà tuyển dụng
              </div>
              <nav className="space-y-1">
                {EMPLOYER_MENU_ITEMS.map((item) => {
                  const isActive =
                    pathname === item.href || pathname.startsWith(`${item.href}/`);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-primary text-white shadow-xs"
                          : "text-slate-300 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <Icon
                        size={18}
                        className={
                          isActive
                            ? "text-white shrink-0"
                            : "text-slate-400 shrink-0"
                        }
                      />
                      <span className="truncate flex-1">{item.name}</span>
                      {item.href === "/employer-notifications" &&
                        unreadCount > 0 && (
                          <span className="bg-danger text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums shrink-0">
                            {unreadCount > 99 ? "99+" : unreadCount}
                          </span>
                        )}
                    </Link>
                  );
                })}
              </nav>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
