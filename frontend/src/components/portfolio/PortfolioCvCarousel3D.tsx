"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowRight, CheckCircle2 } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { PORTFOLIO_TEMPLATES } from "@/constants/portfolio-content";
import { CV_TEMPLATES } from "@/components/candidate/cv-template/cvTemplateRegistry";
import ScaledCvPreviewFrame from "./ScaledCvPreviewFrame";

function getCircularOffset(index: number, activeIndex: number, total: number): number {
  let diff = index - activeIndex;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

export default function PortfolioCvCarousel3D() {
  const { isAuthenticated } = useAuthStore();
  const [activeIndex, setActiveIndex] = useState(2); // Mặc định mở mẫu Modern ở giữa
  const [colorByTemplate, setColorByTemplate] = useState<Record<string, string>>({});

  const total = PORTFOLIO_TEMPLATES.length;
  const activeMeta = PORTFOLIO_TEMPLATES[activeIndex];
  const activeDef =
    CV_TEMPLATES.find((d) => d.id === activeMeta.id) || CV_TEMPLATES[0];
  const activeColor =
    colorByTemplate[activeMeta.id] || activeDef.accentColors[0];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % total);
  };

  const targetHref = isAuthenticated
    ? `/cv-template?template=${activeMeta.id}`
    : "/register";

  return (
    <div className="space-y-8">
      {/* 3D Perspective Stage */}
      <div className="relative h-[430px] sm:h-[520px] flex items-center justify-center overflow-hidden select-none">
        {PORTFOLIO_TEMPLATES.map((tpl, idx) => {
          const offset = getCircularOffset(idx, activeIndex, total);
          const def =
            CV_TEMPLATES.find((d) => d.id === tpl.id) || CV_TEMPLATES[0];
          const tplColor = colorByTemplate[tpl.id] || def.accentColors[0];

          const isCenter = offset === 0;
          const isLeft = offset === -1;
          const isRight = offset === 1;
          const isVisible = isCenter || isLeft || isRight;

          let transformStyle = "translateX(0) scale(0.6)";
          if (isCenter) {
            transformStyle = "translateX(0) perspective(1200px) rotateY(0deg) scale(1)";
          } else if (isLeft) {
            transformStyle =
              "translateX(-72%) perspective(1200px) rotateY(24deg) scale(0.76)";
          } else if (isRight) {
            transformStyle =
              "translateX(72%) perspective(1200px) rotateY(-24deg) scale(0.76)";
          } else if (offset < -1) {
            transformStyle =
              "translateX(-125%) perspective(1200px) rotateY(30deg) scale(0.55)";
          } else {
            transformStyle =
              "translateX(125%) perspective(1200px) rotateY(-30deg) scale(0.55)";
          }

          return (
            <div
              key={tpl.id}
              style={{ transform: transformStyle }}
              className={`absolute w-[270px] sm:w-[340px] transition-all duration-500 ease-out ${
                isCenter
                  ? "z-30 opacity-100"
                  : isVisible
                    ? "z-20 opacity-70 hover:opacity-95"
                    : "z-0 opacity-0 pointer-events-none"
              }`}
            >
              {(isLeft || isRight) && (
                <button
                  type="button"
                  aria-label={isLeft ? "Xem mẫu CV trước" : "Xem mẫu CV tiếp theo"}
                  onClick={isLeft ? handlePrev : handleNext}
                  className="absolute inset-0 z-20 cursor-pointer bg-transparent rounded-xl"
                />
              )}
              <div
                className={`rounded-xl overflow-hidden transition-shadow duration-500 ${
                  isCenter
                    ? "shadow-[0_25px_70px_-15px_rgba(0,0,0,0.85)] ring-2 ring-white/25"
                    : "shadow-2xl ring-1 ring-white/15"
                }`}
              >
                <ScaledCvPreviewFrame
                  templateId={tpl.id}
                  variant="card"
                  customization={{
                    accentColor: tplColor,
                    language: "vi",
                    showSkillYears: true,
                  }}
                />
              </div>
            </div>
          );
        })}

        {/* Circular Prev / Next Buttons */}
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Mẫu CV trước"
          className="absolute left-3 sm:left-[16%] lg:left-[22%] z-40 w-11 h-11 rounded-full bg-slate-900/75 hover:bg-primary border border-white/25 text-white backdrop-blur-md flex items-center justify-center shadow-xl transition-all active:scale-95 cursor-pointer"
        >
          <ChevronLeft size={22} />
        </button>

        <button
          type="button"
          onClick={handleNext}
          aria-label="Mẫu CV tiếp theo"
          className="absolute right-3 sm:right-[16%] lg:right-[22%] z-40 w-11 h-11 rounded-full bg-slate-900/75 hover:bg-primary border border-white/25 text-white backdrop-blur-md flex items-center justify-center shadow-xl transition-all active:scale-95 cursor-pointer"
        >
          <ChevronRight size={22} />
        </button>
      </div>

      {/* Active Template Details & Controls */}
      <div className="max-w-2xl mx-auto text-center space-y-5">
        {/* 5 Template Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {PORTFOLIO_TEMPLATES.map((tpl, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? "bg-primary text-white shadow-md shadow-primary/30"
                    : "bg-white/8 text-slate-300 border border-white/15 hover:bg-white/15 hover:text-white"
                }`}
              >
                {tpl.name}
              </button>
            );
          })}
        </div>

        <div className="p-5 sm:p-6 rounded-2xl bg-slate-900/80 border border-white/10 space-y-4">
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <h3 className="text-lg font-extrabold text-white">
              Mẫu {activeMeta.name}
            </h3>
            <span className="px-2.5 py-0.5 rounded-full bg-primary/20 text-blue-300 text-[11px] font-bold">
              {activeMeta.badge}
            </span>
            <span className="text-xs text-slate-400">
              · {activeMeta.levelFit}
            </span>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">
            {activeMeta.summary}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-slate-300">
            {activeMeta.highlights.map((item) => (
              <span key={item} className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
                {item}
              </span>
            ))}
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">Màu mẫu:</span>
              {activeDef.accentColors.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() =>
                    setColorByTemplate((prev) => ({
                      ...prev,
                      [activeMeta.id]: hex,
                    }))
                  }
                  aria-label={`Chọn màu ${hex}`}
                  className={`w-5 h-5 rounded-full transition-transform cursor-pointer ${
                    activeColor === hex
                      ? "ring-2 ring-white scale-110"
                      : "opacity-75 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>

            <Link
              href={targetHref}
              className="inline-flex items-center gap-2 h-10 px-6 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-bold shadow-lg shadow-primary/25 transition-all active:scale-[0.98]"
            >
              <span>Dùng mẫu {activeMeta.name}</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
