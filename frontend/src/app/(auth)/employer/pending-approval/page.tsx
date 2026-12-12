"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Building2,
  Clock,
  ExternalLink,
  FileUp,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import toast from "react-hot-toast";
import type { EmployerKybStatusResponse, User } from "@viecngon/types";
import LogoViecNgon from "@/components/LogoViecNgon";
import { EmailVerificationStepCard } from "@/components/employer/EmailVerificationStepCard";
import { ErrorState } from "@/components/ui/StateViews";
import { useUploadBusinessLicense } from "@/hooks/auth/useRegisterEmployer";
import { useLogout } from "@/hooks/auth/useLogout";
import {
  useEmployerKybStatus,
  useResubmitKyb,
} from "@/hooks/employer/useEmployerKyb";
import { useAuthStore } from "@/store/authStore";
import { API_BASE_URL } from "@/lib/env";

function ResubmitKybForm({ kyb }: { kyb: EmployerKybStatusResponse }) {
  const [taxCode, setTaxCode] = useState(kyb.taxCode ?? "");
  const [licenseUrl, setLicenseUrl] = useState(kyb.businessLicenseUrl ?? "");
  const [uploadedName, setUploadedName] = useState("");
  const { mutateAsync: uploadLicense, isPending: isUploading } =
    useUploadBusinessLicense();
  const { mutate: resubmitKyb, isPending: isSubmitting } = useResubmitKyb();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await uploadLicense(file);
      setLicenseUrl(res.url);
      setUploadedName(file.name);
      toast.success("Đã tải lên tệp Giấy phép kinh doanh mới.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Tải lên Giấy phép thất bại.",
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTax = taxCode.trim();
    if (!/^[0-9]{10}(-[0-9]{3})?$/.test(cleanTax)) {
      toast.error(
        "Mã số thuế không hợp lệ (10 chữ số hoặc 13 chữ số dạng 0123456789-001).",
      );
      return;
    }
    if (!licenseUrl.trim()) {
      toast.error("Vui lòng tải lên Giấy phép kinh doanh (GPKD).");
      return;
    }
    resubmitKyb({
      taxCode: cleanTax,
      businessLicenseUrl: licenseUrl.trim(),
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-4 rounded-xl border border-border-default bg-surface-page p-4 space-y-4"
    >
      <h3 className="text-sm font-bold text-text-primary">
        Cập nhật &amp; Nộp lại hồ sơ KYB
      </h3>
      <div>
        <label
          htmlFor="kyb-tax-code"
          className="block text-xs font-semibold text-text-secondary mb-1"
        >
          Mã số thuế doanh nghiệp <span className="text-danger">*</span>
        </label>
        <input
          id="kyb-tax-code"
          type="text"
          value={taxCode}
          onChange={(e) => setTaxCode(e.target.value)}
          placeholder="VD: 0123456789"
          className="w-full h-10 px-3 rounded-lg border border-border-default bg-surface-card text-sm text-text-primary focus:outline-none focus:border-primary"
        />
      </div>

      <div>
        <label
          htmlFor="kyb-license-file"
          className="block text-xs font-semibold text-text-secondary mb-1"
        >
          Giấy chứng nhận ĐKKD (PDF / JPG / PNG){" "}
          <span className="text-danger">*</span>
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor="kyb-license-file"
            className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg border border-border-default bg-surface-card hover:bg-surface-subtle text-xs font-semibold text-text-primary cursor-pointer"
          >
            {isUploading ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <FileUp size={14} className="text-primary" />
            )}
            <span>
              {isUploading ? "Đang tải lên..." : "Chọn tệp GPKD mới"}
            </span>
          </label>
          <input
            id="kyb-license-file"
            type="file"
            accept=".pdf,image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          {uploadedName ? (
            <span className="text-xs font-medium text-success-text">
              {uploadedName}
            </span>
          ) : licenseUrl ? (
            <a
              href={licenseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              <span>Xem file GPKD hiện tại</span>
              <ExternalLink size={12} />
            </a>
          ) : null}
        </div>
      </div>

      <button
        type="submit"
        disabled={isSubmitting || isUploading}
        className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
      >
        {isSubmitting && <Loader2 size={15} className="animate-spin" />}
        <span>Nộp lại hồ sơ KYB</span>
      </button>
    </form>
  );
}

