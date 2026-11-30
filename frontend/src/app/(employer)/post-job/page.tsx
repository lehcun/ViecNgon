"use client";

import React from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { Briefcase, CheckCircle2, ChevronLeft, Loader2 } from "lucide-react";
import { useCreateJob } from "@/hooks/job/useCreateJob";
import { useEmployerProfile } from "@/hooks/recruiter/useEmployerProfile";
import { useCampaigns } from "@/hooks/recruiter/useCampaigns";
import { useAllSkill } from "@/hooks/useGetAllSkill";
import { jobKeys, packageKeys } from "@/queries/queryKeys";
import { FormBannerError } from "@/components/ui/FormField";
import PostJobBasicSection from "@/components/employer/post-job/PostJobBasicSection";
import PostJobSalarySection from "@/components/employer/post-job/PostJobSalarySection";
import PostJobContentSection from "@/components/employer/post-job/PostJobContentSection";
import PostJobUpgradeModal from "@/components/employer/post-job/PostJobUpgradeModal";

export default function PostJobPage() {
  const queryClient = useQueryClient();
  const {
    remainingCredits: serverCredits,
    isLoading: isCreditsLoading,
  } = useCampaigns();

  const {
    formData,
    errors,
    formError,
    remainingCredits,
    showUpgradeModal,
    isLoading,
    handleInputChange,
    handleFieldBlur,
    handleRichTextChange,
    handleSubmit,
    handleToggleSkill,
    setFieldValue,
    resetForm,
    closeModal,
  } = useCreateJob(serverCredits, {
    isCreditsLoading,
    onJobCreated: () => {
      void queryClient.invalidateQueries({
        queryKey: packageKeys.myCampaigns(),
      });
      void queryClient.invalidateQueries({
        queryKey: jobKeys.all,
      });
    },
  });

  const { data: employerProfile, isLoading: isProfileLoading } =
    useEmployerProfile();
  const branches = employerProfile?.branches || [];
  const { allSkill } = useAllSkill();

  const isRemote = formData.hinhThucLamViec === "Remote";
  const hasNoBranches = !isProfileLoading && branches.length === 0;

  const handleBranchSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedBranchId = e.target.value;
    handleInputChange(e);

    if (selectedBranchId) {
      const branch = branches.find((b) => b.maChiNhanh === selectedBranchId);
      if (branch && (!formData.thanhPho || formData.thanhPho.trim() === "")) {
        setFieldValue("thanhPho", branch.thanhPho);
      }
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-6 md:p-8 pb-12">
      <div className="mb-6">
        <Link
          href="/employer-dashboard"
          className="text-sm text-slate-500 hover:text-primary flex items-center gap-1 mb-2 transition-colors"
        >
          <ChevronLeft size={16} /> Quay lại Dashboard
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Tạo tin tuyển dụng mới
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Soạn thảo thông tin công việc chuyên nghiệp và tiếp cận hàng ngàn
              ứng viên tiềm năng
            </p>
          </div>
          {isCreditsLoading ? (
            <div className="h-9.5 w-48 rounded-lg bg-surface-subtle border border-border-default animate-pulse" />
          ) : remainingCredits > 0 ? (
            <Link
              href="/campaigns"
              className="bg-primary-light text-primary hover:bg-primary/15 font-semibold px-4 py-2 rounded-lg text-sm flex items-center gap-2 border border-primary/20 transition-colors tabular-nums"
            >
              <Briefcase size={16} /> Lượt đăng tin còn lại: {remainingCredits}
            </Link>
          ) : (
            <Link
              href="/pricing"
              className="bg-danger-soft text-danger-text hover:bg-danger-light font-semibold px-4 py-2 rounded-lg text-sm flex items-center gap-2 border border-danger-border transition-colors"
            >
              <Briefcase size={16} /> Hết lượt đăng tin · Mua gói ngay
            </Link>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <FormBannerError message={formError} />

        <PostJobBasicSection
          formData={formData}
          errors={errors}
          branches={branches}
          allSkill={allSkill}
          isRemote={isRemote}
          hasNoBranches={hasNoBranches}
          isProfileLoading={isProfileLoading}
          onInputChange={handleInputChange}
          onFieldBlur={handleFieldBlur}
          onBranchSelect={handleBranchSelect}
          onToggleSkill={handleToggleSkill}
        />

        <PostJobSalarySection
          formData={formData}
          errors={errors}
          onInputChange={handleInputChange}
          onFieldBlur={handleFieldBlur}
        />

        <PostJobContentSection
          formData={formData}
          errors={errors}
          onRichTextChange={handleRichTextChange}
        />

        <div className="flex items-center justify-end gap-4 pt-4">
          <button
            type="button"
            onClick={resetForm}
            className="px-6 py-3 font-semibold text-slate-600 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer text-sm"
          >
            Làm mới form
          </button>
          <button
            type="submit"
            disabled={isLoading || isCreditsLoading}
            className="px-8 py-3 font-bold text-white bg-primary hover:bg-primary-hover shadow-lg shadow-primary/30 rounded-lg transition-all flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer text-sm"
          >
            {isLoading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <CheckCircle2 size={18} />
            )}
            {isLoading ? "Đang xử lý..." : "Xác nhận đăng tin"}
          </button>
        </div>
      </form>

      {showUpgradeModal && <PostJobUpgradeModal onClose={closeModal} />}
    </div>
  );
}
