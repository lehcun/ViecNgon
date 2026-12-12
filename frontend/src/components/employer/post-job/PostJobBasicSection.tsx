"use client";

import React from "react";
import Link from "next/link";
import { Award, Building2, Clock, Code2, Info, MapPin } from "lucide-react";
import {
  FieldError,
  getFieldA11yProps,
  getInputClassName,
} from "@/components/ui/FormField";
import type { JobFormState } from "@viecngon/types";

interface BranchOption {
  maChiNhanh: string;
  diaChi: string;
  thanhPho: string;
  laTruSoChinh?: boolean;
}

interface SkillOption {
  id: string;
  name: string;
}

interface PostJobBasicSectionProps {
  formData: JobFormState;
  errors: Partial<Record<keyof JobFormState, string>>;
  branches: BranchOption[];
  allSkill?: SkillOption[];
  isRemote: boolean;
  hasNoBranches: boolean;
  isProfileLoading: boolean;
  onInputChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => void;
  onFieldBlur: <K extends keyof JobFormState>(
    field: K,
    value: JobFormState[K],
    all: JobFormState,
  ) => void;
  onBranchSelect: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  onToggleSkill: (skillId: string) => void;
}

export default function PostJobBasicSection({
  formData,
  errors,
  branches,
  allSkill,
  isRemote,
  hasNoBranches,
  isProfileLoading,
  onInputChange,
  onFieldBlur,
  onBranchSelect,
  onToggleSkill,
}: PostJobBasicSectionProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8">
      <h2 className="text-lg font-bold text-slate-800 mb-6 pb-2 border-b border-slate-100 flex items-center justify-between">
        <span>Thông tin cơ bản</span>
        <span className="text-xs font-normal text-slate-400">
          Các trường có dấu <span className="text-danger">*</span> là bắt buộc
        </span>
      </h2>

      <div className="space-y-6">
        <div>
          <label
            htmlFor="tenCongViec"
            className="block text-sm font-semibold text-slate-700 mb-1"
          >
            Tiêu đề công việc <span className="text-danger">*</span>
          </label>
          <input
            id="tenCongViec"
            type="text"
            name="tenCongViec"
            value={formData.tenCongViec}
            onChange={onInputChange}
            onBlur={() =>
              onFieldBlur("tenCongViec", formData.tenCongViec, formData)
            }
            placeholder="VD: Senior ReactJS / Fullstack Developer"
            className={getInputClassName({
              hasError: Boolean(errors.tenCongViec),
              className: "h-10.5",
            })}
            {...getFieldA11yProps("tenCongViec", errors.tenCongViec)}
          />
          <FieldError id="tenCongViec-error" message={errors.tenCongViec} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label
              htmlFor="capBac"
              className="block text-sm font-semibold text-slate-700 mb-1"
            >
              Cấp bậc <span className="text-danger">*</span>
            </label>
            <div className="relative">
              <Award
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                size={18}
              />
              <select
                id="capBac"
                name="capBac"
                value={formData.capBac}
                onChange={onInputChange}
                onBlur={() => onFieldBlur("capBac", formData.capBac, formData)}
                className={getInputClassName({
                  hasError: Boolean(errors.capBac),
                  className: "h-10.5 pl-10 pr-4 appearance-none cursor-pointer",
                })}
                {...getFieldA11yProps("capBac", errors.capBac)}
              >
                <option value="" disabled>
                  Chọn cấp bậc
                </option>
                <option value="Intern">Thực tập sinh (Intern)</option>
                <option value="Fresher">Mới tốt nghiệp (Fresher)</option>
                <option value="Junior">Nhân viên (Junior)</option>
                <option value="Senior">Chuyên viên (Senior)</option>
                <option value="Lead">Trưởng nhóm (Lead / Manager)</option>
              </select>
            </div>
            <FieldError id="capBac-error" message={errors.capBac} />
          </div>

          <div>
            <label
              htmlFor="loaiHinh"
              className="block text-sm font-semibold text-slate-700 mb-1"
            >
              Loại hình làm việc <span className="text-danger">*</span>
            </label>
            <div className="relative">
              <Clock
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                size={18}
              />
              <select
                id="loaiHinh"
                name="loaiHinh"
                value={formData.loaiHinh}
                onChange={onInputChange}
                onBlur={() =>
                  onFieldBlur("loaiHinh", formData.loaiHinh, formData)
                }
                className={getInputClassName({
                  hasError: Boolean(errors.loaiHinh),
                  className: "h-10.5 pl-10 pr-4 appearance-none cursor-pointer",
                })}
                {...getFieldA11yProps("loaiHinh", errors.loaiHinh)}
              >
                <option value="" disabled>
                  Chọn loại hình
                </option>
                <option value="Fulltime">Toàn thời gian (Full-time)</option>
                <option value="Parttime">Bán thời gian (Part-time)</option>
                <option value="Freelance">Nghề tự do (Freelance)</option>
              </select>
            </div>
            <FieldError id="loaiHinh-error" message={errors.loaiHinh} />
          </div>

          <div>
            <label
              htmlFor="hinhThucLamViec"
              className="block text-sm font-semibold text-slate-700 mb-1"
            >
              Hình thức làm việc <span className="text-danger">*</span>
            </label>
            <div className="relative">
              <Building2
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                size={18}
              />
              <select
                id="hinhThucLamViec"
                name="hinhThucLamViec"
                value={formData.hinhThucLamViec}
                onChange={onInputChange}
                onBlur={() =>
                  onFieldBlur(
                    "hinhThucLamViec",
                    formData.hinhThucLamViec,
                    formData,
                  )
                }
                className={getInputClassName({
                  hasError: Boolean(errors.hinhThucLamViec),
                  className: "h-10.5 pl-10 pr-4 appearance-none cursor-pointer",
                })}
                {...getFieldA11yProps("hinhThucLamViec", errors.hinhThucLamViec)}
              >
                <option value="" disabled>
                  Chọn hình thức
                </option>
                <option value="TaiVanPhong">Tại văn phòng (In-office)</option>
                <option value="Remote">Làm việc từ xa (Remote)</option>
                <option value="Hybrid">Linh hoạt kết hợp (Hybrid)</option>
              </select>
            </div>
            <FieldError
              id="hinhThucLamViec-error"
              message={errors.hinhThucLamViec}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="post-maChiNhanh"
                className="block text-sm font-semibold text-slate-700"
              >
                Chi nhánh làm việc
              </label>
              {isRemote && (
                <span className="text-xs text-amber-600 font-medium">
                  Miễn chọn khi làm Remote
                </span>
              )}
            </div>
            <div className="relative">
              <MapPin
                className={`absolute left-3 top-1/2 -translate-y-1/2 ${
                  isRemote || hasNoBranches
                    ? "text-slate-300"
                    : "text-slate-400"
                }`}
                size={18}
              />
              <select
                id="post-maChiNhanh"
                name="maChiNhanh"
                value={formData.maChiNhanh}
                onChange={onBranchSelect}
                disabled={isRemote || hasNoBranches || isProfileLoading}
                className={`w-full pl-10 pr-4 py-2.5 border rounded-lg outline-none transition-all appearance-none text-sm ${
                  isRemote || hasNoBranches
                    ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
                    : "bg-slate-50 text-slate-700 border-slate-300 hover:border-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer"
                }`}
              >
                {isProfileLoading && (
                  <option value="">Đang tải danh sách chi nhánh...</option>
                )}
                {!isProfileLoading && isRemote && (
                  <option value="">
                    -- Không áp dụng cho hình thức Remote --
                  </option>
                )}
                {!isProfileLoading && !isRemote && hasNoBranches && (
                  <option value="">
                    -- Công ty chưa đăng ký chi nhánh nào --
                  </option>
                )}
                {!isProfileLoading && !isRemote && !hasNoBranches && (
                  <>
                    <option value="">
                      -- Chọn chi nhánh làm việc (Tùy chọn) --
                    </option>
                    {branches.map((branch) => (
                      <option key={branch.maChiNhanh} value={branch.maChiNhanh}>
                        {branch.diaChi} - {branch.thanhPho}{" "}
                        {branch.laTruSoChinh ? "(Trụ sở chính)" : ""}
                      </option>
                    ))}
                  </>
                )}
              </select>
            </div>
            {isRemote ? (
              <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
                <Info size={12} /> Việc làm từ xa không yêu cầu gắn liền với địa
                điểm chi nhánh cụ thể.
              </p>
            ) : hasNoBranches ? (
              <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                <Info size={12} /> Doanh nghiệp chưa tạo chi nhánh. Bạn có thể
                bổ sung trong mục{" "}
                <Link
                  href="/employer-company-profile"
                  className="text-primary underline font-medium hover:text-primary-hover"
                >
                  Hồ sơ công ty
                </Link>
                .
              </p>
            ) : null}
          </div>
        </div>

        <div>
          <label
            htmlFor="thanhPho"
            className="block text-sm font-semibold text-slate-700 mb-1"
          >
            Thành phố / Khu vực làm việc <span className="text-danger">*</span>
          </label>
          <div className="relative">
            <MapPin
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              size={18}
            />
            <input
              id="thanhPho"
              type="text"
              name="thanhPho"
              value={formData.thanhPho}
              onChange={onInputChange}
              onBlur={() =>
                onFieldBlur("thanhPho", formData.thanhPho, formData)
              }
              placeholder="VD: TP. Hồ Chí Minh, Hà Nội, Đà Nẵng, Toàn quốc..."
              className={getInputClassName({
                hasError: Boolean(errors.thanhPho),
                className: "h-10.5 pl-10 pr-4",
              })}
              {...getFieldA11yProps("thanhPho", errors.thanhPho)}
            />
          </div>
          <FieldError id="thanhPho-error" message={errors.thanhPho} />
        </div>

        <div className="pt-4 border-t border-slate-100" id="kyNangs">
          <label className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
            <Code2 size={18} className="text-primary" />
            Kỹ năng chuyên môn <span className="text-danger">*</span>
          </label>
          <div className="flex flex-wrap gap-2.5">
            {allSkill?.map((skill) => {
              const isSelected = formData.kyNangs.includes(skill.id);
              const chipStyle = isSelected
                ? "border-primary bg-primary/10 text-primary font-semibold shadow-xs"
                : errors.kyNangs
                  ? "border-danger/60 bg-danger-soft/20 text-slate-700 hover:border-danger"
                  : "border-slate-200 bg-white text-slate-600 hover:border-primary/50 hover:bg-slate-50";
              return (
                <label
                  key={skill.id}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full border cursor-pointer select-none transition-all duration-200 text-sm ${chipStyle}`}
                >
                  <input type="checkbox" className="sr-only" checked={isSelected} onChange={() => onToggleSkill(skill.id)} />
                  <span>{skill.name}</span>
                </label>
              );
            })}
          </div>
          <FieldError id="kyNangs-error" message={errors.kyNangs} />
        </div>
      </div>
    </div>
  );
}
