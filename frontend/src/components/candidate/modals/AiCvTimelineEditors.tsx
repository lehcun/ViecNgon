"use client";

import { Trash2 } from "lucide-react";
import type { ParsedCvData } from "@viecngon/types";

interface AiCvTimelineEditorsProps {
  experiences: ParsedCvData["experiences"];
  educations: ParsedCvData["educations"];
  onChangeExperiences: (experiences: ParsedCvData["experiences"]) => void;
  onChangeEducations: (educations: ParsedCvData["educations"]) => void;
}

export default function AiCvTimelineEditors({
  experiences,
  educations,
  onChangeExperiences,
  onChangeEducations,
}: AiCvTimelineEditorsProps) {
  return (
    <>
      <div>
        <label className="block text-xs font-semibold text-text-secondary mb-2">
          Kinh nghiệm làm việc ({experiences.length})
        </label>
        <div className="space-y-3">
          {experiences.map((exp, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-xl border border-border-default bg-surface-subtle/50 space-y-2.5"
            >
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-text-muted">
                  Kinh nghiệm #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChangeExperiences(experiences.filter((_, i) => i !== idx))
                  }
                  className="text-danger-text hover:underline text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 size={13} /> Xóa
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={exp.companyName}
                  onChange={(e) => {
                    const updated = [...experiences];
                    updated[idx] = { ...exp, companyName: e.target.value };
                    onChangeExperiences(updated);
                  }}
                  placeholder="Tên công ty"
                  className="h-9 px-2.5 text-sm border border-border-default rounded-lg bg-surface-card"
                />
                <input
                  type="text"
                  value={exp.position}
                  onChange={(e) => {
                    const updated = [...experiences];
                    updated[idx] = { ...exp, position: e.target.value };
                    onChangeExperiences(updated);
                  }}
                  placeholder="Vị trí"
                  className="h-9 px-2.5 text-sm border border-border-default rounded-lg bg-surface-card"
                />
                <input
                  type="text"
                  value={exp.startDate}
                  onChange={(e) => {
                    const updated = [...experiences];
                    updated[idx] = { ...exp, startDate: e.target.value };
                    onChangeExperiences(updated);
                  }}
                  placeholder="Bắt đầu (YYYY-MM-DD)"
                  className="h-9 px-2.5 text-sm border border-border-default rounded-lg bg-surface-card"
                />
                <input
                  type="text"
                  value={exp.endDate ?? ""}
                  onChange={(e) => {
                    const updated = [...experiences];
                    updated[idx] = {
                      ...exp,
                      endDate: e.target.value || null,
                    };
                    onChangeExperiences(updated);
                  }}
                  placeholder="Kết thúc (để trống nếu Hiện tại)"
                  className="h-9 px-2.5 text-sm border border-border-default rounded-lg bg-surface-card"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-text-secondary mb-2">
          Học vấn ({educations.length})
        </label>
        <div className="space-y-3">
          {educations.map((edu, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-xl border border-border-default bg-surface-subtle/50 space-y-2.5"
            >
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-text-muted">
                  Học vấn #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChangeEducations(educations.filter((_, i) => i !== idx))
                  }
                  className="text-danger-text hover:underline text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 size={13} /> Xóa
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={edu.schoolName}
                  onChange={(e) => {
                    const updated = [...educations];
                    updated[idx] = { ...edu, schoolName: e.target.value };
                    onChangeEducations(updated);
                  }}
                  placeholder="Tên trường"
                  className="h-9 px-2.5 text-sm border border-border-default rounded-lg bg-surface-card"
                />
                <input
                  type="text"
                  value={edu.major}
                  onChange={(e) => {
                    const updated = [...educations];
                    updated[idx] = { ...edu, major: e.target.value };
                    onChangeEducations(updated);
                  }}
                  placeholder="Chuyên ngành"
                  className="h-9 px-2.5 text-sm border border-border-default rounded-lg bg-surface-card"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
