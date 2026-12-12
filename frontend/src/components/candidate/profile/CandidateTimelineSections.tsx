"use client";

import { Edit3, PlusCircle, Trash2, Briefcase, GraduationCap } from "lucide-react";
import type { CandidateProfileResponse } from "@viecngon/types";
import { sanitizeRichHtml } from "@/lib/formatters";

interface CandidateTimelineSectionsProps {
  experiences: CandidateProfileResponse["experiences"];
  educations: CandidateProfileResponse["educations"];
  onAddExperience: () => void;
  onEditExperience: (item: CandidateProfileResponse["experiences"][number]) => void;
  onDeleteExperience: (item: CandidateProfileResponse["experiences"][number]) => void;
  onAddEducation: () => void;
  onEditEducation: (item: CandidateProfileResponse["educations"][number]) => void;
  onDeleteEducation: (item: CandidateProfileResponse["educations"][number]) => void;
}

export default function CandidateTimelineSections({
  experiences,
  educations,
  onAddExperience,
  onEditExperience,
  onDeleteExperience,
  onAddEducation,
  onEditEducation,
  onDeleteEducation,
}: CandidateTimelineSectionsProps) {
  return (
    <>
      <div className="bg-surface-card rounded-xl border border-border-default p-6 sm:p-7 shadow-xs">
        <div className="flex items-center justify-between mb-5 border-b border-border-subtle pb-3.5">
          <div className="flex items-center gap-2">
            <Briefcase size={19} className="text-primary" />
            <h2 className="text-lg font-bold text-text-main">
              Kinh nghiệm làm việc
            </h2>
          </div>
          <button
            type="button"
            onClick={onAddExperience}
            className="text-primary hover:bg-primary-light px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1 text-sm font-semibold cursor-pointer"
          >
            <PlusCircle size={18} />
            <span>Thêm mới</span>
          </button>
        </div>

        {experiences?.length > 0 ? (
          experiences.map((item) => (
            <div
              key={item.id}
              className="group relative mb-5 last:mb-0 border-b border-dashed border-border-subtle pb-5 last:border-none last:pb-0"
            >
              <div className="flex justify-between items-start mb-1">
                <h3 className="font-bold text-text-main text-base">
                  {item.position}
                </h3>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => onEditExperience(item)}
                    className="text-text-subtle hover:text-primary p-1.5 rounded-lg hover:bg-surface-subtle cursor-pointer"
                    title="Sửa"
                  >
                    <Edit3 size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteExperience(item)}
                    className="text-text-subtle hover:text-danger-text p-1.5 rounded-lg hover:bg-danger-soft cursor-pointer"
                    title="Xoá"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <p className="text-sm text-text-secondary font-medium mb-1">
                {item.companyName}
              </p>

              <p className="text-xs text-text-muted mb-2 uppercase font-medium">
                {item.startDate} - {item.endDate ? item.endDate : "HIỆN TẠI"}
              </p>

              {item.description && (
                <div
                  className="text-sm text-text-secondary prose prose-sm max-w-none mt-2 leading-relaxed"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeRichHtml(item.description),
                  }}
                />
              )}
            </div>
          ))
        ) : (
          <p className="text-sm text-text-muted italic">
            Chưa có thông tin kinh nghiệm làm việc.
          </p>
        )}
      </div>

      <div className="bg-surface-card rounded-xl border border-border-default p-6 sm:p-7 shadow-xs">
        <div className="flex items-center justify-between mb-5 border-b border-border-subtle pb-3.5">
          <div className="flex items-center gap-2">
            <GraduationCap size={19} className="text-primary" />
            <h2 className="text-lg font-bold text-text-main">Học vấn</h2>
          </div>
          <button
            type="button"
            onClick={onAddEducation}
            className="text-primary hover:bg-primary-light px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1 text-sm font-semibold cursor-pointer"
          >
            <PlusCircle size={18} />
            <span>Thêm mới</span>
          </button>
        </div>

        {educations?.length > 0 ? (
          educations.map((item) => (
            <div
              key={item.id}
              className="group relative mb-5 last:mb-0 border-b border-dashed border-border-subtle pb-5 last:border-none last:pb-0"
            >
              <div className="flex justify-between items-start mb-1">
                <h3 className="font-bold text-text-main text-base">
                  {item.schoolName}
                </h3>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => onEditEducation(item)}
                    className="text-text-subtle hover:text-primary p-1.5 rounded-lg hover:bg-surface-subtle cursor-pointer"
                    title="Sửa"
                  >
                    <Edit3 size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteEducation(item)}
                    className="text-text-subtle hover:text-danger-text p-1.5 rounded-lg hover:bg-danger-soft cursor-pointer"
                    title="Xoá"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <p className="text-sm text-text-secondary font-medium mb-1">
                {item.major}
              </p>

              <p className="text-xs text-text-muted mb-1.5 uppercase font-medium">
                {item.startDate} - {item.endDate ? item.endDate : "HIỆN TẠI"}
              </p>

              {item.gpa && (
                <p className="text-sm text-text-secondary font-medium">
                  GPA: <span className="text-text-main">{item.gpa}</span>
                </p>
              )}
            </div>
          ))
        ) : (
          <p className="text-sm text-text-muted italic">
            Chưa có thông tin học vấn.
          </p>
        )}
      </div>
    </>
  );
}
