"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import { SectionMediaPanel } from "@/components/employer/company-profile/SectionMediaPanel";
import { CompanyPostsManager } from "@/components/employer/company-profile/CompanyPostsManager";
import { CompanyReviewsSummaryTab } from "@/components/employer/company-profile/CompanyReviewsSummaryTab";
import {
  buildCitiesBannerPreview,
  CompanyBranchesManager,
} from "@/components/employer/company-profile/CompanyBranchesManager";
import { ImageCropperModal } from "@/components/ui/ImageCropperModal";
import { CompanyProfileHeaderBanner } from "@/components/employer/company-profile/CompanyProfileHeaderBanner";
import { CompanyProfileGeneralTab } from "@/components/employer/company-profile/CompanyProfileGeneralTab";
import { CompanyProfileCultureTab } from "@/components/employer/company-profile/CompanyProfileCultureTab";
import { CompanyProfileSidebar } from "@/components/employer/company-profile/CompanyProfileSidebar";
import { useCompanyProfileForm } from "@/components/employer/company-profile/useCompanyProfileForm";
import type { CompanyProfileResponse } from "@viecngon/types";
import type { ProfileTab } from "@/components/employer/company-profile/companyProfileFormUtils";
import { useEmployerProfile } from "@/hooks/recruiter/useEmployerProfile";
import { useRecruiterProfile } from "@/hooks/recruiter/useRecruiterProfile";

function CompanyProfileSkeleton() {
  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6 animate-pulse">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2.5">
          <div className="h-4 w-36 bg-surface-subtle rounded" />
          <div className="h-8 w-72 bg-surface-subtle rounded-lg" />
        </div>
        <div className="flex items-center gap-3">
          <div className="h-10 w-36 bg-surface-subtle rounded-lg" />
          <div className="h-10 w-32 bg-surface-subtle rounded-lg" />
        </div>
      </div>
      <div className="h-14 bg-surface-card rounded-t-xl border border-border-default px-4 flex items-center gap-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="h-4 w-28 bg-surface-subtle rounded" />
        ))}
      </div>
      <div className="h-32 bg-surface-card rounded-2xl border border-border-default" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 h-96 bg-surface-card rounded-2xl border border-border-default" />
        <div className="h-96 bg-surface-card rounded-2xl border border-border-default" />
      </div>
    </div>
  );
}

export default function CompanyProfilePage() {
  const { data: profileData, isLoading, isError, refetch } = useEmployerProfile();
  const [activeTab, setActiveTab] = useState<ProfileTab>("general");
  const [editorResetCount, setEditorResetCount] = useState(0);

  if (isLoading) return <CompanyProfileSkeleton />;

  if (isError || !profileData) {
    return (
      <div className="p-8 max-w-4xl mx-auto text-center">
        <div className="bg-danger-soft text-danger-text p-6 rounded-2xl border border-danger-border">
          <p className="font-semibold text-lg mb-2">
            Không thể tải thông tin hồ sơ doanh nghiệp
          </p>
          <p className="text-sm mb-4">
            Vui lòng kiểm tra lại quyền truy cập hoặc phiên đăng nhập của bạn.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-5 py-2.5 bg-danger text-white rounded-lg text-sm font-semibold hover:bg-danger-hover transition"
          >
            Thử tải lại
          </button>
        </div>
      </div>
    );
  }

  return (
    <CompanyProfileEditor
      key={`${profileData.company.maCongTy}-${profileData.branches.length}-${editorResetCount}`}
      profileData={profileData}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      onResetFromServer={() => setEditorResetCount((c) => c + 1)}
    />
  );
}

