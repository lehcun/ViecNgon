"use client";

import React, { useRef, useState } from "react";
import { ImagePlus, Loader2, RotateCcw } from "lucide-react";
import toast from "react-hot-toast";
import type {
  SpotlightBannerConfigResponse,
  UpdateSpotlightBannerPayload,
} from "@viecngon/types";
import { cn } from "@/lib/utils";
import { FieldError, getFieldA11yProps } from "@/components/ui/FormField";
import { validateUrl } from "@/lib/validation";
import SpotlightBannerPreview from "./SpotlightBannerPreview";
import SpotlightBannerJobSelector from "./SpotlightBannerJobSelector";

interface SpotlightBannerFormProps {
  config: SpotlightBannerConfigResponse;
  onClose: () => void;
  saveBanner: (
    payload: UpdateSpotlightBannerPayload,
  ) => Promise<SpotlightBannerConfigResponse>;
  isSaving: boolean;
  uploadCover: (file: File) => Promise<{ url: string }>;
  isUploadingCover: boolean;
}

export default function SpotlightBannerForm({
  config,
  onClose,
  saveBanner,
  isSaving,
  uploadCover,
  isUploadingCover,
}: SpotlightBannerFormProps) {
  const [bannerCoverUrl, setBannerCoverUrl] = useState(
    config.bannerCoverUrl || "",
  );
  const [bannerCity, setBannerCity] = useState(
    config.bannerCity || config.defaultCity || "",
  );
  const [bannerTagline, setBannerTagline] = useState(
    config.bannerTagline || config.defaultTagline || "",
  );
  const [bannerBadgeText, setBannerBadgeText] = useState(
    config.bannerBadgeText || "TOP HIRING",
  );
  const [selectedJobIds, setSelectedJobIds] = useState<string[]>(
    config.selectedJobIds || [],
  );
  const [bannerCoverUrlError, setBannerCoverUrlError] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const availableJobs = config.availableJobs || [];
  const jobsMap = new Map(availableJobs.map((j) => [j.id, j]));
  const previewJobs = selectedJobIds
    .map((id) => jobsMap.get(id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .slice(0, 5);

  const handleToggleJob = (jobId: string) => {
    setSelectedJobIds((prev) => {
      if (prev.includes(jobId)) return prev.filter((id) => id !== jobId);
      if (prev.length >= 5) {
        toast.error("Chỉ được chọn tối đa 5 việc làm nổi bật trên Banner");
        return prev;
      }
      return [...prev, jobId];
    });
  };

  const handleMoveJob = (jobId: string, direction: "up" | "down") => {
    setSelectedJobIds((prev) => {
      const idx = prev.indexOf(jobId);
      if (idx === -1) return prev;
      const targetIdx = direction === "up" ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(targetIdx, 0, item);
      return next;
    });
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Dung lượng ảnh tối đa là 5MB");
      return;
    }
    try {
      const res = await uploadCover(file);
      setBannerCoverUrl(res.url);
      toast.success("Đã tải ảnh nền lên thành công");
    } catch {
      // Toast error handled by useSpotlightBanner
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving || isUploadingCover) return;
    const coverUrlErr = validateUrl(bannerCoverUrl, {
      required: false,
      label: "đường dẫn ảnh nền",
      maxLength: 255,
    });
    if (coverUrlErr) {
      setBannerCoverUrlError(coverUrlErr);
      return;
    }

    try {
      await saveBanner({
        bannerCoverUrl: bannerCoverUrl.trim() || null,
        bannerCity: bannerCity.trim() || null,
        bannerTagline: bannerTagline.trim() || null,
        bannerBadgeText: bannerBadgeText.trim() || "TOP HIRING",
        selectedJobIds: selectedJobIds.slice(0, 5),
      });
      onClose();
    } catch {
      // Toast error handled by useSpotlightBanner
    }
  };

  return (
    <form
      id="spotlight-banner-form"
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col flex-1 overflow-hidden"
    >
      <div className="p-6 space-y-6 overflow-y-auto">
        <SpotlightBannerPreview
          config={config}
          bannerCoverUrl={bannerCoverUrl}
          bannerCity={bannerCity}
          bannerTagline={bannerTagline}
          bannerBadgeText={bannerBadgeText}
          previewJobs={previewJobs}
        />

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="bannerCoverUrl"
              className="text-sm font-semibold text-text-primary"
            >
              Ảnh nền cột trái Banner (tùy chọn)
            </label>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleUploadFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingCover}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-primary/30 bg-primary-light/60 text-primary text-xs font-semibold hover:bg-primary-light transition-colors disabled:opacity-60"
              >
                {isUploadingCover ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <ImagePlus size={14} />
                )}
                <span>
                  {isUploadingCover ? "Đang tải lên..." : "Tải ảnh từ máy"}
                </span>
              </button>
              {bannerCoverUrl && (
                <button
                  type="button"
                  onClick={() => setBannerCoverUrl("")}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border-default text-xs font-medium text-text-secondary hover:bg-surface-muted transition-colors"
                >
                  <RotateCcw size={13} />
                  <span>Dùng nền mặc định</span>
                </button>
              )}
            </div>
          </div>
          <input
            id="bannerCoverUrl"
            type="text"
            maxLength={255}
            value={bannerCoverUrl}
            onChange={(e) => {
              setBannerCoverUrl(e.target.value);
              if (bannerCoverUrlError) {
                setBannerCoverUrlError(
                  validateUrl(e.target.value, {
                    required: false,
                    label: "đường dẫn ảnh nền",
                    maxLength: 255,
                  }),
                );
              }
            }}
            onBlur={() =>
              setBannerCoverUrlError(
                validateUrl(bannerCoverUrl, {
                  required: false,
                  label: "đường dẫn ảnh nền",
                  maxLength: 255,
                }),
              )
            }
            placeholder="https://... hoặc bấm 'Tải ảnh từ máy' (JPG, PNG, WEBP <= 5MB)"
            className={cn(
              "w-full h-10 px-3.5 rounded-lg border bg-surface-page text-sm text-text-primary placeholder:text-text-placeholder focus:outline-none focus:bg-surface-card transition-colors",
              bannerCoverUrlError
                ? "border-danger bg-danger-soft/20 focus:border-danger focus:ring-2 focus:ring-danger/20"
                : "border-border-default focus:border-primary",
            )}
            {...getFieldA11yProps("bannerCoverUrl", bannerCoverUrlError)}
          />
          <FieldError id="bannerCoverUrl-error" message={bannerCoverUrlError} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="banner-city-input"
              className="block text-sm font-semibold text-text-primary mb-1.5"
            >
              Thành phố hiển thị
            </label>
            <input
              id="banner-city-input"
              type="text"
              maxLength={100}
              value={bannerCity}
              onChange={(e) => setBannerCity(e.target.value)}
              placeholder={
                config.defaultCity || "Ví dụ: Hà Nội, TP. Hồ Chí Minh..."
              }
              className="w-full h-10 px-3.5 rounded-lg border border-border-default bg-surface-page text-sm text-text-primary placeholder:text-text-placeholder focus:outline-none focus:border-primary focus:bg-surface-card transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="banner-badge-input"
              className="block text-sm font-semibold text-text-primary mb-1.5"
            >
              Nhãn nổi bật bên cạnh tên công ty
            </label>
            <input
              id="banner-badge-input"
              type="text"
              maxLength={40}
              value={bannerBadgeText}
              onChange={(e) => setBannerBadgeText(e.target.value)}
              placeholder="TOP HIRING"
              className="w-full h-10 px-3.5 rounded-lg border border-border-default bg-surface-page text-sm text-text-primary placeholder:text-text-placeholder focus:outline-none focus:border-primary focus:bg-surface-card transition-colors"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="banner-tagline-input"
              className="text-sm font-semibold text-text-primary"
            >
              Slogan / Mô tả nổi bật
            </label>
            <span className="text-xs text-text-muted tabular-nums">
              {bannerTagline.length}/200
            </span>
          </div>
          <textarea
            id="banner-tagline-input"
            rows={2}
            maxLength={200}
            value={bannerTagline}
            onChange={(e) => setBannerTagline(e.target.value)}
            placeholder="Ví dụ: Ngân hàng số hàng đầu Việt Nam — Gia nhập đội ngũ hơn 1.000 kỹ sư công nghệ"
            className="w-full px-3.5 py-2.5 rounded-lg border border-border-default bg-surface-page text-sm text-text-primary placeholder:text-text-placeholder focus:outline-none focus:border-primary focus:bg-surface-card transition-colors resize-none"
          />
        </div>

        <SpotlightBannerJobSelector
          availableJobs={availableJobs}
          selectedJobIds={selectedJobIds}
          onToggleJob={handleToggleJob}
          onMoveJob={handleMoveJob}
          onClearAll={() => setSelectedJobIds([])}
        />
      </div>

      <div className="px-6 py-4 border-t border-border-default bg-surface-card flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          disabled={isSaving}
          className="px-4 py-2 rounded-lg border border-border-default text-sm font-semibold text-text-secondary hover:bg-surface-muted transition-colors disabled:opacity-50"
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={isSaving || isUploadingCover}
          className="inline-flex items-center gap-2 px-6 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold transition-colors shadow-xs disabled:opacity-60"
        >
          {isSaving && <Loader2 size={15} className="animate-spin" />}
          <span>{isSaving ? "Đang lưu..." : "Lưu cấu hình Banner"}</span>
        </button>
      </div>
    </form>
  );
}
