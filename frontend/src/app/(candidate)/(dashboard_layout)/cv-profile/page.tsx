"use client";

import React, { useRef, useState } from "react";
import toast from "react-hot-toast";
import PersonalInfoModal from "@/components/candidate/PersonalInfoModal";
import AboutMeModal from "@/components/candidate/modals/AboutMeModal";
import ExperienceModal from "@/components/candidate/modals/ExperienceModal";
import EducationModal from "@/components/candidate/modals/EducationModal";
import CertificateModal from "@/components/candidate/modals/CertificateModal";
import PortfolioModal from "@/components/candidate/modals/PortfolioModal";
import ConfirmDeleteModal from "@/components/candidate/modals/ConfirmDeleteModal";
import AiCvUploadModal from "@/components/candidate/modals/AiCvUploadModal";
import ProfileCompletionSidebarCard from "@/components/candidate/ProfileCompletionSidebarCard";
import CandidateProfileHeaderCard from "@/components/candidate/profile/CandidateProfileHeaderCard";
import CandidateTimelineSections from "@/components/candidate/profile/CandidateTimelineSections";
import CandidateShowcaseSections from "@/components/candidate/profile/CandidateShowcaseSections";
import type { ProfileSuggestionKey } from "@/lib/candidate-completion";
import { useCandidateProfile } from "@/hooks/candidate/useCandidateProfile";
import { useManageCandidateItems } from "@/hooks/candidate/useManageCandidateItems";
import { useUploadCandidateAvatar } from "@/hooks/candidate/useUploadCandidateAvatar";
import {
  ImageCropperModal,
  validateAvatarImageFile,
} from "@/components/ui/ImageCropperModal";
import { CandidateProfileResponse } from "@viecngon/types";
import { ErrorState, ProfileHeaderSkeleton } from "@/components/ui/StateViews";

type SubEntityType = "experience" | "education" | "certificate" | "portfolio";

interface DeleteModalState {
  isOpen: boolean;
  type: SubEntityType | null;
  id: string | null;
  title: string;
  message: string;
}