export default function EmployerPendingApprovalPage() {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);
  const { mutate: logout } = useLogout();
  const [isCheckingSession, setIsCheckingSession] = useState(false);

  const { data, isLoading, isError, refetch } = useEmployerKybStatus(true);

  const handleCheckApprovalStatus = async () => {
    setIsCheckingSession(true);
    try {
      const res = await fetch(`${API_BASE_URL}/auth/me`, {
        credentials: "include",
      });
      if (res.ok) {
        const freshUser = (await res.json()) as User;
        setUser(freshUser);
        if (freshUser.status === "HOATDONG") {
          toast.success("Hồ sơ đã được duyệt! Đang chuyển vào Dashboard NTD...");
          router.push("/employer-dashboard");
          router.refresh();
          return;
        }
      }
      await refetch();
      toast("Hồ sơ vẫn đang trong quá trình xét duyệt.");
    } catch {
      toast.error("Không thể kiểm tra trạng thái hồ sơ. Vui lòng thử lại.");
    } finally {
      setIsCheckingSession(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-page flex flex-col">
      <header className="h-16 border-b border-border-default bg-surface-card px-4 sm:px-8 flex items-center justify-between">
        <LogoViecNgon role="employer" href="/" />
        <button
          type="button"
          onClick={() => logout()}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-danger-text cursor-pointer"
        >
          <LogOut size={15} />
          <span>Đăng xuất</span>
        </button>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-10">
        {isLoading ? (
          <div className="bg-surface-card border border-border-default rounded-2xl p-6 sm:p-8 space-y-5 animate-pulse">
            <div className="h-7 w-72 bg-surface-subtle rounded" />
            <div className="h-4 w-96 bg-surface-muted rounded" />
            <div className="h-24 bg-surface-muted rounded-xl" />
            <div className="h-32 bg-surface-muted rounded-xl" />
          </div>
        ) : isError || !data ? (
          <div className="bg-surface-card border border-border-default rounded-2xl p-6">
            <ErrorState
              title="Không thể tải trạng thái hồ sơ KYB"
              message="Vui lòng kiểm tra kết nối hoặc tải lại trang."
              onRetry={() => void refetch()}
            />
          </div>
        ) : (
          <div className="bg-surface-card border border-border-default rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-default pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
                    <Building2 size={14} />
                    <span>Hồ sơ Doanh nghiệp (KYB)</span>
                  </span>
                  {data.isCorporateEmail && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-info-light text-info-text border border-info-border">
                      Email doanh nghiệp
                    </span>
                  )}
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-text-primary">
                  {data.companyName}
                </h1>
                <p className="text-xs text-text-muted mt-1">{data.email}</p>
              </div>

              {data.kybStatus === "TU_CHOI" ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-danger-soft text-danger-text border border-danger-border">
                  <AlertTriangle size={14} />
                  <span>Cần bổ sung hồ sơ KYB</span>
                </span>
              ) : data.kybStatus === "DA_XAC_THUC" ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-success-soft text-success-text border border-success-border">
                  <ShieldCheck size={14} />
                  <span>Đã xác thực KYB</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-warning-light text-warning-text border border-warning-border">
                  <Clock size={14} />
                  <span>Đang chờ Quản trị viên duyệt</span>
                </span>
              )}
            </div>

            {data.kybStatus === "TU_CHOI" && data.rejectionReason && (
              <div className="rounded-xl border border-danger-border bg-danger-soft p-4 flex items-start gap-3">
                <AlertTriangle
                  size={18}
                  className="text-danger-text shrink-0 mt-0.5"
                />
                <div className="text-sm text-danger-text">
                  <p className="font-bold">Hồ sơ KYB chưa đạt yêu cầu</p>
                  <p className="mt-0.5 text-text-primary">
                    Lý do: <strong>{data.rejectionReason}</strong>
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-4">
              {/* Step 1: Email verification */}
              <EmailVerificationStepCard
                key={data.email}
                email={data.email}
                emailVerified={data.emailVerified}
              />

              {/* Step 2: Admin KYB approval */}
              <div className="rounded-xl border border-border-default bg-surface-page p-4">
                <div className="flex items-start gap-3">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      data.kybStatus === "DA_XAC_THUC"
                        ? "bg-success-soft text-success-text"
                        : data.kybStatus === "TU_CHOI"
                          ? "bg-danger-soft text-danger-text"
                          : "bg-warning-light text-warning-text"
                    }`}
                  >
                    {data.kybStatus === "DA_XAC_THUC" ? (
                      <ShieldCheck size={18} />
                    ) : (
                      <Clock size={18} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-text-primary">
                      Bước 2: Quản trị viên xét duyệt MST &amp; GPKD
                    </p>
                    <p className="text-xs text-text-secondary mt-0.5">
                      MST hiện tại:{" "}
                      <strong className="text-text-primary tabular-nums">
                        {data.taxCode || "Chưa cung cấp"}
                      </strong>
                      {data.businessLicenseUrl && (
                        <>
                          {" · "}
                          <a
                            href={data.businessLicenseUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline font-semibold"
                          >
                            Xem GPKD đã nộp
                          </a>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                {data.kybStatus === "TU_CHOI" && (
                  <ResubmitKybForm
                    key={`${data.taxCode ?? ""}-${data.businessLicenseUrl ?? ""}`}
                    kyb={data}
                  />
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border-default">
              <Link
                href="/"
                className="text-xs font-semibold text-text-secondary hover:text-primary"
              >
                ← Quay về trang chủ ViecNgon
              </Link>
              <button
                type="button"
                disabled={isCheckingSession}
                onClick={handleCheckApprovalStatus}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                {isCheckingSession ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <RefreshCw size={15} />
                )}
                <span>Kiểm tra lại trạng thái</span>
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
