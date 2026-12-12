"use client";

import React, { useState } from "react";
import {
  Building2,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Loader2,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  X,
} from "lucide-react";
import type { AdminCompanyPostItem } from "@viecngon/types";
import { useAdminCompanyDetail } from "@/hooks/admin/useAdminCompanies";
import { toSafeHttpUrl } from "@/lib/formatters";
import { COMPANY_KYB_META, formatCompanyDate } from "./adminCompaniesMeta";

interface AdminCompanyDetailDrawerProps {
  companyId: string | null;
  onClose: () => void;
  onApproveKyb: (companyId: string) => void;
  onRequestRejectKyb: (companyId: string, name: string) => void;
  onRequestRevokeKyb: (companyId: string, name: string) => void;
  onRequestSuspend: (companyId: string, name: string) => void;
  onUnsuspend: (companyId: string) => void;
  onRequestHidePost: (companyId: string, post: AdminCompanyPostItem) => void;
  onShowPost: (companyId: string, post: AdminCompanyPostItem) => void;
  isSubmitting: boolean;
}

export default function AdminCompanyDetailDrawer({
  companyId,
  onClose,
  onApproveKyb,
  onRequestRejectKyb,
  onRequestRevokeKyb,
  onRequestSuspend,
  onUnsuspend,
  onRequestHidePost,
  onShowPost,
  isSubmitting,
}: AdminCompanyDetailDrawerProps) {
  const [activeTab, setActiveTab] = useState<"kyb" | "posts">("kyb");
  const { data: company, isLoading, isError, refetch } =
    useAdminCompanyDetail(companyId);

  if (!companyId) return null;

  const kybMeta = company
    ? (COMPANY_KYB_META[company.trangThaiXacThuc] ?? {
        label: company.trangThaiXacThuc,
        badgeClass:
          "bg-surface-muted text-text-secondary border border-border-default",
        dotClass: "bg-text-muted",
      })
    : null;
  const safeLicenseUrl = toSafeHttpUrl(company?.giayPhepKdUrl);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Chi tiết doanh nghiệp & KYB"
    >
      <div
        className="fixed inset-0"
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-2xl bg-surface-card h-full shadow-2xl border-l border-border-default flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-border-default flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary-light text-primary flex items-center justify-center shrink-0">
              <Building2 size={20} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-text-primary truncate">
                {company?.tenCongTy || "Đang tải hồ sơ doanh nghiệp..."}
              </h2>
              <p className="text-xs text-text-muted truncate">
                {company?.tenPhapLy || company?.slug || "Hồ sơ KYB & Bài viết"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng ngăn chi tiết"
            className="p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-muted"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-6 pt-3 border-b border-border-default flex gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("kyb")}
            className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors ${
              activeTab === "kyb"
                ? "border-primary text-primary"
                : "border-transparent text-text-muted hover:text-text-primary"
            }`}
          >
            Hồ sơ KYB &amp; Pháp lý
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("posts")}
            className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors ${
              activeTab === "posts"
                ? "border-primary text-primary"
                : "border-transparent text-text-muted hover:text-text-primary"
            }`}
          >
            Kiểm duyệt bài viết ({company?.baiViets.length ?? 0})
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {isLoading ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-24 rounded-xl bg-surface-muted" />
              <div className="h-36 rounded-xl bg-surface-subtle" />
              <div className="h-28 rounded-xl bg-surface-muted" />
            </div>
          ) : isError || !company ? (
            <div className="text-center py-12">
              <p className="text-sm font-medium text-danger-text">
                Không thể tải hồ sơ chi tiết doanh nghiệp.
              </p>
              <button
                type="button"
                onClick={() => void refetch()}
                className="mt-3 px-4 py-2 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary-hover transition-colors cursor-pointer"
              >
                Thử lại
              </button>
            </div>
          ) : activeTab === "kyb" ? (
            <>
              <div className="rounded-xl border border-border-default bg-surface-page p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-text-muted uppercase">
                    Trạng thái xác thực hiện tại
                  </span>
                  {kybMeta && (
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${kybMeta.badgeClass}`}
                    >
                      {kybMeta.label}
                    </span>
                  )}
                </div>

                {company.lyDoTuChoiKyb && (
                  <p className="text-xs text-danger-text bg-danger-soft border border-danger-border rounded-lg p-2.5">
                    <strong>Lý do từ chối / gỡ xác thực:</strong>{" "}
                    {company.lyDoTuChoiKyb}
                  </p>
                )}

                {company.lyDoDinhChi && (
                  <p className="text-xs text-danger-text bg-danger-soft border border-danger-border rounded-lg p-2.5">
                    <strong>Lý do đình chỉ:</strong> {company.lyDoDinhChi} (
                    {formatCompanyDate(company.ngayDinhChi)})
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                  <div>
                    <p className="text-text-muted">Tên pháp lý</p>
                    <p className="font-semibold text-text-primary mt-0.5">
                      {company.tenPhapLy || "Chưa khai báo"}
                    </p>
                  </div>
                  <div>
                    <p className="text-text-muted">Mã số thuế (MST)</p>
                    <p className="font-mono font-semibold text-text-primary mt-0.5">
                      {company.maSoThue || "Chưa cung cấp"}
                    </p>
                  </div>
                  <div>
                    <p className="text-text-muted">Chủ sở hữu (Owner HR)</p>
                    <p className="font-semibold text-text-primary mt-0.5">
                      {company.ownerName || "—"} ({company.ownerEmail || "—"})
                    </p>
                  </div>
                  <div>
                    <p className="text-text-muted">Giấy phép kinh doanh</p>
                    {safeLicenseUrl ? (
                      <a
                        href={safeLicenseUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-primary font-semibold hover:underline mt-0.5"
                      >
                        <FileText size={13} />
                        Mở tài liệu GPKD
                        <ExternalLink size={12} />
                      </a>
                    ) : company.giayPhepKdUrl ? (
                      <p className="text-warning-text font-medium mt-0.5">
                        Đường dẫn GPKD không hợp lệ
                      </p>
                    ) : (
                      <p className="text-warning-text font-medium mt-0.5">
                        Chưa tải lên GPKD
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border-default p-4 space-y-2.5 text-xs">
                <p className="font-semibold text-text-primary text-sm">
                  Thông tin doanh nghiệp công khai
                </p>
                <div className="flex items-center gap-2 text-text-secondary">
                  <MapPin size={14} className="text-text-muted shrink-0" />
                  <span>
                    {company.diaChi || "Chưa cập nhật địa chỉ"}
                    {company.thanhPho ? `, ${company.thanhPho}` : ""}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-text-secondary">
                  <Globe size={14} className="text-text-muted shrink-0" />
                  <span>{company.website || "Chưa cập nhật website"}</span>
                </div>
                <div className="text-text-muted pt-1">
                  Mô hình: {company.moHinhCongTy || "—"} · Quy mô:{" "}
                  {company.quyMo || "—"} · Tin đang tuyển:{" "}
                  <strong className="text-text-primary">
                    {company.activeJobsCount}
                  </strong>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                {company.trangThaiXacThuc !== "BI_DINH_CHI" ? (
                  <>
                    {company.trangThaiXacThuc !== "DA_XAC_THUC" && (
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => onApproveKyb(company.maCongTy)}
                        className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-success text-white hover:opacity-90 text-xs font-semibold disabled:opacity-50"
                      >
                        {isSubmitting && (
                          <Loader2 size={14} className="animate-spin" />
                        )}
                        <ShieldCheck size={15} />
                        Duyệt KYB &amp; Cấp tick xanh
                      </button>
                    )}

                    {company.trangThaiXacThuc !== "DA_XAC_THUC" ? (
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() =>
                          onRequestRejectKyb(company.maCongTy, company.tenCongTy)
                        }
                        className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg border border-warning-border bg-warning-soft text-warning-text text-xs font-semibold"
                      >
                        Từ chối KYB
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() =>
                          onRequestRevokeKyb(company.maCongTy, company.tenCongTy)
                        }
                        className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg border border-warning-border bg-warning-soft text-warning-text text-xs font-semibold"
                      >
                        <ShieldOff size={14} />
                        Gỡ tick xanh
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        onRequestSuspend(company.maCongTy, company.tenCongTy)
                      }
                      className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-danger hover:bg-danger-hover text-white text-xs font-semibold"
                    >
                      <ShieldAlert size={15} />
                      Đình chỉ doanh nghiệp
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => onUnsuspend(company.maCongTy)}
                    className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold disabled:opacity-50"
                  >
                    <ShieldCheck size={15} />
                    Gỡ đình chỉ hoạt động
                  </button>
                )}
              </div>
            </>
          ) : company.baiViets.length === 0 ? (
            <div className="p-10 text-center text-sm text-text-muted border border-dashed border-border-default rounded-xl">
              Doanh nghiệp này chưa đăng bài viết nào.
            </div>
          ) : (
            <div className="space-y-3">
              {company.baiViets.map((post) => {
                const isHidden = post.trangThai === "DA_AN";
                return (
                  <div
                    key={post.maBaiViet}
                    className="rounded-xl border border-border-default p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-text-primary">
                          {post.tieuDe}
                        </p>
                        <p className="text-xs text-text-muted mt-0.5">
                          Đăng ngày {formatCompanyDate(post.ngayDang)} ·{" "}
                          <span
                            className={
                              isHidden
                                ? "text-danger-text font-semibold"
                                : "text-success-text font-semibold"
                            }
                          >
                            {isHidden ? "Đã ẩn bởi Admin" : "Đang hiển thị"}
                          </span>
                        </p>
                      </div>

                      {isHidden ? (
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => onShowPost(company.maCongTy, post)}
                          className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-border-default bg-surface-page hover:bg-surface-muted text-xs font-semibold text-text-primary shrink-0"
                        >
                          <Eye size={13} />
                          Hiện lại
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() =>
                            onRequestHidePost(company.maCongTy, post)
                          }
                          className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-danger-border bg-danger-soft text-danger-text text-xs font-semibold shrink-0"
                        >
                          <EyeOff size={13} />
                          Ẩn bài viết
                        </button>
                      )}
                    </div>

                    {post.lyDoAn && (
                      <p className="text-xs text-danger-text bg-danger-soft rounded-lg px-2.5 py-1.5">
                        Lý do ẩn: {post.lyDoAn}
                      </p>
                    )}

                    <p className="text-xs text-text-secondary line-clamp-3">
                      {post.noiDung.replace(/<[^>]+>/g, " ")}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
