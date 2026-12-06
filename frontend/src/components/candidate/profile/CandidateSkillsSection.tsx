"use client";

import React, { useState } from "react";
import { Code2, Edit3 } from "lucide-react";
import type { CandidateSkillItem } from "@viecngon/types";
import SkillsModal from "@/components/candidate/modals/SkillsModal";

interface CandidateSkillsSectionProps {
  skills: CandidateSkillItem[];
}

export default function CandidateSkillsSection({
  skills,
}: CandidateSkillsSectionProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <div
        id="skills-section"
        className="bg-surface-card rounded-xl border border-border-default p-6 sm:p-7 shadow-xs"
      >
        <div className="flex items-center justify-between mb-4 border-b border-border-subtle pb-3.5">
          <div className="flex items-center gap-2">
            <Code2 size={19} className="text-primary" />
            <h2 className="text-lg font-bold text-text-main">Kỹ năng</h2>
          </div>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="text-primary hover:bg-primary-light px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 text-sm font-semibold cursor-pointer"
          >
            <Edit3 size={15} />
            <span>Quản lý kỹ năng</span>
          </button>
        </div>

        {skills && skills.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {skills.map((skill) => (
              <span
                key={skill.skillId}
                className="inline-flex items-center px-3 py-1.5 rounded-full border border-border-default text-sm text-text-main bg-surface-subtle/60 hover:border-primary/40 transition-colors cursor-default"
              >
                <strong>{skill.skillName}</strong>
                {skill.level && (
                  <span className="text-text-muted ml-1.5 text-xs font-medium">
                    ({skill.level})
                  </span>
                )}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-sm text-text-muted italic">
            Chưa có thông tin kỹ năng. Hãy bấm &ldquo;Quản lý kỹ năng&rdquo; để
            cập nhật các công nghệ bạn sử dụng.
          </p>
        )}
      </div>

      {isModalOpen && (
        <SkillsModal
          key={`skills-${skills.map((s) => s.skillId).join("-")}`}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          initialSkills={skills}
        />
      )}
    </>
  );
}
