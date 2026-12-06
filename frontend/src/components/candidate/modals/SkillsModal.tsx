"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import toast from "react-hot-toast";
import type { CandidateSkillItem } from "@viecngon/types";
import { Button } from "@/components/ui/Button";
import { useReplaceCandidateSkills } from "@/hooks/candidate/useCandidateSkillsLanguages";
import { useAllSkill } from "@/hooks/useGetAllSkill";

interface SkillsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSkills: CandidateSkillItem[];
}

const MAX_SKILLS = 30;

export default function SkillsModal({
  isOpen,
  onClose,
  initialSkills,
}: SkillsModalProps) {
  const { allSkill } = useAllSkill();
  const { mutate: replaceSkills, isPending } = useReplaceCandidateSkills();

  const [skills, setSkills] = useState<
    Array<{ name: string; level?: string | null }>
  >(() =>
    initialSkills.map((s) => ({
      name: s.skillName,
      level: s.level ?? null,
    })),
  );
  const [skillInput, setSkillInput] = useState("");
  const [levelInput, setLevelInput] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isPending) onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isOpen, isPending, onClose]);

  const suggestions = useMemo(() => {
    const query = skillInput.trim().toLowerCase();
    const existingSet = new Set(skills.map((s) => s.name.toLowerCase()));
    return (allSkill ?? [])
      .filter((s) => !existingSet.has(s.name.toLowerCase()))
      .filter((s) => (query ? s.name.toLowerCase().includes(query) : true))
      .slice(0, 12);
  }, [allSkill, skillInput, skills]);

  if (!isOpen) return null;

  const handleAddSkill = (rawName: string, rawLevel?: string) => {
    const name = rawName.trim();
    if (!name) return;
    if (name.length > 100) {
      toast.error("Tên kỹ năng tối đa 100 ký tự.");
      return;
    }
    if (skills.some((s) => s.name.toLowerCase() === name.toLowerCase())) {
      toast("Kỹ năng này đã có trong danh sách.");
      setSkillInput("");
      return;
    }
    if (skills.length >= MAX_SKILLS) {
      toast.error(`Tối đa ${MAX_SKILLS} kỹ năng trên hồ sơ.`);
      return;
    }
    const cleanLevel = rawLevel?.trim().slice(0, 50) || null;
    setSkills((prev) => [...prev, { name, level: cleanLevel }]);
    setSkillInput("");
    setLevelInput("");
  };

  const handleRemoveSkill = (name: string) => {
    setSkills((prev) =>
      prev.filter((s) => s.name.toLowerCase() !== name.toLowerCase()),
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    replaceSkills(
      { skills },
      {
        onSuccess: () => onClose(),
      },
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quản lý kỹ năng chuyên môn"
      className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-primary-dark/50 backdrop-blur-xs"
      onClick={() => !isPending && onClose()}
    >
      <div
        className="bg-surface-card rounded-2xl w-full max-w-xl shadow-xl border border-border-default overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-border-default flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-text-main">
              Cập nhật kỹ năng chuyên môn
            </h3>
            <p className="text-xs text-text-muted mt-0.5">
              Chọn từ gợi ý hoặc nhập kỹ năng mới rồi nhấn Enter (tối đa{" "}
              {MAX_SKILLS}).
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng modal kỹ năng"
            onClick={() => !isPending && onClose()}
            className="p-1.5 rounded-full text-text-subtle hover:text-text-main hover:bg-surface-subtle cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddSkill(skillInput, levelInput);
                }
              }}
              placeholder="VD: TypeScript, Docker, Kubernetes..."
              aria-label="Tên kỹ năng"
              className="sm:col-span-6 h-10 px-3.5 rounded-lg border border-border-default bg-surface-page text-sm text-text-main outline-none focus:border-primary"
            />
            <input
              type="text"
              value={levelInput}
              onChange={(e) => setLevelInput(e.target.value)}
              placeholder="Trình độ (tùy chọn)"
              aria-label="Trình độ kỹ năng"
              className="sm:col-span-4 h-10 px-3.5 rounded-lg border border-border-default bg-surface-page text-sm text-text-main outline-none focus:border-primary"
            />
            <button
              type="button"
              onClick={() => handleAddSkill(skillInput, levelInput)}
              className="sm:col-span-2 h-10 px-3 rounded-lg bg-primary-light text-primary hover:bg-primary-subtle font-semibold text-sm inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus size={15} />
              <span>Thêm</span>
            </button>
          </div>

          {suggestions.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">
                Gợi ý phổ biến
              </p>
              <div className="flex flex-wrap gap-1.5">
                {suggestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleAddSkill(item.name)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-border-default bg-surface-page text-xs font-medium text-text-secondary hover:border-primary hover:text-primary transition-colors cursor-pointer"
                  >
                    <Plus size={12} />
                    <span>{item.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">
              Kỹ năng đã chọn ({skills.length}/{MAX_SKILLS})
            </p>
            {skills.length === 0 ? (
              <p className="text-sm text-text-muted italic">
                Chưa chọn kỹ năng nào.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2 max-h-44 overflow-y-auto p-1">
                {skills.map((skill) => (
                  <span
                    key={skill.name}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-primary/30 bg-primary-light/60 text-xs font-semibold text-primary"
                  >
                    <span>
                      {skill.name}
                      {skill.level ? ` (${skill.level})` : ""}
                    </span>
                    <button
                      type="button"
                      aria-label={`Xóa kỹ năng ${skill.name}`}
                      onClick={() => handleRemoveSkill(skill.name)}
                      className="rounded-full p-0.5 hover:bg-primary/15 cursor-pointer"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-border-default flex justify-end gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={isPending}
            >
              Huỷ
            </Button>
            <Button type="submit" isLoading={isPending} loadingText="Đang lưu...">
              Lưu kỹ năng
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
