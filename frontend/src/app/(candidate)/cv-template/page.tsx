"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  Download,
  Loader2,
  Palette,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { pdf } from "@react-pdf/renderer";
import toast from "react-hot-toast";

import LogoViecNgon from "@/components/LogoViecNgon";
import { useCandidateProfile } from "@/hooks/candidate/useCandidateProfile";
import { useUploadGeneratedCv } from "@/hooks/candidate/useUploadGeneratedCv";
import {
  calculateProfileCompletion,
  MIN_PROFILE_COMPLETION_FOR_CV,
} from "@/lib/candidate-completion";
import {
  CV_TEMPLATES,
  type CvCustomizationOptions,
  type CvTemplateDefinition,
} from "@/components/candidate/cv-template/cvTemplateRegistry";
import CvTemplateSidebar from "@/components/candidate/cv-template/CvTemplateSidebar";
import CvCustomizePopover from "@/components/candidate/cv-template/CvCustomizePopover";
import CvPreviewCanvas from "@/components/candidate/cv-template/CvPreviewCanvas";

const emptySubscribe = () => () => {};

export default function CandidateCVTemplatePage() {
  const { candidateProfile: profile, isLoading } = useCandidateProfile();
  const { mutateAsync: uploadCv, isPending: isUploading } =
    useUploadGeneratedCv();

  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const [activeTemplateId, setActiveTemplateId] = useState<string>(
    CV_TEMPLATES[0].id,
  );
  const [customization, setCustomization] = useState<CvCustomizationOptions>({
    accentColor: CV_TEMPLATES[0].accentColors[0],
    language: "vi",
    showSkillYears: false,
  });
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

  const profileCompletion = calculateProfileCompletion(profile);
  const isEligibleForCv =
    profileCompletion >= MIN_PROFILE_COMPLETION_FOR_CV;

  const activeTemplate =
    CV_TEMPLATES.find((t) => t.id === activeTemplateId) || CV_TEMPLATES[0];
  const ActiveCVComponent = activeTemplate.component;

  const handleSelectTemplate = (tpl: CvTemplateDefinition) => {
    setActiveTemplateId(tpl.id);
    setCustomization((prev) => ({
      ...prev,
      accentColor: tpl.accentColors[0],
    }));
  };

  useEffect(() => {
    if (!profile || !isMounted || !isEligibleForCv) return;

    let isCancelled = false;
    let objectUrl: string | null = null;

    const generatePreview = async () => {
      setIsPreviewLoading(true);
      try {
        const doc = (
          <ActiveCVComponent data={profile} customization={customization} />
        );
        const blob = await pdf(doc).toBlob();
        if (!isCancelled) {
          objectUrl = URL.createObjectURL(blob);
          setPreviewUrl(objectUrl);
        }
      } catch (error) {
        console.error("Lỗi khi tạo bản xem trước PDF:", error);
      } finally {
        if (!isCancelled) setIsPreviewLoading(false);
      }
    };

    void generatePreview();

    return () => {
      isCancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [
    profile,
    activeTemplateId,
    customization,
    isMounted,
    isEligibleForCv,
    ActiveCVComponent,
  ]);

  const effectivePreviewUrl = isEligibleForCv ? previewUrl : null;

  const handleSetDefault = async () => {
    if (!isEligibleForCv) {
      toast.error(
        `Hồ sơ hiện đạt ${profileCompletion}%. Cần hoàn thiện tối thiểu ${MIN_PROFILE_COMPLETION_FOR_CV}% để tạo và lưu CV.`,
      );
      return;
    }

    try {
      const doc = (
        <ActiveCVComponent
          data={profile ?? null}
          customization={customization}
        />
      );
      const blob = await pdf(doc).toBlob();
      const fileName = `CV_ViecNgon_${activeTemplate.name}_${profile?.candidateName?.replace(/\s+/g, "_") || "UngVien"}.pdf`;
      const file = new File([blob], fileName, { type: "application/pdf" });

      const formData = new FormData();
      formData.append("file", file);

      await uploadCv(formData);
      toast.success(`Đã lưu mẫu CV ${activeTemplate.name} làm mặc định!`);
    } catch (error: unknown) {
      const msg =
        error instanceof Error
          ? error.message
          : "Không thể lưu CV. Vui lòng thử lại.";
      toast.error(msg);
    }
  };

  const handlePdfAction = (action: "preview" | "download") => {
    if (!isEligibleForCv || !effectivePreviewUrl) {
      toast.error("Bản xem trước CV chưa sẵn sàng.");
      return;
    }

    if (action === "preview") {
      window.open(effectivePreviewUrl, "_blank");
      return;
    }

    const link = document.createElement("a");
    link.href = effectivePreviewUrl;
    link.download = `CV_${activeTemplate.name}_${profile?.candidateName?.replace(/\s+/g, "_") || "UngVien"}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Full-viewport Skeleton Loading
  if (isLoading || !isMounted) {
    return (
      <div className="h-screen flex flex-col bg-primary-dark overflow-hidden">
        <div className="h-14 px-5 border-b border-white/10 flex items-center justify-between animate-pulse">
          <div className="h-4 w-40 bg-white/15 rounded" />
          <div className="h-5 w-32 bg-white/15 rounded" />
          <div className="h-6 w-28 bg-white/15 rounded-full" />
        </div>
        <div className="flex-1 flex overflow-hidden">
          <div className="hidden lg:grid grid-cols-2 gap-4 p-4 w-[420px] border-r border-white/10 animate-pulse">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-[1/1.414] rounded-lg bg-white/10"
              />
            ))}
          </div>
          <div className="flex-1 bg-text-muted/70 p-8 flex justify-center">
            <div className="w-full max-w-[820px] h-full bg-white/90 rounded animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-primary-dark overflow-hidden">
      {/* Top Studio Header */}
      <header className="h-14 px-4 sm:px-6 bg-linear-to-r from-primary-dark from-65% via-primary-active via-88% to-primary border-b border-white/10 flex items-center justify-between gap-4 shrink-0">
        <Link
          href="/profile"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-white/85 hover:text-white transition-colors"
        >
          <ChevronLeft size={16} />
          <span>Trở lại cập nhật hồ sơ</span>
        </Link>

        <div className="hidden sm:flex items-center gap-2.5">
          <LogoViecNgon logoTextColor="text-white" href="/" />
          <span className="h-4 w-px bg-white/25" />
          <span className="text-sm font-bold text-white tracking-wide">
            Mẫu CV
          </span>
        </div>

        <div className="flex items-center gap-2">
          {isEligibleForCv ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success/20 border border-success/40 text-xs font-semibold text-white tabular-nums">
              <CheckCircle2 size={13} className="text-success-border" />
              <span>Hồ sơ {profileCompletion}%</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-warning/20 border border-warning/40 text-xs font-semibold text-white tabular-nums">
              <AlertCircle size={13} className="text-warning-border" />
              <span>Hồ sơ {profileCompletion}%</span>
            </span>
          )}
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
        {/* Left: 2-column Template Gallery */}
        <CvTemplateSidebar
          templates={CV_TEMPLATES}
          activeTemplateId={activeTemplateId}
          onSelectTemplate={handleSelectTemplate}
        />

        {/* Right: A4 Preview Canvas + Floating Customize Popover + Bottom Action Bar */}
        <section className="relative flex-1 flex flex-col min-w-0 min-h-0">
          <CvPreviewCanvas
            isEligibleForCv={isEligibleForCv}
            profileCompletion={profileCompletion}
            isPreviewLoading={isPreviewLoading}
            previewUrl={effectivePreviewUrl}
            templateName={activeTemplate.name}
            onOpenFullPreview={() => handlePdfAction("preview")}
          />

          <CvCustomizePopover
            open={isCustomizeOpen}
            availableColors={activeTemplate.accentColors}
            options={customization}
            onChange={setCustomization}
            onClose={() => setIsCustomizeOpen(false)}
          />

          {/* Bottom Dark Action Bar */}
          <footer className="h-16 px-4 sm:px-6 bg-primary-dark border-t border-white/10 flex items-center justify-between gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsCustomizeOpen((prev) => !prev)}
              className={`inline-flex items-center gap-2 h-10 px-4 rounded-lg border text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                isCustomizeOpen
                  ? "bg-white/15 border-white/40 text-white"
                  : "bg-white/5 border-white/20 text-white/90 hover:bg-white/10"
              }`}
            >
              <Palette size={16} />
              <span>Tuỳ chỉnh CV</span>
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={!isEligibleForCv || isPreviewLoading || !effectivePreviewUrl}
                onClick={() => handlePdfAction("download")}
                title="Tải xuống PDF"
                aria-label="Tải xuống PDF"
                className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-primary/20 hover:bg-primary/35 border border-primary/50 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Download size={17} />
              </button>

              <button
                type="button"
                disabled={!isEligibleForCv || isUploading}
                onClick={handleSetDefault}
                className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-bold shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-[0.98] cursor-pointer"
              >
                {isUploading && <Loader2 size={15} className="animate-spin" />}
                <span>{isUploading ? "Đang lưu CV..." : "Dùng mẫu CV này"}</span>
              </button>
            </div>
          </footer>
        </section>
      </div>
    </div>
  );
}
