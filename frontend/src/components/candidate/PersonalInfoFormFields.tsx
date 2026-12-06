"use client";

import React from "react";
import { Calendar, ChevronDown } from "lucide-react";
import { FieldError, getFieldA11yProps } from "@/components/ui/FormField";

export interface PersonalInfoFormValues {
  userName: string;
  profession: string;
  yearsOfExperience: string;
  phoneNumber: string;
  dateOfBirth: string;
  gender: string;
  street: string;
  city: string;
  personalLink: string;
  avatarUrl: string;
}

interface PersonalInfoFormFieldsProps {
  formData: PersonalInfoFormValues;
  email: string;
  errors: Partial<Record<keyof PersonalInfoFormValues, string>>;
  onChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => void;
  onBlur: (field: keyof PersonalInfoFormValues) => void;
}

const boxClass = (hasError: boolean) =>
  `border rounded-lg px-4 py-2 transition-all bg-white ${
    hasError
      ? "border-danger bg-danger-soft/20 focus-within:border-danger focus-within:ring-2 focus-within:ring-danger/20"
      : "border-slate-300 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15"
  }`;

export default function PersonalInfoFormFields({
  formData,
  email,
  errors,
  onChange,
  onBlur,
}: PersonalInfoFormFieldsProps) {
  return (
    <div className="w-full md:w-3/4 flex flex-col gap-4">
      <div>
        <div className={boxClass(Boolean(errors.userName))}>
          <label
            htmlFor="userName"
            className="block text-[11px] text-slate-500 font-medium mb-0.5"
          >
            Họ và Tên <span className="text-danger">*</span>
          </label>
          <input
            id="userName"
            type="text"
            name="userName"
            value={formData.userName}
            onChange={onChange}
            onBlur={() => onBlur("userName")}
            className="w-full text-sm font-semibold text-slate-800 outline-none bg-transparent"
            {...getFieldA11yProps("userName", errors.userName)}
          />
        </div>
        <FieldError id="userName-error" message={errors.userName} />
      </div>

      <div>
        <div className={boxClass(Boolean(errors.profession))}>
          <label
            htmlFor="profession"
            className="block text-[11px] text-slate-500 font-medium mb-0.5"
          >
            Chức danh <span className="text-danger">*</span>
          </label>
          <input
            id="profession"
            type="text"
            name="profession"
            value={formData.profession}
            onChange={onChange}
            onBlur={() => onBlur("profession")}
            className="w-full text-sm font-semibold text-slate-800 outline-none bg-transparent"
            {...getFieldA11yProps("profession", errors.profession)}
          />
        </div>
        <FieldError id="profession-error" message={errors.profession} />
      </div>

      <div>
        <div className={boxClass(Boolean(errors.yearsOfExperience))}>
          <label
            htmlFor="yearsOfExperience"
            className="block text-[11px] text-slate-500 font-medium mb-0.5"
          >
            Số năm kinh nghiệm IT
          </label>
          <input
            id="yearsOfExperience"
            type="number"
            min={0}
            max={50}
            name="yearsOfExperience"
            value={formData.yearsOfExperience}
            onChange={onChange}
            onBlur={() => onBlur("yearsOfExperience")}
            placeholder="VD: 2"
            className="w-full text-sm font-semibold text-slate-800 outline-none bg-transparent"
            {...getFieldA11yProps("yearsOfExperience", errors.yearsOfExperience)}
          />
        </div>
        <FieldError
          id="yearsOfExperience-error"
          message={errors.yearsOfExperience}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="border border-slate-200 rounded-lg px-4 py-2 bg-slate-50 cursor-not-allowed">
          <label
            htmlFor="personal-info-email"
            className="block text-[11px] text-slate-500 font-medium mb-0.5"
          >
            Địa chỉ email (Không thể sửa)
          </label>
          <input
            id="personal-info-email"
            type="email"
            value={email}
            disabled
            className="w-full text-sm font-semibold text-slate-600 outline-none bg-transparent cursor-not-allowed"
          />
        </div>
        <div>
          <div className={boxClass(Boolean(errors.phoneNumber))}>
            <label
              htmlFor="phoneNumber"
              className="block text-[11px] text-slate-500 font-medium mb-0.5"
            >
              Số điện thoại <span className="text-danger">*</span>
            </label>
            <input
              id="phoneNumber"
              type="tel"
              name="phoneNumber"
              value={formData.phoneNumber}
              onChange={onChange}
              onBlur={() => onBlur("phoneNumber")}
              className="w-full text-sm font-semibold text-slate-800 outline-none bg-transparent"
              {...getFieldA11yProps("phoneNumber", errors.phoneNumber)}
            />
          </div>
          <FieldError id="phoneNumber-error" message={errors.phoneNumber} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <div className={`${boxClass(Boolean(errors.dateOfBirth))} relative`}>
            <label
              htmlFor="dateOfBirth"
              className="block text-[11px] text-slate-500 font-medium mb-0.5"
            >
              Ngày sinh <span className="text-danger">*</span>
            </label>
            <input
              id="dateOfBirth"
              type="date"
              name="dateOfBirth"
              value={formData.dateOfBirth}
              onChange={onChange}
              onBlur={() => onBlur("dateOfBirth")}
              className="w-full text-sm font-semibold text-slate-800 outline-none bg-transparent [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-0 [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer"
              {...getFieldA11yProps("dateOfBirth", errors.dateOfBirth)}
            />
            <Calendar
              size={18}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
          </div>
          <FieldError id="dateOfBirth-error" message={errors.dateOfBirth} />
        </div>

        <div className="border border-slate-300 rounded-lg px-4 py-2 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary transition-all bg-white relative">
          <label
            htmlFor="gender"
            className="block text-[11px] text-slate-500 font-medium mb-0.5"
          >
            Giới tính
          </label>
          <select
            id="gender"
            name="gender"
            value={formData.gender}
            onChange={onChange}
            className="w-full text-sm font-semibold text-slate-800 outline-none bg-transparent appearance-none cursor-pointer"
          >
            <option value="Nam">Nam</option>
            <option value="Nữ">Nữ</option>
            <option value="Khác">Khác</option>
          </select>
          <ChevronDown
            size={18}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <div className={`${boxClass(Boolean(errors.city))} relative`}>
            <label
              htmlFor="city"
              className="block text-[11px] text-slate-500 font-medium mb-0.5"
            >
              Tỉnh/Thành phố hiện tại <span className="text-danger">*</span>
            </label>
            <select
              id="city"
              name="city"
              value={formData.city}
              onChange={onChange}
              onBlur={() => onBlur("city")}
              className="w-full text-sm font-semibold text-slate-800 outline-none bg-transparent appearance-none cursor-pointer"
              {...getFieldA11yProps("city", errors.city)}
            >
              <option value="Đà Nẵng">Đà Nẵng</option>
              <option value="Hà Nội">Hà Nội</option>
              <option value="TP HCM">TP. Hồ Chí Minh</option>
            </select>
            <ChevronDown
              size={18}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
          </div>
          <FieldError id="city-error" message={errors.city} />
        </div>
        <div className="border border-slate-300 rounded-lg px-4 py-2 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary transition-all bg-white">
          <label
            htmlFor="street"
            className="block text-[11px] text-slate-500 font-medium mb-0.5"
          >
            Địa chỉ (Tên đường, quận/huyện,...)
          </label>
          <input
            id="street"
            type="text"
            name="street"
            value={formData.street}
            onChange={onChange}
            placeholder="VD: K546 Tôn Đản"
            className="w-full text-sm font-semibold text-slate-800 outline-none bg-transparent"
          />
        </div>
      </div>

      <div>
        <div className={boxClass(Boolean(errors.personalLink))}>
          <label
            htmlFor="personalLink"
            className="block text-[11px] text-slate-500 font-medium mb-0.5"
          >
            Link cá nhân (LinkedIn, GitHub, Portfolio...)
          </label>
          <input
            id="personalLink"
            type="url"
            name="personalLink"
            value={formData.personalLink}
            onChange={onChange}
            onBlur={() => onBlur("personalLink")}
            placeholder="https://linkedin.com/in/..."
            className="w-full text-sm font-semibold text-slate-800 outline-none bg-transparent"
            {...getFieldA11yProps("personalLink", errors.personalLink)}
          />
        </div>
        <FieldError id="personalLink-error" message={errors.personalLink} />
      </div>
    </div>
  );
}
