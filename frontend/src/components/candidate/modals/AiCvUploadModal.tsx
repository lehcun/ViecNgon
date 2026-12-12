"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  X,
  UploadCloud,
  Sparkles,
  FileText,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";
import { ParsedCvData } from "@viecngon/types";
import { useParseCv } from "@/hooks/candidate/useParseCv";
import { useApplyParsedCv } from "@/hooks/candidate/useApplyParsedCv";
import { AiConsentNoticeBox } from "@/components/candidate/AiConsentModal";
import { Button } from "@/components/ui/Button";
import AiCvPreviewForm from "./AiCvPreviewForm";

interface AiCvUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  hasAiConsent?: boolean;
}

type Step = "UPLOAD" | "PROCESSING" | "PREVIEW";

export default function AiCvUploadModal({
  isOpen,
  onClose,
  hasAiConsent = false,
}: AiCvUploadModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const progressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previewTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [step, setStep] = useState<Step>("UPLOAD");
  const [progressStep, setProgressStep] = useState<1 | 2 | 3>(1);
  const [isDragging, setIsDragging] = useState(false);
  const [aiConsented, setAiConsented] = useState(hasAiConsent);

  const [formData, setFormData] = useState<ParsedCvData | null>(null);
  const [uploadedFileMeta, setUploadedFileMeta] = useState<{
    fileName: string;
    fileUrl: string;
  } | null>(null);
  const [newSkillInput, setNewSkillInput] = useState("");
  const [setAsDefaultCv, setSetAsDefaultCv] = useState(true);
  const [replaceExisting, setReplaceExisting] = useState(true);

  const { mutateAsync: parseCv } = useParseCv();
  const { mutateAsync: applyParsedCv, isPending: isSaving } =
    useApplyParsedCv();

  const clearTimers = () => {
    if (progressTimerRef.current) {
      clearTimeout(progressTimerRef.current);
      progressTimerRef.current = null;
    }
    if (previewTimerRef.current) {
      clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
    }
  };

  useEffect(() => () => clearTimers(), []);

  if (!isOpen) return null;

  const isBusy = isSaving || step === "PROCESSING";

  const resetAndClose = () => {
    if (isBusy) return;
    clearTimers();
    setStep("UPLOAD");
    setProgressStep(1);
    setFormData(null);
    setUploadedFileMeta(null);
    setNewSkillInput("");
    setAiConsented(hasAiConsent);
    onClose();
  };

  const handleFileProcess = async (file: File) => {
    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      toast.error("Chỉ hỗ trợ file định dạng PDF.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Kích thước file PDF tối đa là 5MB.");
      return;
    }
    if (!hasAiConsent && !aiConsented) {
      toast.error(
        "Vui lòng tick đồng ý chia sẻ dữ liệu với Google Gemini AI trước khi phân tích CV.",
      );
      return;
    }

    clearTimers();
    setStep("PROCESSING");
    setProgressStep(1);

    progressTimerRef.current = setTimeout(() => setProgressStep(2), 800);

    try {
      const res = await parseCv({
        file,
        aiConsentAccepted: hasAiConsent || aiConsented,
      });
      clearTimers();
      setProgressStep(3);
      setFormData(res.parsedData);
      setUploadedFileMeta(res.uploadedFile);
      previewTimerRef.current = setTimeout(() => setStep("PREVIEW"), 350);
    } catch {
      clearTimers();
      setStep("UPLOAD");
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFileProcess(file);
  };

  const handleAddSkill = () => {
    if (!formData || !newSkillInput.trim()) return;
    const trimmed = newSkillInput.trim();
    const exists = formData.skills.some(
      (s) => s.skillName.toLowerCase() === trimmed.toLowerCase(),
    );
    if (!exists) {
      setFormData({
        ...formData,
        skills: [...formData.skills, { skillName: trimmed, level: null }],
      });
    }
    setNewSkillInput("");
  };

  const handleSaveProfile = async () => {
    if (!formData || isSaving) return;
    try {
      await applyParsedCv({
        ...formData,
        fileName: uploadedFileMeta?.fileName,
        fileUrl: uploadedFileMeta?.fileUrl,
        setAsDefaultCv,
        replaceExisting,
      });
      clearTimers();
      setStep("UPLOAD");
      setProgressStep(1);
      setFormData(null);
      setUploadedFileMeta(null);
      setNewSkillInput("");
      setAiConsented(hasAiConsent);
      onClose();
    } catch {
      // Toast error handled by useApplyParsedCv
    }
  };

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center bg-primary-dark/60 backdrop-blur-xs p-4">
      <div className="bg-surface-card rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden border border-border-default">
        <div className="px-6 py-4 border-b border-border-subtle flex items-center justify-between bg-surface-subtle/60">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-ai-light border border-ai-border text-ai flex items-center justify-center">
              <Sparkles size={18} />
            </div>
            <div>
              <h3 className="font-bold text-text-main text-base">
                Tải lên CV để AI tự động điền hồ sơ
              </h3>
              <p className="text-xs text-text-muted">
                Hỗ trợ file PDF (tối đa 5MB), bóc tách thông minh bằng Gemini AI
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            disabled={isBusy}
            className="p-1.5 rounded-lg text-text-subtle hover:text-text-main hover:bg-surface-subtle transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            aria-label="Đóng"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {step === "UPLOAD" && !hasAiConsent && (
            <AiConsentNoticeBox
              checked={aiConsented}
              onChange={setAiConsented}
            />
          )}

          {step === "UPLOAD" && (
            <button
              type="button"
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => {
                if (!hasAiConsent && !aiConsented) {
                  toast.error(
                    "Vui lòng tick đồng ý chia sẻ dữ liệu với Google Gemini AI trước khi phân tích CV.",
                  );
                  return;
                }
                fileInputRef.current?.click();
              }}
              className={`w-full border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all ${
                isDragging
                  ? "border-ai bg-ai-light/60"
                  : "border-border-default hover:border-ai/60 hover:bg-surface-subtle/60"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFileProcess(file);
                }}
              />
              <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-ai-light border border-ai-border text-ai flex items-center justify-center">
                <UploadCloud size={28} />
              </div>
              <p className="font-semibold text-text-main mb-1">
                Kéo thả file CV PDF vào đây hoặc bấm để chọn file
              </p>
              <p className="text-xs text-text-muted">
                Khuyên dùng CV PDF xuất từ Word, Canva, TopCV (không phải file
                ảnh scan)
              </p>
            </button>
          )}

          {step === "PROCESSING" && (
            <div className="py-10 max-w-md mx-auto space-y-6">
              <div className="flex flex-col items-center text-center">
                <Loader2 size={38} className="animate-spin text-ai mb-3" />
                <p className="font-bold text-text-main">
                  Đang xử lý CV của bạn...
                </p>
                <p className="text-xs text-text-muted mt-1">
                  Quá trình này thường mất khoảng 5–10 giây
                </p>
              </div>

              <div className="space-y-3">
                {[
                  { id: 1, label: "Đang đọc văn bản từ file PDF" },
                  { id: 2, label: "AI đang phân tích kỹ năng & kinh nghiệm" },
                  { id: 3, label: "Chuẩn bị dữ liệu điền vào hồ sơ" },
                ].map((item) => {
                  const done = progressStep > item.id;
                  const active = progressStep === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center gap-3 p-3 rounded-xl border text-sm ${
                        done
                          ? "bg-success-light border-success-border text-success-text"
                          : active
                            ? "bg-ai-light border-ai-border text-ai font-medium"
                            : "bg-surface-subtle border-border-default text-text-subtle"
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 size={18} />
                      ) : active ? (
                        <Loader2 size={18} className="animate-spin" />
                      ) : (
                        <FileText size={18} />
                      )}
                      <span>{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {step === "PREVIEW" && formData && (
            <AiCvPreviewForm
              formData={formData}
              newSkillInput={newSkillInput}
              replaceExisting={replaceExisting}
              setAsDefaultCv={setAsDefaultCv}
              onChangeFormData={setFormData}
              onChangeNewSkillInput={setNewSkillInput}
              onAddSkill={handleAddSkill}
              onChangeReplaceExisting={setReplaceExisting}
              onChangeSetAsDefaultCv={setSetAsDefaultCv}
            />
          )}
        </div>

        <div className="px-6 py-4 border-t border-border-subtle bg-surface-subtle/60 flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="ghost"
            onClick={resetAndClose}
            disabled={isBusy}
          >
            Hủy
          </Button>
          {step === "PREVIEW" && (
            <Button
              type="button"
              onClick={handleSaveProfile}
              isLoading={isSaving}
              loadingText="Đang lưu..."
            >
              Lưu vào Hồ sơ
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
