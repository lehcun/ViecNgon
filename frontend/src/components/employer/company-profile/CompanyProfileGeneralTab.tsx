"use client";

import React from "react";
import { Briefcase, Building2, Images, Plus, X } from "lucide-react";
import type { CompanyInfo } from "@viecngon/types";
import { CITY_OPTIONS } from "./CompanyBranchesManager";
import { RichTextSectionEditor } from "./RichTextSectionEditor";
import {
  buildSelectOptions,
  COMPANY_MODEL_OPTIONS,
  COMPANY_SIZE_OPTIONS,
  COUNTRY_OPTIONS,
  OT_POLICY_OPTIONS,
  WORKING_TIME_OPTIONS,
} from "./companyProfileFormUtils";

interface CompanyProfileGeneralTabProps {
  companyForm: Partial<CompanyInfo>;
  setCompanyForm: React.Dispatch<React.SetStateAction<Partial<CompanyInfo>>>;
  sectors: string[];
  setSectors: React.Dispatch<React.SetStateAction<string[]>>;
  newSectorInput: string;
  setNewSectorInput: React.Dispatch<React.SetStateAction<string>>;
  introImagesCount: number;
  onAddSector: () => void;
  onGoToMediaTab: () => void;
}

export function CompanyProfileGeneralTab({
  companyForm,
  setCompanyForm,
  sectors,
  setSectors,
  newSectorInput,
  setNewSectorInput,
  introImagesCount,
  onAddSector,
  onGoToMediaTab,
}: CompanyProfileGeneralTabProps) {
  const sectorsLength = sectors.join(", ").length;
  const selectFields: Array<{
    id: string;
    label: string;
    key: keyof CompanyInfo;
    options: string[];
  }> = [
    {
      id: "company-moHinhCongTy",
      label: "Mô hình công ty",
      key: "moHinhCongTy",
      options: buildSelectOptions(COMPANY_MODEL_OPTIONS, companyForm.moHinhCongTy),
    },
    {
      id: "company-quyMo",
      label: "Quy mô công ty",
      key: "quyMo",
      options: buildSelectOptions(COMPANY_SIZE_OPTIONS, companyForm.quyMo),
    },
    {
      id: "company-quocGia",
      label: "Quốc gia",
      key: "quocGia",
      options: buildSelectOptions(COUNTRY_OPTIONS, companyForm.quocGia),
    },
    {
      id: "company-thoiGianLamViec",
      label: "Thời gian làm việc",
      key: "thoiGianLamViec",
      options: buildSelectOptions(WORKING_TIME_OPTIONS, companyForm.thoiGianLamViec),
    },
    {
      id: "company-chinhSachOT",
      label: "Làm việc ngoài giờ (OT)",
      key: "chinhSachOT",
      options: buildSelectOptions(OT_POLICY_OPTIONS, companyForm.chinhSachOT),
    },
    {
      id: "company-thanhPho",
      label: "Thành phố trụ sở chính",
      key: "thanhPho",
      options: buildSelectOptions(CITY_OPTIONS, companyForm.thanhPho),
    },
  ];

  return (
    <>
      <RichTextSectionEditor
        id="company-moTa"
        title="Giới thiệu công ty"
        label="Tóm tắt tiểu sử & Năng lực doanh nghiệp"
        value={companyForm.moTa || ""}
        onChange={(nextValue) =>
          setCompanyForm((prev) => ({ ...prev, moTa: nextValue }))
        }
        placeholder="Nhập giới thiệu về công ty, sản phẩm chủ lực, định hướng phát triển..."
        rows={6}
        icon={<Building2 size={17} className="text-primary shrink-0" />}
        footerSlot={
          <div className="pt-2 border-t border-border-default flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-text-secondary font-medium">
              <Images size={14} className="text-primary" />
              Đang gắn{" "}
              <strong className="text-text-primary tabular-nums">
                {introImagesCount}/8
              </strong>{" "}
              ảnh không gian cho section Giới thiệu công ty
            </span>
            <button
              type="button"
              onClick={onGoToMediaTab}
              className="text-primary font-semibold hover:underline"
            >
              Quản lý ảnh Giới thiệu →
            </button>
          </div>
        }
      />

      <div className="bg-surface-card rounded-2xl border border-border-default p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-border-default pb-3.5">
          <h3 className="flex-1 min-w-0 border-l-4 border-primary pl-3.5 pr-5 py-1 rounded-r-lg bg-linear-to-r from-primary-light via-primary-light/35 to-transparent font-bold text-text-primary text-base flex items-center gap-2">
            <Briefcase size={17} className="text-primary shrink-0" />
            <span>Lĩnh vực hoạt động trọng tâm</span>
          </h3>
          <span className="text-xs text-text-muted tabular-nums">
            {sectorsLength}/150 ký tự
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {sectors.length === 0 ? (
            <p className="text-xs text-text-muted italic">
              Chưa có lĩnh vực nào. Hãy thêm ít nhất 1 lĩnh vực hoạt động của
              công ty.
            </p>
          ) : (
            sectors.map((tag, idx) => (
              <span
                key={`${tag}-${idx}`}
                className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary-light text-primary border border-primary-subtle rounded-lg text-xs md:text-sm font-medium"
              >
                <span>{tag}</span>
                <button
                  type="button"
                  onClick={() => setSectors(sectors.filter((_, i) => i !== idx))}
                  className="text-primary hover:text-danger transition"
                  aria-label={`Xóa ${tag}`}
                >
                  <X size={14} />
                </button>
              </span>
            ))
          )}
        </div>

        <div className="flex items-center gap-2 pt-2">
          <input
            type="text"
            value={newSectorInput}
            onChange={(e) => setNewSectorInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onAddSector();
              }
            }}
            placeholder="Thêm lĩnh vực (Ví dụ: FinTech, Cloud, AI...)"
            className="flex-1 px-4 py-2 border border-border-default rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
          />
          <button
            type="button"
            onClick={onAddSector}
            className="px-4 py-2 bg-surface-muted hover:bg-surface-subtle text-text-secondary rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 transition"
          >
            <Plus size={16} /> Thêm
          </button>
        </div>
      </div>

      <div className="bg-surface-card rounded-2xl border border-border-default p-6 shadow-2xs space-y-4">
        <div className="border-b border-dashed border-border-default pb-3.5">
          <h3 className="border-l-4 border-primary pl-3.5 pr-5 py-1 rounded-r-lg bg-linear-to-r from-primary-light via-primary-light/35 to-transparent font-bold text-text-primary text-base">
            Thông tin chung &amp; Vận hành (Hiển thị 1 dòng chuẩn hóa)
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="company-tenCongTy"
              className="block text-xs font-semibold text-text-secondary mb-1.5"
            >
              Tên công ty <span className="text-danger">*</span>
            </label>
            <input
              id="company-tenCongTy"
              type="text"
              value={companyForm.tenCongTy || ""}
              onChange={(e) =>
                setCompanyForm((prev) => ({ ...prev, tenCongTy: e.target.value }))
              }
              className="w-full px-3.5 py-2 border border-border-default rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          <div>
            <label
              htmlFor="company-tenPhapLy"
              className="block text-xs font-semibold text-text-secondary mb-1.5"
            >
              Tên pháp lý / Mã doanh nghiệp
            </label>
            <input
              id="company-tenPhapLy"
              type="text"
              value={companyForm.tenPhapLy || ""}
              onChange={(e) =>
                setCompanyForm((prev) => ({ ...prev, tenPhapLy: e.target.value }))
              }
              placeholder="Công ty Cổ phần..."
              className="w-full px-3.5 py-2 border border-border-default rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          {selectFields.map((field) => (
            <div key={field.id}>
              <label
                htmlFor={field.id}
                className="block text-xs font-semibold text-text-secondary mb-1.5"
              >
                {field.label}
              </label>
              <select
                id={field.id}
                value={(companyForm[field.key] as string) || ""}
                onChange={(e) =>
                  setCompanyForm((prev) => ({
                    ...prev,
                    [field.key]: e.target.value,
                  }))
                }
                className="w-full px-3.5 py-2 border border-border-default rounded-lg text-sm text-text-primary bg-surface-card focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                {field.options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          ))}

          <div>
            <label
              htmlFor="company-website"
              className="block text-xs font-semibold text-text-secondary mb-1.5"
            >
              Website chính thức
            </label>
            <input
              id="company-website"
              type="url"
              value={companyForm.website || ""}
              onChange={(e) =>
                setCompanyForm((prev) => ({ ...prev, website: e.target.value }))
              }
              placeholder="https://example.com"
              className="w-full px-3.5 py-2 border border-border-default rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          <div>
            <label
              htmlFor="company-diaChi"
              className="block text-xs font-semibold text-text-secondary mb-1.5"
            >
              Địa chỉ trụ sở chính
            </label>
            <input
              id="company-diaChi"
              type="text"
              value={companyForm.diaChi || ""}
              onChange={(e) =>
                setCompanyForm((prev) => ({ ...prev, diaChi: e.target.value }))
              }
              placeholder="Số nhà, đường, quận/huyện..."
              className="w-full px-3.5 py-2 border border-border-default rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>
        </div>
      </div>
    </>
  );
}

