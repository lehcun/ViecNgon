"use client";

import React from "react";
import { Reveal } from "@/components/auth/employer-landing/EmployerMotionPrimitives";
import PortfolioCvCarousel3D from "./PortfolioCvCarousel3D";

export default function PortfolioTemplatesShowcase() {
  return (
    <section
      id="templates"
      className="py-20 sm:py-24 bg-linear-to-b from-primary-dark via-slate-950 to-primary-dark border-b border-white/8 scroll-mt-20 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <Reveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-blue-400">
              Kho 5 mẫu CV IT chuẩn ATS
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              5 phong cách thiết kế tối ưu cho từng cấp bậc kỹ sư
            </h2>
          </div>
          <p className="text-sm text-slate-400 max-w-sm">
            Xoay qua từng mẫu hoặc bấm trực tiếp vào thẻ hai bên để xem trước,
            đổi màu và sử dụng ngay.
          </p>
        </Reveal>

        <PortfolioCvCarousel3D />
      </div>
    </section>
  );
}
