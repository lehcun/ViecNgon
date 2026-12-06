"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { LanguageItem } from "@viecngon/types";
import { Button } from "@/components/ui/Button";
import { FieldError, FormLabel, getInputClassName } from "@/components/ui/FormField";
import {
  useCreateCandidateLanguage,
  useUpdateCandidateLanguage,
} from "@/hooks/candidate/useCandidateSkillsLanguages";

interface LanguageModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: LanguageItem | null;
}

const LANGUAGE_PRESETS = [
  "Tiếng Anh",
  "Tiếng Nhật",
  "Tiếng Hàn",
  "Tiếng Trung",
  "Tiếng Pháp",
  "Tiếng Đức",
];

export default function LanguageModal({
  isOpen,
  onClose,
  initialData,
}: LanguageModalProps) {
  const { mutate: createLanguage, isPending: isCreating } =
    useCreateCandidateLanguage();
  const { mutate: updateLanguage, isPending: isUpdating } =
    useUpdateCandidateLanguage();
  const isPending = isCreating || isUpdating;

  const [name, setName] = useState(initialData?.name || "Tiếng Anh");
  const [proficiency, setProficiency] = useState(
    initialData?.proficiency || "",
  );
  const [errors, setErrors] = useState<{ name?: string; proficiency?: string }>(
    {},
  );

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isPending) onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isOpen, isPending, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanProf = proficiency.trim();
    const nextErrors: { name?: string; proficiency?: string } = {};

    if (!cleanName) nextErrors.name = "Vui lòng nhập tên ngoại ngữ.";
    if (!cleanProf) {
      nextErrors.proficiency =
        "Vui lòng nhập trình độ (VD: IELTS 7.0, JLPT N2, Giao tiếp tốt).";
    }
    if (nextErrors.name || nextErrors.proficiency) {
      setErrors(nextErrors);
      return;
    }

    if (initialData?.id) {
      updateLanguage(
        {
          id: initialData.id,
          payload: { name: cleanName, proficiency: cleanProf },
        },
        { onSuccess: () => onClose() },
      );
      return;
    }

    createLanguage(
      { name: cleanName, proficiency: cleanProf },
      { onSuccess: () => onClose() },
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={initialData ? "Cập nhật ngoại ngữ" : "Thêm ngoại ngữ"}
      className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-primary-dark/50 backdrop-blur-xs"
      onClick={() => !isPending && onClose()}
    >
      <div
        className="bg-surface-card rounded-2xl w-full max-w-md shadow-xl border border-border-default overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-border-default flex items-center justify-between">
          <h3 className="text-lg font-bold text-text-main">
            {initialData ? "Cập nhật ngoại ngữ" : "Thêm ngoại ngữ"}
          </h3>
          <button
            type="button"
            aria-label="Đóng modal ngoại ngữ"
            onClick={() => !isPending && onClose()}
            className="p-1.5 rounded-full text-text-subtle hover:text-text-main hover:bg-surface-subtle cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <p className="text-xs font-medium text-text-muted mb-2">
              Gợi ý nhanh:
            </p>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {LANGUAGE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setName(preset)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium border cursor-pointer transition-colors ${
                    name === preset
                      ? "bg-primary-light border-primary text-primary font-semibold"
                      : "bg-surface-page border-border-default text-text-secondary hover:border-border-strong"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <FormLabel htmlFor="lang-name" required>
              Ngoại ngữ
            </FormLabel>
            <input
              id="lang-name"
              type="text"
              maxLength={50}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder="VD: Tiếng Anh, Tiếng Nhật..."
              className={getInputClassName({
                hasError: Boolean(errors.name),
                className: "h-10 px-3.5",
              })}
            />
            <FieldError id="lang-name-error" message={errors.name} />
          </div>

          <div>
            <FormLabel htmlFor="lang-proficiency" required>
              Trình độ / Chứng chỉ
            </FormLabel>
            <input
              id="lang-proficiency"
              type="text"
              maxLength={50}
              value={proficiency}
              onChange={(e) => {
                setProficiency(e.target.value);
                setErrors((prev) => ({ ...prev, proficiency: undefined }));
              }}
              placeholder="VD: IELTS 7.0, JLPT N2, Đọc hiểu tài liệu..."
              className={getInputClassName({
                hasError: Boolean(errors.proficiency),
                className: "h-10 px-3.5",
              })}
            />
            <FieldError
              id="lang-proficiency-error"
              message={errors.proficiency}
            />
          </div>

          <div className="pt-3 border-t border-border-default flex justify-end gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={isPending}
            >
              Huỷ
            </Button>
            <Button type="submit" isLoading={isPending} loadingText="Đang lưu...">
              {initialData ? "Cập nhật" : "Lưu ngoại ngữ"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
