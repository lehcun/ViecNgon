"use client";

import React from "react";
import { Award, Images, Plus, Sparkles, Trash2, Users } from "lucide-react";
import type { CompanyInfo } from "@viecngon/types";
import { RichTextSectionEditor } from "./RichTextSectionEditor";
import { sanitizeRichHtml } from "@/lib/formatters";

interface CompanyProfileCultureTabProps {
  companyForm: Partial<CompanyInfo>;
  setCompanyForm: React.Dispatch<React.SetStateAction<Partial<CompanyInfo>>>;
  awardsList: string[];
  setAwardsList: React.Dispatch<React.SetStateAction<string[]>>;
  newAwardInput: string;
  setNewAwardInput: React.Dispatch<React.SetStateAction<string>>;
  cultureImagesCount: number;
  onAddAward: () => void;
  onGoToMediaTab: () => void;
}

export function CompanyProfileCultureTab({
  companyForm,
  setCompanyForm,
  awardsList,
  setAwardsList,
  newAwardInput,
  setNewAwardInput,
  cultureImagesCount,
  onAddAward,
  onGoToMediaTab,
}: CompanyProfileCultureTabProps) {
  const serializedAwardsLength = awardsList.join("; ").length;

  return (
    <>
      <div className="relative overflow-hidden rounded-2xl border border-amber-300/80 bg-linear-to-br from-amber-50/90 via-[#fffaf0] to-orange-50/75 p-6 space-y-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-4 -bottom-6 text-amber-500/10"
        >
          <Award size={160} strokeWidth={1.2} />
        </div>

        <div className="relative flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-amber-800 flex items-center gap-2">
            <Award size={18} className="text-amber-600" />
            <span>Giải thưởng &amp; Ghi nhận</span>
          </h3>
          <span className="text-xs font-medium text-amber-800/80 tabular-nums">
            {serializedAwardsLength}/255 ký tự
          </span>
        </div>

        {awardsList.length === 0 ? (
          <p className="relative text-xs text-amber-900/75 italic bg-surface-card/75 px-4 py-3 rounded-lg border border-amber-200/70">
            Chưa có giải thưởng nào. Hãy thêm thành tựu để hiển thị khối Giải
            thưởng nổi bật trên trang công ty.
          </p>
        ) : (
          <div className="relative space-y-2">
            {awardsList.map((awardTitle, idx) => (
              <div
                key={`${awardTitle}-${idx}`}
                className="flex items-center justify-between gap-3 bg-surface-card px-4 py-3 rounded-lg border border-amber-200/80 shadow-2xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-7 h-7 bg-amber-50 border border-amber-200 rounded-full flex items-center justify-center text-amber-600 shrink-0">
                    <Award size={14} />
                  </div>
                  <span className="text-sm font-semibold text-text-primary truncate">
                    {awardTitle}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setAwardsList(awardsList.filter((_, i) => i !== idx))
                  }
                  aria-label={`Xóa giải thưởng ${awardTitle}`}
                  className="p-1 text-text-muted hover:text-danger transition shrink-0"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="relative flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
          <input
            type="text"
            value={newAwardInput}
            onChange={(e) => setNewAwardInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onAddAward();
              }
            }}
            placeholder="VD: Công ty IT tốt nhất Việt Nam 2026"
            className="flex-1 px-3.5 py-2 border border-amber-200 rounded-lg text-sm bg-surface-card text-text-primary focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-500"
          />
          <button
            type="button"
            onClick={onAddAward}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold transition shrink-0"
          >
            <Plus size={15} />
            <span>Thêm giải thưởng</span>
          </button>
        </div>
      </div>

      <RichTextSectionEditor
        id="company-chuyenMon"
        title="Chuyên môn của chúng tôi"
        label="Năng lực công nghệ & Stack kỹ thuật (Nhập danh sách cách nhau bằng dấu phẩy hoặc HTML <ul><li>)"
        value={companyForm.chuyenMon || ""}
        onChange={(nextValue) =>
          setCompanyForm((prev) => ({ ...prev, chuyenMon: nextValue }))
        }
        placeholder="Java, Microservices, ReactJS, TypeScript, Kubernetes, AWS"
        rows={4}
        previewRenderer={(rawValue) =>
          rawValue.includes("<") ? (
            <div
              className="prose prose-sm prose-slate max-w-none text-text-secondary leading-relaxed"
              dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(rawValue) }}
            />
          ) : (
            <div className="flex flex-wrap gap-2">
              {rawValue
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean)
                .map((skill) => (
                  <span
                    key={skill}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary-light text-primary border border-primary-subtle"
                  >
                    {skill}
                  </span>
                ))}
            </div>
          )
        }
      />

      <RichTextSectionEditor
        id="company-phucLoi"
        title="Phúc lợi & Đãi ngộ"
        label="Chính sách lương thưởng, bảo hiểm và đãi ngộ nhân viên"
        value={companyForm.phucLoi || ""}
        onChange={(nextValue) =>
          setCompanyForm((prev) => ({ ...prev, phucLoi: nextValue }))
        }
        placeholder="Lương tháng 13, thưởng hiệu suất, bảo hiểm sức khỏe cao cấp, du lịch công ty..."
        rows={6}
        icon={<Sparkles size={17} className="text-primary shrink-0" />}
        footerSlot={
          <div className="pt-2 border-t border-border-default flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-text-secondary font-medium">
              <Images size={14} className="text-primary" />
              Đang gắn{" "}
              <strong className="text-text-primary tabular-nums">
                {cultureImagesCount}/8
              </strong>{" "}
              ảnh hoạt động văn hóa
            </span>
            <button
              type="button"
              onClick={onGoToMediaTab}
              className="text-primary font-semibold hover:underline"
            >
              Quản lý ảnh Văn hóa →
            </button>
          </div>
        }
      />

      <RichTextSectionEditor
        id="company-aboutMe"
        title="Văn hóa & Con người"
        label="Môi trường làm việc, con người và giá trị cốt lõi (Hiển thị tại mục Văn hóa & Con người)"
        value={companyForm.aboutMe || ""}
        onChange={(nextValue) =>
          setCompanyForm((prev) => ({ ...prev, aboutMe: nextValue }))
        }
        placeholder="Chia sẻ môi trường kỹ sư, tinh thần teamwork và cơ hội phát triển tại công ty..."
        rows={5}
        icon={<Users size={17} className="text-primary shrink-0" />}
      />
    </>
  );
}