function CompanyProfileEditor({
  profileData,
  activeTab,
  setActiveTab,
  onResetFromServer,
}: {
  profileData: CompanyProfileResponse;
  activeTab: ProfileTab;
  setActiveTab: React.Dispatch<React.SetStateAction<ProfileTab>>;
  onResetFromServer: () => void;
}) {
  const form = useCompanyProfileForm(profileData, setActiveTab);
  const { recruiterProfile } = useRecruiterProfile();
  const isRecruiterOnly = recruiterProfile?.companyRole === "RECRUITER";
  const logoInputRef = useRef<HTMLInputElement>(null);
  const { company, completion, stats } = profileData;
  const posts = profileData.posts ?? [];
  const reviews = profileData.reviews ?? [];
  const totalSectionMedia =
    form.sectionImages.introImages.length +
    form.sectionImages.cultureImages.length;
  const citiesPreview = buildCitiesBannerPreview(
    form.branchesList,
    form.companyForm.thanhPho,
  );

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto font-sans text-text-primary space-y-6 pb-24">
      <input
        ref={logoInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          form.handleSelectLogoFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <ImageCropperModal
        key={
          form.cropLogoFile
            ? `${form.cropLogoFile.name}-${form.cropLogoFile.size}-${form.cropLogoFile.lastModified}`
            : "logo-crop-closed"
        }
        isOpen={Boolean(form.cropLogoFile)}
        file={form.cropLogoFile}
        title="Cập nhật logo công ty"
        cropShape="rounded-square"
        isSubmitting={form.uploadingTarget === "logo"}
        onClose={() => form.setCropLogoFile(null)}
        onConfirm={form.handleConfirmCroppedLogo}
      />

      {isRecruiterOnly && (
        <div className="p-4 rounded-xl bg-warning-soft border border-warning-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Lock size={18} className="text-warning-text shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-warning-text leading-relaxed">
              <strong>Chế độ xem thông tin công ty:</strong> Chỉ{" "}
              <strong>Quản trị viên công ty (Owner)</strong> mới có quyền chỉnh sửa hồ sơ doanh nghiệp, logo, chi nhánh và bài viết công ty.
            </p>
          </div>
          <Link
            href="/employer-permissions"
            className="shrink-0 text-xs font-semibold text-primary hover:underline"
          >
            Xem bảng phân quyền →
          </Link>
        </div>
      )}

      <CompanyProfileHeaderBanner
        companyForm={form.companyForm}
        companySlug={company.slug}
        stats={stats}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        totalSectionMedia={totalSectionMedia}
        branchesCount={form.branchesList.length}
        postsCount={posts.length}
        citiesPreview={citiesPreview}
        hasUnsavedChanges={!isRecruiterOnly && form.hasUnsavedChanges}
        isUpdating={form.isUpdating}
        readOnly={isRecruiterOnly}
        uploadingTarget={form.uploadingTarget}
        onTriggerLogoUpload={() => {
          if (!isRecruiterOnly) logoInputRef.current?.click();
        }}
        onResetFromServer={onResetFromServer}
        onSaveProfile={form.handleSaveProfile}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div
            className={
              isRecruiterOnly && activeTab !== "reviews"
                ? "pointer-events-none select-text opacity-80 space-y-6"
                : "space-y-6"
            }
            aria-disabled={isRecruiterOnly && activeTab !== "reviews"}
          >
            {activeTab === "general" && (
              <CompanyProfileGeneralTab
                companyForm={form.companyForm}
                setCompanyForm={form.setCompanyForm}
                sectors={form.sectors}
                setSectors={form.setSectors}
                newSectorInput={form.newSectorInput}
                setNewSectorInput={form.setNewSectorInput}
                introImagesCount={form.sectionImages.introImages.length}
                onAddSector={form.handleAddSector}
                onGoToMediaTab={() => setActiveTab("media")}
              />
            )}
            {activeTab === "culture" && (
              <CompanyProfileCultureTab
                companyForm={form.companyForm}
                setCompanyForm={form.setCompanyForm}
                awardsList={form.awardsList}
                setAwardsList={form.setAwardsList}
                newAwardInput={form.newAwardInput}
                setNewAwardInput={form.setNewAwardInput}
                cultureImagesCount={form.sectionImages.cultureImages.length}
                onAddAward={form.handleAddAward}
                onGoToMediaTab={() => setActiveTab("media")}
              />
            )}
            {activeTab === "media" && (
              <SectionMediaPanel
                sectionImages={form.sectionImages}
                uploadingTarget={form.uploadingTarget}
                onUploadFiles={form.handleUploadSectionFiles}
                onUpdateImages={(field, nextList) =>
                  form.setSectionImages((prev) => ({ ...prev, [field]: nextList }))
                }
              />
            )}
            {activeTab === "branches" && (
              <CompanyBranchesManager
                branchesList={form.branchesList}
                selectedBranchKey={form.selectedBranchKey}
                mainAddress={form.companyForm.diaChi || ""}
                citiesPreview={citiesPreview}
                geocodingKey={form.geocodingKey}
                onSelectBranch={form.setSelectedBranchKey}
                onAddBranch={form.handleAddBranch}
                onUpdateBranch={form.handleUpdateBranch}
                onRemoveBranch={form.handleRemoveBranch}
                onLookupCoords={form.handleLookupCoords}
                onSetHeadquarters={form.handleSetHeadquarters}
              />
            )}
            {activeTab === "posts" && <CompanyPostsManager posts={posts} />}
          </div>
          {activeTab === "reviews" && (
            <CompanyReviewsSummaryTab
              slug={form.companyForm.slug || company.slug}
              companyName={form.companyForm.tenCongTy || company.tenCongTy || "Công ty"}
              stats={stats}
              reviews={reviews}
            />
          )}
        </div>

        <CompanyProfileSidebar
          completionPercent={completion?.percent ?? 0}
          missingFields={completion?.missingFields ?? []}
          publicSlug={form.companyForm.slug || company.slug}
          activeJobsCount={stats.totalActiveJobs ?? 0}
          postsCount={posts.length}
          totalSectionMedia={totalSectionMedia}
          followerCount={stats.followerCount ?? 0}
          branchesList={form.branchesList}
          normalizedMainAddress={(form.companyForm.diaChi || "").trim().toLowerCase()}
          onTriggerLogoUpload={() => {
            if (!isRecruiterOnly) logoInputRef.current?.click();
          }}
          setActiveTab={setActiveTab}
          onSelectBranch={form.setSelectedBranchKey}
          onAddBranch={isRecruiterOnly ? () => {} : form.handleAddBranch}
          readOnly={isRecruiterOnly}
        />
      </div>

      {!isRecruiterOnly && form.hasUnsavedChanges && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl rounded-xl border border-warning-border bg-surface-card/95 backdrop-blur-md px-4 py-3 shadow-lg flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs sm:text-sm font-medium text-text-primary">
            Bạn có thay đổi chưa được lưu lên trang công khai.
          </p>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onResetFromServer}
              className="px-3 py-1.5 rounded-lg border border-border-default text-xs font-semibold text-text-secondary hover:bg-surface-muted transition"
            >
              Hủy bỏ
            </button>
            <button
              type="button"
              onClick={form.handleSaveProfile}
              disabled={form.isUpdating}
              className="px-3.5 py-1.5 rounded-lg bg-primary-light hover:bg-primary-subtle text-primary border border-primary-subtle text-xs font-semibold transition"
            >
              Cập nhật ngay
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
