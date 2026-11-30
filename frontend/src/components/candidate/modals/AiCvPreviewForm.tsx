"use client";

import { AlertCircle, Plus, X } from "lucide-react";
import type { ParsedCvData } from "@viecngon/types";
import { Button } from "@/components/ui/Button";
import AiCvTimelineEditors from "./AiCvTimelineEditors";

interface AiCvPreviewFormProps {
  formData: ParsedCvData;
  newSkillInput: string;
  replaceExisting: boolean;
  setAsDefaultCv: boolean;
  onChangeFormData: (data: ParsedCvData) => void;
  onChangeNewSkillInput: (val: string) => void;
  onAddSkill: () => void;
  onChangeReplaceExisting: (val: boolean) => void;
  onChangeSetAsDefaultCv: (val: boolean) => void;
}

const INPUT_CLASS =
  "w-full h-10 px-3 text-sm border border-border-default rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 bg-surface-card";

export default function AiCvPreviewForm({
  formData,
  newSkillInput,
  replaceExisting,
  setAsDefaultCv,
  onChangeFormData,
  onChangeNewSkillInput,
  onAddSkill,
  onChangeReplaceExisting,
  onChangeSetAsDefaultCv,
}: AiCvPreviewFormProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-warning-light border border-warning-border text-warning-text text-xs">
        <AlertCircle size={16} className="shrink-0 mt-0.5" />
        <span>
          Vui lòng kiểm tra và chỉnh sửa lại thông tin AI vừa bóc tách trước khi
          bấm <strong>Lưu vào Hồ sơ</strong>.
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="ai-cv-fullName"
            className="block text-xs font-semibold text-text-secondary mb-1"
          >
            Họ và tên
          </label>
          <input
            id="ai-cv-fullName"
            type="text"
            value={formData.fullName ?? ""}
            onChange={(e) =>
              onChangeFormData({ ...formData, fullName: e.target.value })
            }
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label
            htmlFor="ai-cv-profession"
            className="block text-xs font-semibold text-text-secondary mb-1"
          >
            Chức danh / Chuyên môn
          </label>
          <input
            id="ai-cv-profession"
            type="text"
            value={formData.profession ?? ""}
            onChange={(e) =>
              onChangeFormData({ ...formData, profession: e.target.value })
            }
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label
            htmlFor="ai-cv-phoneNumber"
            className="block text-xs font-semibold text-text-secondary mb-1"
          >
            Số điện thoại
          </label>
          <input
            id="ai-cv-phoneNumber"
            type="text"
            value={formData.phoneNumber ?? ""}
            onChange={(e) =>
              onChangeFormData({ ...formData, phoneNumber: e.target.value })
            }
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label
            htmlFor="ai-cv-yearsOfExperience"
            className="block text-xs font-semibold text-text-secondary mb-1"
          >
            Số năm kinh nghiệm
          </label>
          <input
            id="ai-cv-yearsOfExperience"
            type="number"
            min={0}
            value={formData.yearsOfExperience ?? 0}
            onChange={(e) =>
              onChangeFormData({
                ...formData,
                yearsOfExperience: Number(e.target.value) || 0,
              })
            }
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label
            htmlFor="ai-cv-dateOfBirth"
            className="block text-xs font-semibold text-text-secondary mb-1"
          >
            Ngày sinh (YYYY-MM-DD)
          </label>
          <input
            id="ai-cv-dateOfBirth"
            type="text"
            value={formData.dateOfBirth ?? ""}
            onChange={(e) =>
              onChangeFormData({
                ...formData,
                dateOfBirth: e.target.value || null,
              })
            }
            placeholder="1999-05-20"
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label
            htmlFor="ai-cv-address"
            className="block text-xs font-semibold text-text-secondary mb-1"
          >
            Địa chỉ
          </label>
          <input
            id="ai-cv-address"
            type="text"
            value={formData.address ?? ""}
            onChange={(e) =>
              onChangeFormData({ ...formData, address: e.target.value })
            }
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="ai-cv-aboutMe"
          className="block text-xs font-semibold text-text-secondary mb-1"
        >
          Giới thiệu bản thân
        </label>
        <textarea
          id="ai-cv-aboutMe"
          rows={3}
          value={formData.aboutMe ?? ""}
          onChange={(e) =>
            onChangeFormData({ ...formData, aboutMe: e.target.value })
          }
          className="w-full px-3 py-2 text-sm border border-border-default rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-text-secondary mb-2">
          Kỹ năng ({formData.skills.length})
        </label>
        <div className="flex flex-wrap gap-2 mb-2.5">
          {formData.skills.map((skill, idx) => (
            <span
              key={`${skill.skillName}-${idx}`}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-light text-primary text-xs font-medium"
            >
              {skill.skillName}
              <button
                type="button"
                onClick={() =>
                  onChangeFormData({
                    ...formData,
                    skills: formData.skills.filter((_, i) => i !== idx),
                  })
                }
                className="hover:text-danger-text cursor-pointer"
              >
                <X size={13} />
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={newSkillInput}
            onChange={(e) => onChangeNewSkillInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onAddSkill();
              }
            }}
            placeholder="Thêm kỹ năng (VD: Docker, Next.js...)"
            className="flex-1 h-9 px-3 text-sm border border-border-default rounded-lg focus:outline-none focus:border-primary"
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onAddSkill}
          >
            <Plus size={14} />
            Thêm
          </Button>
        </div>
      </div>

      <AiCvTimelineEditors
        experiences={formData.experiences}
        educations={formData.educations}
        onChangeExperiences={(experiences) =>
          onChangeFormData({ ...formData, experiences })
        }
        onChangeEducations={(educations) =>
          onChangeFormData({ ...formData, educations })
        }
      />

      <div className="pt-3 border-t border-border-subtle space-y-2">
        <label className="flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
          <input
            type="checkbox"
            checked={replaceExisting}
            onChange={(e) => onChangeReplaceExisting(e.target.checked)}
            className="rounded border-border-default text-primary focus:ring-primary"
          />
          <span>
            Ghi đè danh sách kinh nghiệm, học vấn, kỹ năng cũ bằng dữ liệu mới
          </span>
        </label>
        <label className="flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
          <input
            type="checkbox"
            checked={setAsDefaultCv}
            onChange={(e) => onChangeSetAsDefaultCv(e.target.checked)}
            className="rounded border-border-default text-primary focus:ring-primary"
          />
          <span>Đặt file CV PDF vừa tải lên làm CV mặc định</span>
        </label>
      </div>
    </div>
  );
}
