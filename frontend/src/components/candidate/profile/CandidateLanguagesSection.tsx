"use client";

import React, { useState } from "react";
import { Edit3, Languages, PlusCircle, Trash2 } from "lucide-react";
import type { LanguageItem } from "@viecngon/types";
import ConfirmDeleteModal from "@/components/candidate/modals/ConfirmDeleteModal";
import LanguageModal from "@/components/candidate/modals/LanguageModal";
import { useDeleteCandidateLanguage } from "@/hooks/candidate/useCandidateSkillsLanguages";

interface CandidateLanguagesSectionProps {
  languages: LanguageItem[];
}

export default function CandidateLanguagesSection({
  languages,
}: CandidateLanguagesSectionProps) {
  const { mutate: deleteLanguage, isPending: isDeleting } =
    useDeleteCandidateLanguage();
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    data: LanguageItem | null;
  }>({ isOpen: false, data: null });
  const [deleteTarget, setDeleteTarget] = useState<LanguageItem | null>(null);

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteLanguage(deleteTarget.id, {
      onSuccess: () => setDeleteTarget(null),
    });
  };

  return (
    <>
      <div
        id="languages-section"
        className="bg-surface-card rounded-xl border border-border-default p-6 sm:p-7 shadow-xs"
      >
        <div className="flex items-center justify-between mb-4 border-b border-border-subtle pb-3.5">
          <div className="flex items-center gap-2">
            <Languages size={19} className="text-primary" />
            <h2 className="text-lg font-bold text-text-main">Ngoại ngữ</h2>
          </div>
          <button
            type="button"
            onClick={() => setModalState({ isOpen: true, data: null })}
            className="text-primary hover:bg-primary-light px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1 text-sm font-semibold cursor-pointer"
          >
            <PlusCircle size={18} />
            <span>Thêm mới</span>
          </button>
        </div>

        {languages && languages.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {languages.map((lang) => (
              <div
                key={lang.id}
                className="group flex items-center justify-between gap-3 rounded-xl border border-border-default bg-surface-page px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-text-main truncate">
                    {lang.name}
                  </p>
                  <p className="text-xs text-text-secondary mt-0.5 truncate">
                    {lang.proficiency}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Sửa ${lang.name}`}
                    onClick={() => setModalState({ isOpen: true, data: lang })}
                    className="p-1.5 rounded-lg text-text-subtle hover:text-primary hover:bg-surface-subtle cursor-pointer"
                  >
                    <Edit3 size={14} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Xóa ${lang.name}`}
                    onClick={() => setDeleteTarget(lang)}
                    className="p-1.5 rounded-lg text-text-subtle hover:text-danger-text hover:bg-danger-soft cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-text-muted italic">
            Chưa cập nhật ngoại ngữ (VD: Tiếng Anh IELTS, Tiếng Nhật JLPT...).
          </p>
        )}
      </div>

      {modalState.isOpen && (
        <LanguageModal
          key={modalState.data?.id || "new-lang"}
          isOpen={modalState.isOpen}
          initialData={modalState.data}
          onClose={() => setModalState({ isOpen: false, data: null })}
        />
      )}

      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isPending={isDeleting}
        title="Xoá ngoại ngữ"
        message={
          deleteTarget
            ? `Bạn có chắc chắn muốn xoá ngoại ngữ "${deleteTarget.name} (${deleteTarget.proficiency})" không?`
            : undefined
        }
      />
    </>
  );
}
