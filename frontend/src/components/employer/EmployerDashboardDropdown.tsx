"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ChevronDown,
  LogOut,
  Settings,
  Building2,
  Receipt,
  ShieldCheck,
  User,
  Globe,
  HelpCircle,
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useLogout } from "@/hooks/auth/useLogout";
import { useCampaigns } from "@/hooks/recruiter/useCampaigns";
import { useRecruiterProfile } from "@/hooks/recruiter/useRecruiterProfile";
import { BRAND_CONFIG } from "@/constants/brand";
import { EmployerRoleBadge } from "./dashboard/EmployerRoleBadge";

export default function EmployerDashboardDropdown() {
  const { user } = useAuthStore();
  const { mutate: logout } = useLogout({ redirectTo: "/", replace: true });
  const { recruiterProfile } = useRecruiterProfile();
  const {
    remainingCredits,
    highestActiveCampaign,
    isLoading: isCreditsLoading,
  } = useCampaigns({
    enabled: Boolean(user),
  });
  const companyRole = recruiterProfile?.companyRole ?? "RECRUITER";
  const companyName = recruiterProfile?.company?.name;
  const companySlug = recruiterProfile?.company?.slug;

  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Xử lý sự kiện Click-Outside để đóng dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const displayName = user?.name || "HR Manager";
  const displayEmail = user?.email || "hr@company.com";
  const avatarLetter = displayName.charAt(0).toUpperCase();

  return (
    <div className="relative" ref={dropdownRef}>
      {/* ================= NÚT TRIGGER (AVATAR HEADER) ================= */}
      <button
        type="button"
        className="flex items-center gap-2.5 cursor-pointer select-none group text-left"
        onClick={() => setIsOpen(!isOpen)}
      >
        {/* Avatar */}
        <div
          className={`w-10 h-10 rounded-full border-2 p-0.5 overflow-hidden shadow-sm transition-all duration-300 ${isOpen ? "border-primary ring-2 ring-primary-light" : "border-primary/30 group-hover:border-primary"}`}
        >
          {user?.avatar ? (
            <Image
              src={user.avatar}
              alt="HR Avatar"
              width={50}
              height={50}
              unoptimized
              className="rounded-full object-cover w-full h-full"
            />
          ) : (
            <div className="w-full h-full bg-primary-light text-primary font-bold flex items-center justify-center rounded-full text-lg">
              {avatarLetter}
            </div>
          )}
        </div>

        {/* Thông tin HR & Icon Chevron */}
        <div className="hidden sm:flex flex-col">
          <div className="flex items-center gap-1.5 text-sm font-bold text-text-primary group-hover:text-primary transition-colors leading-tight">
            <span className="line-clamp-1 max-w-30">{displayName}</span>
            <ChevronDown
              size={16}
              className={`text-text-muted transition-transform duration-300 ${isOpen ? "rotate-180 text-primary" : "group-hover:text-primary"}`}
            />
          </div>
          <div className="mt-1">
            <EmployerRoleBadge
              role={companyRole}
              companyName={companyName}
              variant="light"
              compact
              className="px-2 py-0.5 text-[10px]"
            />
          </div>
        </div>
      </button>

      {/* ================= MENU DROPDOWN ================= */}
      {isOpen && (
        <div className="absolute top-[calc(100%+12px)] right-0 w-72 md:w-80 bg-white rounded-2xl shadow-xl border border-slate-100 z-50 overflow-hidden animate-in fade-in slide-in-from-top-4 duration-200">
          {/* Khối Header bên trong Menu */}
          <div className="p-5 border-b border-slate-100">
            <div className="mb-2">
              <EmployerRoleBadge
                role={companyRole}
                companyName={companyName}
                variant="light"
              />
            </div>
            <p className="font-bold text-slate-800 text-base line-clamp-1 mb-0.5">
              {displayName}
            </p>
            <p className="text-sm text-slate-500 mb-3 truncate">
              {displayEmail}
            </p>

            <Link
              href={remainingCredits > 0 ? "/campaigns" : "/pricing"}
              onClick={() => setIsOpen(false)}
              className={`flex items-start gap-2 p-2.5 rounded-lg border transition-colors ${
                remainingCredits > 0
                  ? "bg-primary-light/80 border-primary-light hover:bg-primary-light"
                  : "bg-danger-soft/70 border-danger-border hover:bg-danger-soft"
              }`}
            >
              <ShieldCheck
                size={18}
                className={`${remainingCredits > 0 ? "text-primary" : "text-danger-text"} shrink-0 mt-0.5`}
              />
              <div className="min-w-0 flex-1">
                {isCreditsLoading ? (
                  <div className="space-y-1.5 animate-pulse">
                    <div className="h-3.5 w-28 bg-surface-subtle rounded" />
                    <div className="h-3 w-36 bg-surface-muted rounded" />
                  </div>
                ) : (
                  <>
                    <p
                      className={`text-xs font-semibold truncate ${
                        remainingCredits > 0
                          ? "text-primary-dark"
                          : "text-danger-text"
                      }`}
                    >
                      {highestActiveCampaign?.tenGoi || "Chưa kích hoạt gói"}
                    </p>
                    <p
                      className={`text-[11px] mt-0.5 font-medium tabular-nums ${
                        remainingCredits > 0
                          ? "text-primary"
                          : "text-danger-text"
                      }`}
                    >
                      {remainingCredits > 0
                        ? `Còn ${remainingCredits} lượt đăng tin`
                        : "Hết lượt đăng tin · Mua gói ngay"}
                    </p>
                  </>
                )}
              </div>
            </Link>
          </div>

          <div className="flex flex-col py-2">
            {/* Nhóm 1: Xem giao diện công khai */}
            <div className="px-3 py-1">
              <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Giao diện công khai
              </p>
              <Link
                href="/"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-600 hover:text-primary hover:bg-primary-light rounded-lg transition-colors"
              >
                <Globe size={18} className="text-slate-400" />
                Trang chủ ViecNgon
              </Link>
              <Link
                href={
                  companySlug
                    ? `/company/${companySlug}`
                    : "/employer-company-profile"
                }
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-600 hover:text-primary hover:bg-primary-light rounded-lg transition-colors"
              >
                <Building2 size={18} className="text-slate-400" />
                Xem trang công ty công khai
              </Link>
            </div>

            <div className="h-px bg-slate-100 mx-4 my-1"></div>

            {/* Nhóm 2: Quản lý Tài khoản & Doanh nghiệp */}
            <div className="px-3 py-1">
              <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Quản lý & Cài đặt
              </p>
              <Link
                href="/employer-company-profile"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-600 hover:text-primary hover:bg-primary-light rounded-lg transition-colors"
              >
                <User size={18} className="text-slate-400" />
                Hồ sơ công ty &amp; Tuyển dụng
              </Link>
              <Link
                href="/campaigns"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-600 hover:text-primary hover:bg-primary-light rounded-lg transition-colors"
              >
                <Receipt size={18} className="text-slate-400" />
                Chiến dịch &amp; Lịch sử mua gói
              </Link>
              <Link
                href="/pricing"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-600 hover:text-primary hover:bg-primary-light rounded-lg transition-colors"
              >
                <Settings size={18} className="text-slate-400" />
                Bảng giá &amp; Mua gói dịch vụ
              </Link>
              <Link
                href="/employer-permissions"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-600 hover:text-primary hover:bg-primary-light rounded-lg transition-colors"
              >
                <ShieldCheck size={18} className="text-slate-400" />
                Đội ngũ &amp; Phân quyền HR
              </Link>
              <Link
                href="/employer-settings"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-600 hover:text-primary hover:bg-primary-light rounded-lg transition-colors"
              >
                <Settings size={18} className="text-slate-400" />
                Cài đặt tài khoản HR
              </Link>
            </div>

            <div className="h-px bg-slate-100 mx-4 my-1"></div>

            {/* Nhóm 3: Trợ giúp & Đăng xuất */}
            <div className="px-3 py-1">
              <a
                href={`mailto:${BRAND_CONFIG.supportEmail}?subject=H%E1%BB%97%20tr%E1%BB%A3%20doanh%20nghi%E1%BB%87p%20ViecNgon`}
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-600 hover:text-primary hover:bg-primary-light rounded-lg transition-colors"
              >
                <HelpCircle size={18} className="text-slate-400" />
                Hỗ trợ doanh nghiệp ({BRAND_CONFIG.supportEmail})
              </a>
              <button
                onClick={() => {
                  setIsOpen(false);
                  logout();
                }}
                className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 rounded-lg transition-colors w-full text-left mt-1"
              >
                <LogOut size={18} className="text-rose-500" />
                Đăng xuất
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