export default function CandidateProfilePage() {
  const { candidateProfile, isLoading, isError } = useCandidateProfile();
  const {
    deleteExperience,
    isDeletingExperience,
    deleteEducation,
    isDeletingEducation,
    deleteCertificate,
    isDeletingCertificate,
    deletePortfolio,
    isDeletingPortfolio,
  } = useManageCandidateItems();

  const avatarFileInputRef = useRef<HTMLInputElement>(null);
  const { mutateAsync: uploadAvatarAsync, isPending: isUploadingAvatar } =
    useUploadCandidateAvatar();

  const [isEditInfoOpen, setIsEditInfoOpen] = useState(false);
  const [isAboutMeOpen, setIsAboutMeOpen] = useState(false);
  const [isAiCvModalOpen, setIsAiCvModalOpen] = useState(false);
  const [cropAvatarFile, setCropAvatarFile] = useState<File | null>(null);

  const [experienceModal, setExperienceModal] = useState<{
    isOpen: boolean;
    data: CandidateProfileResponse["experiences"][number] | null;
  }>({ isOpen: false, data: null });

  const [educationModal, setEducationModal] = useState<{
    isOpen: boolean;
    data: CandidateProfileResponse["educations"][number] | null;
  }>({ isOpen: false, data: null });

  const [certificateModal, setCertificateModal] = useState<{
    isOpen: boolean;
    data: CandidateProfileResponse["certificates"][number] | null;
  }>({ isOpen: false, data: null });

  const [portfolioModal, setPortfolioModal] = useState<{
    isOpen: boolean;
    data: CandidateProfileResponse["portfolios"][number] | null;
  }>({ isOpen: false, data: null });

  const [deleteModal, setDeleteModal] = useState<DeleteModalState>({
    isOpen: false,
    type: null,
    id: null,
    title: "",
    message: "",
  });

  const isDeletingAny =
    isDeletingExperience ||
    isDeletingEducation ||
    isDeletingCertificate ||
    isDeletingPortfolio;

  const handleDeleteConfirm = async () => {
    if (!deleteModal.id || !deleteModal.type) return;
    try {
      switch (deleteModal.type) {
        case "experience":
          await deleteExperience(deleteModal.id);
          toast.success("Xoá kinh nghiệm làm việc thành công!");
          break;
        case "education":
          await deleteEducation(deleteModal.id);
          toast.success("Xoá học vấn thành công!");
          break;
        case "certificate":
          await deleteCertificate(deleteModal.id);
          toast.success("Xoá chứng chỉ thành công!");
          break;
        case "portfolio":
          await deletePortfolio(deleteModal.id);
          toast.success("Xoá dự án nổi bật thành công!");
          break;
      }
      setDeleteModal((prev) => ({ ...prev, isOpen: false }));
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Có lỗi xảy ra";
      toast.error(msg);
    }
  };

  const handleSelectQuickAvatar = (file: File | undefined) => {
    if (!file) return;
    const validationError = validateAvatarImageFile(file);
    if (validationError) {
      toast.error(validationError);
      return;
    }
    setCropAvatarFile(file);
  };

  const handleConfirmQuickAvatar = async (croppedFile: File) => {
    try {
      await uploadAvatarAsync({ file: croppedFile, persist: true });
      setCropAvatarFile(null);
      toast.success("Đã cập nhật ảnh đại diện!");
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : "Không thể cập nhật ảnh đại diện.";
      toast.error(msg);
    }
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 flex flex-col gap-6">
          <ProfileHeaderSkeleton />
          <div className="h-40 bg-surface-card rounded-xl border border-border-default p-6 animate-pulse" />
          <div className="h-56 bg-surface-card rounded-xl border border-border-default p-6 animate-pulse" />
        </div>
        <div className="flex flex-col gap-6">
          <div className="h-72 bg-surface-card rounded-xl border border-border-default p-6 animate-pulse" />
        </div>
      </div>
    );
  }

  if (isError || !candidateProfile) {
    return (
      <ErrorState
        message="Không thể tải thông tin hồ sơ ứng viên. Vui lòng thử đăng nhập lại."
        onRetry={() => window.location.reload()}
      />
    );
  }

  const handleSelectSuggestion = (key: ProfileSuggestionKey) => {
    switch (key) {
      case "personalInfo":
        setIsEditInfoOpen(true);
        break;
      case "aboutMe":
        setIsAboutMeOpen(true);
        break;
      case "education":
        setEducationModal({ isOpen: true, data: null });
        break;
      case "experience":
        setExperienceModal({ isOpen: true, data: null });
        break;
      case "portfolio":
        setPortfolioModal({ isOpen: true, data: null });
        break;
      case "certificate":
        setCertificateModal({ isOpen: true, data: null });
        break;
      case "skills":
        document
          .getElementById("skills-section")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
        setIsAiCvModalOpen(true);
        break;
    }
  };

  const candidateDisplayName =
    candidateProfile.candidateName || candidateProfile.account.userName;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 relative">
      <PersonalInfoModal
        key={isEditInfoOpen ? "personal-open" : "personal-closed"}
        isOpen={isEditInfoOpen}
        onClose={() => setIsEditInfoOpen(false)}
        initialData={candidateProfile}
      />
      <AboutMeModal
        key={isAboutMeOpen ? "aboutme-open" : "aboutme-closed"}
        isOpen={isAboutMeOpen}
        onClose={() => setIsAboutMeOpen(false)}
        initialValue={candidateProfile.aboutMe}
      />
      <ExperienceModal
        key={experienceModal.isOpen ? `exp-${experienceModal.data?.id || "new"}` : "exp-closed"}
        isOpen={experienceModal.isOpen}
        onClose={() => setExperienceModal({ isOpen: false, data: null })}
        initialData={experienceModal.data}
      />
      <EducationModal
        key={educationModal.isOpen ? `edu-${educationModal.data?.id || "new"}` : "edu-closed"}
        isOpen={educationModal.isOpen}
        onClose={() => setEducationModal({ isOpen: false, data: null })}
        initialData={educationModal.data}
      />
      <CertificateModal
        key={certificateModal.isOpen ? `cert-${certificateModal.data?.id || "new"}` : "cert-closed"}
        isOpen={certificateModal.isOpen}
        onClose={() => setCertificateModal({ isOpen: false, data: null })}
        initialData={certificateModal.data}
      />
      <PortfolioModal
        key={portfolioModal.isOpen ? `port-${portfolioModal.data?.id || "new"}` : "port-closed"}
        isOpen={portfolioModal.isOpen}
        onClose={() => setPortfolioModal({ isOpen: false, data: null })}
        initialData={portfolioModal.data}
      />
      <ConfirmDeleteModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={handleDeleteConfirm}
        title={deleteModal.title}
        message={deleteModal.message}
        isPending={isDeletingAny}
      />
      <AiCvUploadModal
        key={`ai-cv-${Boolean(candidateProfile?.aiDataConsentAt)}`}
        isOpen={isAiCvModalOpen}
        onClose={() => setIsAiCvModalOpen(false)}
        hasAiConsent={Boolean(candidateProfile?.aiDataConsentAt)}
      />

      <input
        ref={avatarFileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          handleSelectQuickAvatar(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <ImageCropperModal
        key={
          cropAvatarFile
            ? `${cropAvatarFile.name}-${cropAvatarFile.size}-${cropAvatarFile.lastModified}`
            : "quick-avatar-crop-closed"
        }
        isOpen={Boolean(cropAvatarFile)}
        file={cropAvatarFile}
        title="Cập nhật ảnh đại diện"
        cropShape="circle"
        isSubmitting={isUploadingAvatar}
        onClose={() => setCropAvatarFile(null)}
        onConfirm={handleConfirmQuickAvatar}
      />

      {/* CỘT CHÍNH */}
      <div className="xl:col-span-2 flex flex-col gap-6">
        <CandidateProfileHeaderCard
          candidateProfile={candidateProfile}
          candidateDisplayName={candidateDisplayName}
          onEditInfo={() => setIsEditInfoOpen(true)}
          onEditAboutMe={() => setIsAboutMeOpen(true)}
          onTriggerAvatarUpload={() => avatarFileInputRef.current?.click()}
        />

        <CandidateTimelineSections
          experiences={candidateProfile.experiences}
          educations={candidateProfile.educations}
          onAddExperience={() => setExperienceModal({ isOpen: true, data: null })}
          onEditExperience={(item) =>
            setExperienceModal({ isOpen: true, data: item })
          }
          onDeleteExperience={(item) =>
            setDeleteModal({
              isOpen: true,
              type: "experience",
              id: item.id,
              title: "Xoá kinh nghiệm làm việc",
              message: `Bạn có chắc chắn muốn xoá kinh nghiệm làm việc "${item.position} tại ${item.companyName}" không?`,
            })
          }
          onAddEducation={() => setEducationModal({ isOpen: true, data: null })}
          onEditEducation={(item) =>
            setEducationModal({ isOpen: true, data: item })
          }
          onDeleteEducation={(item) =>
            setDeleteModal({
              isOpen: true,
              type: "education",
              id: item.id,
              title: "Xoá thông tin học vấn",
              message: `Bạn có chắc chắn muốn xoá học vấn tại trường "${item.schoolName}" không?`,
            })
          }
        />

        <CandidateShowcaseSections
          portfolios={candidateProfile.portfolios}
          certificates={candidateProfile.certificates}
          skills={candidateProfile.skills}
          languages={candidateProfile.languages}
          onAddPortfolio={() => setPortfolioModal({ isOpen: true, data: null })}
          onEditPortfolio={(item) =>
            setPortfolioModal({ isOpen: true, data: item })
          }
          onDeletePortfolio={(item) =>
            setDeleteModal({
              isOpen: true,
              type: "portfolio",
              id: item.id,
              title: "Xoá dự án nổi bật",
              message: `Bạn có chắc chắn muốn xoá dự án "${item.title}" không?`,
            })
          }
          onAddCertificate={() =>
            setCertificateModal({ isOpen: true, data: null })
          }
          onEditCertificate={(item) =>
            setCertificateModal({ isOpen: true, data: item })
          }
          onDeleteCertificate={(item) =>
            setDeleteModal({
              isOpen: true,
              type: "certificate",
              id: item.id,
              title: "Xoá chứng chỉ",
              message: `Bạn có chắc chắn muốn xoá chứng chỉ "${item.name}" không?`,
            })
          }
        />
      </div>

      {/* CỘT PHẢI: WIDGET HOÀN THIỆN HỒ SƠ & QUÉT CV AI */}
      <div className="xl:col-span-1">
        <ProfileCompletionSidebarCard
          profile={candidateProfile}
          onSelectSuggestion={handleSelectSuggestion}
          onOpenAiCvModal={() => setIsAiCvModalOpen(true)}
        />
      </div>
    </div>
  );
}
