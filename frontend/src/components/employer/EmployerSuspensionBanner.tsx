"use client";

import React from "react";
import { ShieldAlert } from "lucide-react";
import { BRAND_CONFIG } from "@/constants/brand";
import { useEmployerProfile } from "@/hooks/recruiter/useEmployerProfile";

export default function EmployerSuspensionBanner() {
  const { data } = useEmployerProfile();
  const company = data?.company;

  if (!company || company.trangThaiXacThuc !== "BI_DINH_CHI") {
    return null;
  }

  return (
    <div
      role="alert"
      className="mx-4 sm:mx-6 mt-4 rounded-xl border border-danger-border bg-danger-soft px-4 py-3 text-danger-text flex items-start gap-3"
    >
      <ShieldAlert size={20} className="shrink-0 mt-0.5 text-danger" />
      <div className="min-w-0 text-sm leading-relaxed">
        <p className="font-bold">
          Doanh nghiệp &ldquo;{company.tenCongTy}&rdquo; hiện đang bị tạm đình
          chỉ hoạt động
        </p>
        <p className="text-xs mt-1">
          Lý do:{" "}
          <span className="font-semibold">
            {company.lyDoDinhChi || "Vi phạm chính sách vận hành nền tảng."}
          </span>{" "}
          Các tin tuyển dụng công khai đã được tạm ẩn và tính năng đăng tin /
          mua gói tạm khóa. Vui lòng liên hệ{" "}
          <a
            href={`mailto:${BRAND_CONFIG.supportEmail}`}
            className="underline font-semibold"
          >
            {BRAND_CONFIG.supportEmail}
          </a>{" "}
          hoặc hotline {BRAND_CONFIG.hotline} để được hỗ trợ xem xét lại.
        </p>
      </div>
    </div>
  );
}
