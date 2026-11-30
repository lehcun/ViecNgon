"use client";

import { Info } from "lucide-react";
import RichTextEditor from "@/components/common/RichTextEditor";
import JobTemplateSelector from "@/components/common/JobTemplateSelector";
import { FieldError } from "@/components/ui/FormField";
import {
  JOB_DESCRIPTION_TEMPLATES,
  JOB_REQUIREMENT_TEMPLATES,
  JOB_BENEFIT_TEMPLATES,
} from "@/constants/job-templates";
import type { JobFormState } from "@viecngon/types";

interface PostJobContentSectionProps {
  formData: JobFormState;
  errors: Partial<Record<keyof JobFormState, string>>;
  onRichTextChange: (
    field: "moTa" | "yeuCauCongViec" | "phucLoi",
    value: string,
  ) => void;
}

export default function PostJobContentSection({
  formData,
  errors,
  onRichTextChange,
}: PostJobContentSectionProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8">
      <div className="flex items-center justify-between mb-6 pb-2 border-b border-slate-100">
        <div>
          <h2 className="text-lg font-bold text-slate-800">
            Chi tiết nội dung tin tuyển dụng
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Sử dụng các mẫu gợi ý có sẵn để tạo nội dung chuẩn đẹp nhanh chóng
            chỉ với 1 click
          </p>
        </div>
      </div>

      <div className="space-y-8">
        <div className="bg-white" id="moTa">
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-semibold text-slate-700">
              Mô tả công việc (Nhiệm vụ, trách nhiệm){" "}
              <span className="text-danger">*</span>
            </label>
            <JobTemplateSelector
              label="Mô tả công việc"
              templates={JOB_DESCRIPTION_TEMPLATES}
              currentContent={formData.moTa}
              onApply={(content) => onRichTextChange("moTa", content)}
            />
          </div>
          <div
            className={errors.moTa ? "rounded-lg ring-1 ring-danger" : undefined}
          >
            <RichTextEditor
              value={formData.moTa}
              onChange={(content) => onRichTextChange("moTa", content)}
            />
          </div>
          <FieldError id="moTa-error" message={errors.moTa} />
        </div>

        <div className="bg-white" id="yeuCauCongViec">
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-semibold text-slate-700">
              Yêu cầu ứng viên (Kỹ năng, bằng cấp, kinh nghiệm){" "}
              <span className="text-danger">*</span>
            </label>
            <JobTemplateSelector
              label="Yêu cầu công việc"
              templates={JOB_REQUIREMENT_TEMPLATES}
              currentContent={formData.yeuCauCongViec}
              onApply={(content) => onRichTextChange("yeuCauCongViec", content)}
            />
          </div>
          <div
            className={
              errors.yeuCauCongViec
                ? "rounded-lg ring-1 ring-danger"
                : undefined
            }
          >
            <RichTextEditor
              value={formData.yeuCauCongViec}
              onChange={(content) => onRichTextChange("yeuCauCongViec", content)}
            />
          </div>
          <FieldError
            id="yeuCauCongViec-error"
            message={errors.yeuCauCongViec}
          />
        </div>

        <div className="bg-white" id="phucLoi">
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-semibold text-slate-700">
              Quyền lợi & Đãi ngộ (Lương tháng 13, BHYT, Thiết bị,...){" "}
              <span className="text-danger">*</span>
            </label>
            <JobTemplateSelector
              label="Quyền lợi & Đãi ngộ"
              templates={JOB_BENEFIT_TEMPLATES}
              currentContent={formData.phucLoi}
              onApply={(content) => onRichTextChange("phucLoi", content)}
            />
          </div>
          <div
            className={
              errors.phucLoi ? "rounded-lg ring-1 ring-danger" : undefined
            }
          >
            <RichTextEditor
              value={formData.phucLoi}
              onChange={(content) => onRichTextChange("phucLoi", content)}
            />
          </div>
          <FieldError id="phucLoi-error" message={errors.phucLoi} />
        </div>
      </div>

      <p className="text-xs text-slate-500 mt-4 flex items-center gap-1.5">
        <Info size={14} className="text-slate-400 shrink-0" />
        Nội dung và định dạng bạn soạn thảo tại đây sẽ được hiển thị nguyên vẹn
        trên trang chi tiết việc làm cho ứng viên.
      </p>
    </div>
  );
}
