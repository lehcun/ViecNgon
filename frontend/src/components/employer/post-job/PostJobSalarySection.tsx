"use client";

import React from "react";
import { Calendar, DollarSign } from "lucide-react";
import {
  FieldError,
  getFieldA11yProps,
  getInputClassName,
} from "@/components/ui/FormField";
import type { JobFormState } from "@viecngon/types";
import { getTodayLocalDateString } from "@/lib/formatters";

interface PostJobSalarySectionProps {
  formData: JobFormState;
  errors: Partial<Record<keyof JobFormState, string>>;
  onInputChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => void;
  onFieldBlur: <K extends keyof JobFormState>(
    field: K,
    value: JobFormState[K],
    all: JobFormState,
  ) => void;
}

export default function PostJobSalarySection({
  formData,
  errors,
  onInputChange,
  onFieldBlur,
}: PostJobSalarySectionProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8">
      <h2 className="text-lg font-bold text-slate-800 mb-6 pb-2 border-b border-slate-100">
        Kinh nghiệm & Quyền lợi tài chính
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label
            htmlFor="post-yeuCauKinhNghiem"
            className="block text-sm font-semibold text-slate-700 mb-1"
          >
            Kinh nghiệm yêu cầu <span className="text-danger">*</span>
          </label>
          <select
            id="post-yeuCauKinhNghiem"
            name="yeuCauKinhNghiem"
            value={formData.yeuCauKinhNghiem}
            onChange={onInputChange}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg outline-none focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all cursor-pointer text-sm"
          >
            <option value="0">Không yêu cầu kinh nghiệm</option>
            <option value="1">Dưới 1 năm kinh nghiệm</option>
            <option value="2">1 - 2 năm kinh nghiệm</option>
            <option value="3">3 - 5 năm kinh nghiệm</option>
            <option value="5">Trên 5 năm kinh nghiệm</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="ngayHetHan"
            className="block text-sm font-semibold text-slate-700 mb-1"
          >
            Hạn chót nộp hồ sơ <span className="text-danger">*</span>
          </label>
          <div className="relative">
            <Calendar
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              size={18}
            />
            <input
              id="ngayHetHan"
              type="date"
              name="ngayHetHan"
              min={getTodayLocalDateString()}
              value={formData.ngayHetHan}
              onChange={onInputChange}
              onBlur={() =>
                onFieldBlur("ngayHetHan", formData.ngayHetHan, formData)
              }
              className={getInputClassName({
                hasError: Boolean(errors.ngayHetHan),
                className: "h-10.5 pl-10 pr-4 cursor-pointer",
              })}
              {...getFieldA11yProps("ngayHetHan", errors.ngayHetHan)}
            />
          </div>
          <FieldError id="ngayHetHan-error" message={errors.ngayHetHan} />
        </div>

        <div className="md:col-span-2">
          <span className="block text-sm font-semibold text-slate-700 mb-1">
            Mức lương (VNĐ) <span className="text-danger">*</span>
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-start gap-3">
            <div>
              <div className="relative">
                <DollarSign
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  size={18}
                />
                <input
                  id="mucLuongToiThieu"
                  type="number"
                  name="mucLuongToiThieu"
                  value={formData.mucLuongToiThieu}
                  onChange={onInputChange}
                  onBlur={() =>
                    onFieldBlur(
                      "mucLuongToiThieu",
                      formData.mucLuongToiThieu,
                      formData,
                    )
                  }
                  disabled={formData.negotiable}
                  placeholder="Mức lương tối thiểu (VD: 15000000)"
                  className={getInputClassName({
                    hasError: Boolean(errors.mucLuongToiThieu),
                    className:
                      "h-10.5 pl-10 pr-4 disabled:opacity-50 disabled:cursor-not-allowed",
                  })}
                  {...getFieldA11yProps(
                    "mucLuongToiThieu",
                    errors.mucLuongToiThieu,
                  )}
                />
              </div>
              <FieldError
                id="mucLuongToiThieu-error"
                message={errors.mucLuongToiThieu}
              />
            </div>
            <span className="hidden sm:inline-block pt-2.5 text-slate-400 font-semibold text-center">
              -
            </span>
            <div>
              <div className="relative">
                <DollarSign
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  size={18}
                />
                <input
                  id="mucLuongToiDa"
                  type="number"
                  name="mucLuongToiDa"
                  value={formData.mucLuongToiDa}
                  onChange={onInputChange}
                  onBlur={() =>
                    onFieldBlur(
                      "mucLuongToiDa",
                      formData.mucLuongToiDa,
                      formData,
                    )
                  }
                  disabled={formData.negotiable}
                  placeholder="Mức lương tối đa (VD: 30000000)"
                  className={getInputClassName({
                    hasError: Boolean(errors.mucLuongToiDa),
                    className:
                      "h-10.5 pl-10 pr-4 disabled:opacity-50 disabled:cursor-not-allowed",
                  })}
                  {...getFieldA11yProps("mucLuongToiDa", errors.mucLuongToiDa)}
                />
              </div>
              <FieldError
                id="mucLuongToiDa-error"
                message={errors.mucLuongToiDa}
              />
            </div>
          </div>
          <div className="flex items-center gap-2 mt-2.5">
            <input
              type="checkbox"
              id="negotiable"
              name="negotiable"
              checked={formData.negotiable}
              onChange={onInputChange}
              className="w-4 h-4 text-primary rounded border-slate-300 focus:ring-primary cursor-pointer"
            />
            <label
              htmlFor="negotiable"
              className="text-sm text-slate-600 cursor-pointer select-none"
            >
              Mức lương thỏa thuận (Thương lượng trực tiếp trong quá trình phỏng
              vấn)
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
