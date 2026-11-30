"use client";

import Link from "next/link";
import {
  Edit3,
  PlusCircle,
  Trash2,
  ExternalLink,
  Award,
  FolderGit2,
} from "lucide-react";
import type { CandidateProfileResponse } from "@viecngon/types";

interface CandidateShowcaseSectionsProps {
  portfolios: CandidateProfileResponse["portfolios"];
  certificates: CandidateProfileResponse["certificates"];
  skills: CandidateProfileResponse["skills"];
  onAddPortfolio: () => void;
  onEditPortfolio: (item: CandidateProfileResponse["portfolios"][number]) => void;
  onDeletePortfolio: (item: CandidateProfileResponse["portfolios"][number]) => void;
  onAddCertificate: () => void;
  onEditCertificate: (item: CandidateProfileResponse["certificates"][number]) => void;
  onDeleteCertificate: (item: CandidateProfileResponse["certificates"][number]) => void;
}

export default function CandidateShowcaseSections({
  portfolios,
  certificates,
  skills,
  onAddPortfolio,
  onEditPortfolio,
  onDeletePortfolio,
  onAddCertificate,
  onEditCertificate,
  onDeleteCertificate,
}: CandidateShowcaseSectionsProps) {
  return (
    <>
      <div className="bg-surface-card rounded-xl border border-border-default p-6 sm:p-7 shadow-xs">
        <div className="flex items-center justify-between mb-5 border-b border-border-subtle pb-3.5">
          <div className="flex items-center gap-2">
            <FolderGit2 size={19} className="text-primary" />
            <h2 className="text-lg font-bold text-text-main">Dự án nổi bật</h2>
          </div>
          <button
            type="button"
            onClick={onAddPortfolio}
            className="text-primary hover:bg-primary-light px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1 text-sm font-semibold cursor-pointer"
          >
            <PlusCircle size={18} />
            <span>Thêm mới</span>
          </button>
        </div>

        {portfolios && portfolios.length > 0 ? (
          portfolios.map((item) => (
            <div
              key={item.id}
              className="group relative mb-5 last:mb-0 border-b border-dashed border-border-subtle pb-5 last:border-none last:pb-0"
            >
              <div className="flex justify-between items-start mb-1">
                <h3 className="font-bold text-text-main text-base">
                  {item.title}
                </h3>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => onEditPortfolio(item)}
                    className="text-text-subtle hover:text-primary p-1.5 rounded-lg hover:bg-surface-subtle cursor-pointer"
                    title="Sửa"
                  >
                    <Edit3 size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePortfolio(item)}
                    className="text-text-subtle hover:text-danger-text p-1.5 rounded-lg hover:bg-danger-soft cursor-pointer"
                    title="Xoá"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              {item.projectUrl && (
                <div className="mb-2">
                  <Link
                    href={
                      item.projectUrl.startsWith("http")
                        ? item.projectUrl
                        : `https://${item.projectUrl}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium"
                  >
                    <ExternalLink size={12} />
                    {item.projectUrl}
                  </Link>
                </div>
              )}

              {item.description && (
                <p className="text-sm text-text-secondary whitespace-pre-line leading-relaxed">
                  {item.description}
                </p>
              )}
            </div>
          ))
        ) : (
          <p className="text-sm text-text-muted italic">
            Chưa có dự án nào được cập nhật. Hãy thêm các dự án tâm đắc của bạn!
          </p>
        )}
      </div>

      <div className="bg-surface-card rounded-xl border border-border-default p-6 sm:p-7 shadow-xs">
        <div className="flex items-center justify-between mb-5 border-b border-border-subtle pb-3.5">
          <div className="flex items-center gap-2">
            <Award size={19} className="text-primary" />
            <h2 className="text-lg font-bold text-text-main">Chứng chỉ</h2>
          </div>
          <button
            type="button"
            onClick={onAddCertificate}
            className="text-primary hover:bg-primary-light px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1 text-sm font-semibold cursor-pointer"
          >
            <PlusCircle size={18} />
            <span>Thêm mới</span>
          </button>
        </div>

        {certificates?.length > 0 ? (
          certificates.map((item) => (
            <div
              key={item.id}
              className="group relative mb-5 last:mb-0 border-b border-dashed border-border-subtle pb-4 last:border-none last:pb-0"
            >
              <div className="flex justify-between items-start mb-1">
                <h3 className="font-bold text-text-main text-base">
                  {item.name}
                </h3>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => onEditCertificate(item)}
                    className="text-text-subtle hover:text-primary p-1.5 rounded-lg hover:bg-surface-subtle cursor-pointer"
                    title="Sửa"
                  >
                    <Edit3 size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCertificate(item)}
                    className="text-text-subtle hover:text-danger-text p-1.5 rounded-lg hover:bg-danger-soft cursor-pointer"
                    title="Xoá"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <p className="text-sm text-text-secondary font-medium mb-1">
                {item.organization}
              </p>

              <p className="text-xs text-text-muted uppercase font-medium">
                {item.issueDate}
                {item.expirationDate
                  ? ` - ${item.expirationDate}`
                  : " - Vô thời hạn"}
              </p>
            </div>
          ))
        ) : (
          <p className="text-sm text-text-muted italic">
            Chưa có thông tin chứng chỉ.
          </p>
        )}
      </div>

      <div
        id="skills-section"
        className="bg-surface-card rounded-xl border border-border-default p-6 sm:p-7 shadow-xs"
      >
        <div className="flex items-center justify-between mb-4 border-b border-border-subtle pb-3.5">
          <h2 className="text-lg font-bold text-text-main">Kỹ năng</h2>
        </div>

        {skills?.length > 0 ? (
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
            Chưa có thông tin kỹ năng.
          </p>
        )}
      </div>
    </>
  );
}
