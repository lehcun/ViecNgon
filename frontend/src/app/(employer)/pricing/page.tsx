"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { Zap, ShoppingBag, Lock, X, Loader2, ShieldCheck } from "lucide-react";
import { usePackages } from "@/hooks/recruiter/usePackages";
import { useRecruiterProfile } from "@/hooks/recruiter/useRecruiterProfile";
import { PackageResponse } from "@viecngon/types";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";
import PricingPackageCard from "@/components/pricing/PricingPackageCard";
import { API_BASE_URL } from "@/lib/env";
import { packageKeys } from "@/queries/queryKeys";

export default function EmployerPricingPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { packages, isLoading, isError, refetch } = usePackages();
  const { recruiterProfile } = useRecruiterProfile();
  const isRecruiterOnly = recruiterProfile?.companyRole === "RECRUITER";

  const [loadingPackageId, setLoadingPackageId] = useState<string | null>(null);
  const [pendingPackage, setPendingPackage] = useState<PackageResponse | null>(
    null,
  );

  const purchaseMutation = useMutation({
    mutationFn: async (maGoi: string) => {
      const res = await fetch(`${API_BASE_URL}/campaigns/purchase`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ maGoi }),
        credentials: "include",
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || "Thanh toán không thành công");
      }

      return res.json();
    },
    onSuccess: () => {
      toast.success("Thanh toán và kích hoạt gói dịch vụ thành công!");
      setPendingPackage(null);
      void queryClient.invalidateQueries({ queryKey: packageKeys.myCampaigns() });
      void queryClient.invalidateQueries({ queryKey: packageKeys.quota() });
      router.push("/campaigns");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Có lỗi xảy ra khi thực hiện giao dịch");
    },
    onSettled: () => {
      setLoadingPackageId(null);
    },
  });

  const handlePurchase = (pkg: PackageResponse) => {
    setPendingPackage(pkg);
  };

  const handleConfirmPurchase = () => {
    if (!pendingPackage || loadingPackageId) return;
    setLoadingPackageId(pendingPackage.maGoi);
    purchaseMutation.mutate(pendingPackage.maGoi);
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto p-6 md:p-8 pb-12 space-y-8">
        <div className="space-y-2 animate-pulse">
          <div className="h-7 w-72 bg-surface-subtle rounded-lg" />
          <div className="h-4 w-96 bg-surface-muted rounded" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-0 pt-6">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className={`border border-border-default p-6 space-y-5 animate-pulse h-120 ${
                idx % 2 === 0 ? "bg-surface-muted/65" : "bg-surface-card"
              } ${idx === 0 ? "lg:rounded-l-2xl" : ""} ${idx === 3 ? "lg:rounded-r-2xl" : ""} ${idx > 0 ? "lg:-ml-px" : ""}`}
            >
              <div className="h-6 w-2/3 bg-surface-subtle rounded" />
              <div className="h-4 w-full bg-surface-muted rounded" />
              <div className="h-8 w-1/2 bg-surface-subtle rounded mt-4" />
              <div className="h-10 w-full bg-surface-subtle rounded-lg" />
              <div className="space-y-2.5 pt-4 border-t border-border-default">
                <div className="h-3.5 w-full bg-surface-muted rounded" />
                <div className="h-3.5 w-5/6 bg-surface-muted rounded" />
                <div className="h-3.5 w-4/5 bg-surface-muted rounded" />
                <div className="h-3.5 w-3/4 bg-surface-muted rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const gridColsClass =
    packages.length >= 5
      ? "lg:grid-cols-3 xl:grid-cols-5"
      : packages.length === 3
        ? "lg:grid-cols-3"
        : "lg:grid-cols-4";

  return (
    <div className="max-w-7xl mx-auto p-6 md:p-8 pb-12">
      {/* Header Page */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-semibold bg-primary-light text-primary border border-primary/20 mb-2">
            <Zap size={12} /> Giải pháp Tuyển dụng ViecNgon
          </span>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            Bảng giá Gói Tuyển dụng &amp; Quảng cáo
          </h1>
          <p className="mt-1 text-sm text-text-muted max-w-2xl">
            Lựa chọn gói dịch vụ phù hợp để tăng độ phủ tin tuyển dụng, ưu tiên thứ hạng hiển thị và tiếp cận kỹ sư IT chất lượng cao.
          </p>
        </div>
      </div>

      {isRecruiterOnly && (
        <div className="max-w-7xl mx-auto mb-6 p-4 rounded-xl bg-warning-soft border border-warning-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Lock size={18} className="text-warning-text shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-warning-text leading-relaxed">
              <strong>Chỉ Quản trị viên công ty (Owner)</strong> mới có quyền thanh toán và mua gói dịch vụ mới. Bạn vẫn có thể sử dụng chung lượt đăng tin từ các gói đang hoạt động của công ty.
            </p>
          </div>
          <Link
            href="/employer-permissions"
            className="shrink-0 text-xs font-semibold text-primary hover:underline"
          >
            Xem phân quyền HR →
          </Link>
        </div>
      )}

      {isError ? (
        <div className="max-w-xl mx-auto bg-surface-card border border-border-default rounded-xl p-6">
          <ErrorState
            title="Không thể tải bảng giá dịch vụ"
            message="Vui lòng kiểm tra kết nối máy chủ và thử lại."
            onRetry={() => void refetch()}
          />
        </div>
      ) : packages.length === 0 ? (
        <div className="max-w-xl mx-auto bg-surface-card border border-border-default rounded-xl p-6">
          <EmptyState
            icon={<ShoppingBag size={28} />}
            title="Chưa có gói dịch vụ nào"
            description="Hiện tại hệ thống chưa mở bán gói quảng cáo. Vui lòng quay lại sau."
          />
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 md:grid-cols-2 ${gridColsClass} gap-6 lg:gap-0 items-stretch pt-8`}
        >
          {packages.map((pkg, idx) => (
            <PricingPackageCard
              key={pkg.maGoi}
              pkg={pkg}
              index={idx}
              totalCount={packages.length}
              isPurchasing={loadingPackageId === pkg.maGoi}
              disabled={!!loadingPackageId || isRecruiterOnly}
              onPurchase={handlePurchase}
            />
          ))}
        </div>
      )}

      {pendingPackage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Xác nhận đơn hàng gói dịch vụ"
        >
          <div className="bg-surface-card w-full max-w-lg rounded-2xl border border-border-default shadow-lg p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-text-primary">
                  Xác nhận kích hoạt gói dịch vụ
                </h2>
                <p className="text-xs text-text-muted mt-0.5">
                  Kiểm tra lại thông tin gói trước khi xác nhận đơn hàng
                </p>
              </div>
              <button
                type="button"
                aria-label="Đóng hộp thoại xác nhận"
                disabled={Boolean(loadingPackageId)}
                onClick={() => setPendingPackage(null)}
                className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-muted transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="rounded-xl bg-surface-page border border-border-default p-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-text-muted">Tên gói dịch vụ</span>
                <strong className="text-text-primary">{pendingPackage.tieuDe}</strong>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-text-muted">Số lượt đăng tin</span>
                <strong className="text-text-primary tabular-nums">
                  {pendingPackage.soLuotDangTin} lượt
                </strong>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-text-muted">Thời hạn hiệu lực</span>
                <strong className="text-text-primary tabular-nums">
                  {pendingPackage.thoiGianHieuLuc} ngày
                </strong>
              </div>
              <div className="pt-2.5 border-t border-border-default flex items-center justify-between gap-2">
                <span className="font-semibold text-text-primary">Tổng thanh toán</span>
                <span className="text-lg font-bold text-primary tabular-nums">
                  {pendingPackage.gia.toLocaleString("vi-VN")} VNĐ
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-primary-light/70 border border-primary-subtle p-3.5 flex items-start gap-2.5 text-xs text-text-secondary">
              <ShieldCheck size={16} className="text-primary shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong>Phương thức thanh toán:</strong> Thanh toán thử nghiệm (sắp tích hợp chuyển khoản VietQR tự động đối soát).
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                disabled={Boolean(loadingPackageId)}
                onClick={() => setPendingPackage(null)}
                className="h-10 px-4 rounded-lg border border-border-default bg-surface-card hover:bg-surface-muted text-sm font-semibold text-text-secondary transition-colors cursor-pointer disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={Boolean(loadingPackageId)}
                onClick={handleConfirmPurchase}
                className="h-10 px-5 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                {loadingPackageId && <Loader2 size={15} className="animate-spin" />}
                <span>
                  {loadingPackageId ? "Đang xử lý..." : "Xác nhận thanh toán"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
