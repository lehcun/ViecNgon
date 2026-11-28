"use client";

import React from "react";
import { X, Check } from "lucide-react";
import type { CvCustomizationOptions, CvLanguage } from "./cvTemplateRegistry";

interface CvCustomizePopoverProps {
  open: boolean;
  availableColors: string[];
  options: CvCustomizationOptions;
  onChange: (next: CvCustomizationOptions) => void;
  onClose: () => void;
}

export default function CvCustomizePopover({
  open,
  availableColors,
  options,
  onChange,
  onClose,
}: CvCustomizePopoverProps) {
  if (!open) return null;

  const setLanguage = (language: CvLanguage) => {
    onChange({ ...options, language });
  };

  return (
    <div
      role="dialog"
      aria-label="Tuỳ chỉnh CV"
      className="absolute bottom-20 left-5 z-30 w-80 max-w-[calc(100vw-2.5rem)] bg-surface-card border border-border-default rounded-2xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-150"
    >
      <div className="px-5 py-3.5 border-b border-border-default flex items-center justify-between">
        <h3 className="text-sm font-bold text-text-primary">Tuỳ chỉnh CV</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng bảng tuỳ chỉnh"
          className="p-1 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-muted transition-colors cursor-pointer"
        >
          <X size={16} />
        </button>
      </div>

      <div className="p-5 space-y-5">
        {/* Màu sắc */}
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-text-primary">
            Màu sắc
          </span>
          <div className="flex items-center gap-2">
            {availableColors.map((hex) => {
              const selected = options.accentColor === hex;
              return (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onChange({ ...options, accentColor: hex })}
                  aria-label={`Chọn màu ${hex}`}
                  className={`w-6 h-6 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                    selected
                      ? "ring-2 ring-offset-2 ring-primary scale-105"
                      : "hover:scale-105"
                  }`}
                  style={{ backgroundColor: hex }}
                >
                  {selected && (
                    <Check size={12} className="text-white" strokeWidth={3} />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Ngôn ngữ */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-text-primary">Ngôn ngữ</p>
            <p className="text-[11px] text-text-muted mt-0.5">
              Chỉ áp dụng cho tiêu đề mục
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-border-default overflow-hidden shrink-0">
            {(["en", "vi"] as const).map((lang) => {
              const active = options.language === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`px-3 py-1.5 text-xs font-bold uppercase transition-colors cursor-pointer ${
                    active
                      ? "bg-primary-light text-primary border-primary"
                      : "bg-surface-card text-text-secondary hover:bg-surface-muted"
                  }`}
                >
                  {lang}
                </button>
              );
            })}
          </div>
        </div>

        {/* Hiện độ thông thạo của kỹ năng */}
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-text-primary">
            Hiện độ thông thạo của kỹ năng
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={options.showSkillYears}
            onClick={() =>
              onChange({ ...options, showSkillYears: !options.showSkillYears })
            }
            className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors cursor-pointer ${
              options.showSkillYears ? "bg-primary" : "bg-border-strong"
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform mt-0.5 ${
                options.showSkillYears ? "translate-x-4.5" : "translate-x-0.5"
              }`}
            />
          </button>
        </div>
      </div>
    </div>
  );
}
