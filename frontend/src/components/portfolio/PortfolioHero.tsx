"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, ArrowRight, Layers } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import PortfolioCvCarousel3D from "./PortfolioCvCarousel3D";

export default function PortfolioHero() {
  const { isAuthenticated } = useAuthStore();
  const primaryHref = isAuthenticated ? "/cv-template" : "/register";

  return (
    <section className="relative pt-14 sm:pt-18 pb-20 sm:pb-24 overflow-hidden bg-primary-dark emp-dark-hero-backdrop text-white border-b border-white/8">
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto text-center space-y-6">
          <div
            className="emp-hero-stagger inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-primary-light text-xs font-bold tracking-wide"
            style={{ "--l": 0 } as React.CSSProperties}
          >
            <Sparkles size={13} className="text-primary-disabled" />
            <span>Miễn phí cho Ứng viên IT · Chuẩn ATS & AI Match</span>
          </div>

          <h1
            className="emp-hero-stagger text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.12] text-white"
            style={{ "--l": 1 } as React.CSSProperties}
          >
            Tạo{" "}
            <span className="text-primary-disabled">CV & Portfolio IT</span>{" "}
            chuyên nghiệp — chuẩn gu nhà tuyển dụng
          </h1>

          <p
            className="emp-hero-stagger text-sm sm:text-base lg:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed"
            style={{ "--l": 2 } as React.CSSProperties}
          >
            Chọn từ 5 bộ mẫu CV kỹ sư chuẩn ATS, tùy biến màu sắc & song ngữ
            Việt/Anh tức thì, nhập dữ liệu từ file PDF bằng AI và xuất bản PDF
            sắc nét.
          </p>

          <div
            className="emp-hero-stagger flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2"
            style={{ "--l": 3 } as React.CSSProperties}
          >
            <Link
              href={primaryHref}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-12 px-7 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm shadow-lg shadow-primary/30 transition-all active:scale-[0.98]"
            >
              <span>Tạo CV & Portfolio ngay</span>
              <ArrowRight size={16} />
            </Link>
            <a
              href="#templates"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl border border-white/20 bg-white/5 hover:bg-white/12 text-white font-semibold text-sm transition-all"
            >
              <Layers size={15} />
              <span>Xem 5 mẫu CV IT</span>
            </a>
          </div>
        </div>

        {/* 3D Coverflow CV Carousel ngay trên Hero */}
        <div
          id="templates"
          className="emp-hero-stagger mt-12 scroll-mt-24"
          style={{ "--l": 4 } as React.CSSProperties}
        >
          <PortfolioCvCarousel3D />
        </div>
      </div>
    </section>
  );
}
