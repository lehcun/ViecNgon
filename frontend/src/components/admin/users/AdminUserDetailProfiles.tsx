"use client";

import Link from "next/link";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  MapPin,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type { AdminUserDetailResponse } from "@viecngon/types";

interface AdminUserDetailProfilesProps {
  candidateProfile?: AdminUserDetailResponse["candidateProfile"];
  recruiterProfile?: AdminUserDetailResponse["recruiterProfile"];
}

export default function AdminUserDetailProfiles({
  candidateProfile,
  recruiterProfile,
}: AdminUserDetailProfilesProps) {
  return (
    <>
      {candidateProfile && (
        <div className="bg-surface-card border border-border-default rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-text-muted">
            <Briefcase size={14} className="text-primary" />
            <span>Hồ sơ Ứng viên</span>
          </div>
          <div className="space-y-1.5 text-sm text-text-secondary">
            <p>
              <span className="text-text-muted">Chuyên môn:</span>{" "}
              <strong className="text-text-primary">
                {candidateProfile.chuyenMon || "Chưa cập nhật"}
              </strong>
            </p>
            <p className="flex items-center gap-1.5">
              <MapPin size={14} className="text-text-muted shrink-0" />
              <span>
                {candidateProfile.diaChi || "Chưa cập nhật địa chỉ"}
              </span>
            </p>
            <p>
              <span className="text-text-muted">Kinh nghiệm:</span>{" "}
              {candidateProfile.soNamKinhNghiem !== null
                ? `${candidateProfile.soNamKinhNghiem} năm`
                : "Chưa cập nhật"}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <span className="text-text-muted">Trạng thái CV:</span>
                {candidateProfile.cvUrl ? (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-success-soft text-success-text border border-success-border">
                    Đã tải CV PDF
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-surface-muted text-text-muted border border-border-default">
                    Chưa có CV
                  </span>
                )}
              </div>
              {candidateProfile.cvUrl && (
                <a
                  href={candidateProfile.cvUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  Xem CV kiểm duyệt
                  <ExternalLink size={12} />
                </a>
              )}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 pt-2">
            <div className="bg-surface-page rounded-lg p-2.5 text-center border border-border-default">
              <p className="text-lg font-bold text-text-primary tabular-nums">
                {candidateProfile.applicationsCount}
              </p>
              <p className="text-[11px] text-text-muted">Đơn ứng tuyển</p>
            </div>
            <div className="bg-surface-page rounded-lg p-2.5 text-center border border-border-default">
              <p className="text-lg font-bold text-text-primary tabular-nums">
                {candidateProfile.savedJobsCount}
              </p>
              <p className="text-[11px] text-text-muted">Việc đã lưu</p>
            </div>
            <div className="bg-surface-page rounded-lg p-2.5 text-center border border-border-default">
              <p className="text-lg font-bold text-text-primary tabular-nums">
                {candidateProfile.skillsCount}
              </p>
              <p className="text-[11px] text-text-muted">Kỹ năng</p>
            </div>
          </div>
        </div>
      )}

      {recruiterProfile && (
        <div className="bg-surface-card border border-border-default rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-text-muted">
            <Building2 size={14} className="text-primary" />
            <span>Thông tin Doanh nghiệp</span>
          </div>
          <div className="space-y-1.5 text-sm text-text-secondary">
            <div className="flex items-center justify-between gap-2">
              <Link
                href={`/company/${recruiterProfile.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-text-primary hover:text-primary transition-colors"
              >
                <span>{recruiterProfile.tenCongTy}</span>
                <ExternalLink size={13} className="shrink-0 text-primary" />
              </Link>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-primary-light text-primary border border-primary-subtle">
                {recruiterProfile.vaiTroTrongCongTy}
              </span>
            </div>
            <p>
              <span className="text-text-muted">Chức vụ:</span>{" "}
              {recruiterProfile.chucVu || recruiterProfile.vaiTroTrongCongTy}
            </p>
            {recruiterProfile.soDienThoai && (
              <p>
                <span className="text-text-muted">SĐT liên hệ HR:</span>{" "}
                {recruiterProfile.soDienThoai}
              </p>
            )}
            <p>
              <span className="text-text-muted">Khu vực:</span>{" "}
              {recruiterProfile.thanhPho || "Chưa cập nhật"}
              {recruiterProfile.diaChi ? ` · ${recruiterProfile.diaChi}` : ""}
            </p>
            {recruiterProfile.website && (
              <p className="truncate">
                <span className="text-text-muted">Website:</span>{" "}
                <a
                  href={recruiterProfile.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  {recruiterProfile.website}
                </a>
              </p>
            )}
            {(recruiterProfile.moHinhCongTy || recruiterProfile.quyMo) && (
              <p>
                <span className="text-text-muted">Mô hình / Quy mô:</span>{" "}
                {[recruiterProfile.moHinhCongTy, recruiterProfile.quyMo]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
            <p className="flex items-center gap-1.5">
              <FileText size={14} className="text-text-muted" />
              <span>
                Tổng tin tuyển dụng:{" "}
                <strong className="text-text-primary">
                  {recruiterProfile.jobsCount}
                </strong>
              </span>
            </p>
            <div className="mt-2 pt-2.5 border-t border-border-subtle space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                  Xác thực doanh nghiệp (KYB)
                </span>
                {recruiterProfile.trangThaiXacThuc === "DA_XAC_THUC" ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-success-soft text-success-text border border-success-border">
                    <ShieldCheck size={12} />
                    Đã xác thực
                  </span>
                ) : recruiterProfile.trangThaiXacThuc === "TU_CHOI" ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-danger-soft text-danger-text border border-danger-border">
                    <ShieldAlert size={12} />
                    Từ chối KYB
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-warning-light text-warning-text border border-warning-border">
                    <Clock size={12} />
                    Chờ duyệt KYB
                  </span>
                )}
              </div>
              <p>
                <span className="text-text-muted">Mã số thuế (MST):</span>{" "}
                <strong className="text-text-primary tabular-nums">
                  {recruiterProfile.maSoThue || "Chưa cung cấp"}
                </strong>
              </p>
              {recruiterProfile.giayPhepKdUrl ? (
                <a
                  href={recruiterProfile.giayPhepKdUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                >
                  <CheckCircle2 size={13} />
                  Xem Giấy phép kinh doanh (GPKD)
                  <ExternalLink size={12} />
                </a>
              ) : (
                <p className="text-xs text-text-muted">
                  Chưa tải lên Giấy phép kinh doanh
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
