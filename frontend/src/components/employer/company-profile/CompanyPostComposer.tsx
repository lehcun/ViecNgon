"use client";

import React, { useRef } from "react";
import Image from "next/image";
import { Loader2, Trash2, Upload, X } from "lucide-react";

interface CompanyPostComposerProps {
  editingPostId: string | null;
  tieuDe: string;
  anhBiaUrl: string;
  noiDung: string;
  isUploadingCover: boolean;
  isSavingPost: boolean;
  onChangeTieuDe: (val: string) => void;
  onChangeAnhBiaUrl: (val: string) => void;
  onChangeNoiDung: (val: string) => void;
  onUploadCover: (file: File | undefined) => Promise<void>;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
}

export default function CompanyPostComposer({
  editingPostId,
  tieuDe,
  anhBiaUrl,
  noiDung,
  isUploadingCover,
  isSavingPost,
  onChangeTieuDe,
  onChangeAnhBiaUrl,
  onChangeNoiDung,
  onUploadCover,
  onSubmit,
  onCancel,
}: CompanyPostComposerProps) {
  const coverInputRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <input
        ref={coverInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          void onUploadCover(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <form
        onSubmit={onSubmit}
        className="rounded-xl border border-primary-subtle bg-surface-page p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-text-primary">
            {editingPostId ? "Chỉnh sửa bài viết" : "Soạn bài viết mới"}
          </h4>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Đóng khung soạn bài viết"
            className="p-1 text-text-muted hover:text-text-primary transition"
          >
            <X size={16} />
          </button>
        </div>

        <div>
          <label
            htmlFor="company-post-title"
            className="block text-xs font-semibold text-text-secondary mb-1.5"
          >
            Tiêu đề bài viết <span className="text-danger">*</span>
          </label>
          <input
            id="company-post-title"
            type="text"
            maxLength={255}
            value={tieuDe}
            onChange={(e) => onChangeTieuDe(e.target.value)}
            placeholder="VD: Hành trình chuyển đổi kiến trúc Microservices tại đội ngũ Engineering..."
            className="w-full px-3.5 py-2 border border-border-default rounded-lg text-sm bg-surface-card text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>

        <div>
          <span className="block text-xs font-semibold text-text-secondary mb-1.5">
            Ảnh bìa bài viết (Không bắt buộc)
          </span>
          {anhBiaUrl ? (
            <div className="relative h-44 w-full sm:w-80 rounded-xl overflow-hidden border border-border-default bg-surface-muted">
              <Image
                src={anhBiaUrl}
                alt="Ảnh bìa bài viết"
                fill
                unoptimized
                sizes="320px"
                className="object-cover"
              />
              <button
                type="button"
                onClick={() => onChangeAnhBiaUrl("")}
                aria-label="Xóa ảnh bìa"
                className="absolute top-2 right-2 p-1.5 rounded-full bg-black/65 hover:bg-danger text-white transition"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => coverInputRef.current?.click()}
              disabled={isUploadingCover}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-dashed border-border-strong bg-surface-card hover:border-primary text-xs font-semibold text-text-secondary hover:text-primary transition"
            >
              {isUploadingCover ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Upload size={14} />
              )}
              <span>Tải ảnh bìa (tối đa 5MB)</span>
            </button>
          )}
        </div>

        <div>
          <label
            htmlFor="company-post-content"
            className="block text-xs font-semibold text-text-secondary mb-1.5"
          >
            Nội dung chi tiết <span className="text-danger">*</span>
          </label>
          <textarea
            id="company-post-content"
            rows={4}
            value={noiDung}
            onChange={(e) => onChangeNoiDung(e.target.value)}
            placeholder="Chia sẻ câu chuyện văn hóa, bài toán kỹ thuật hoặc tin tức sự kiện của công ty..."
            className="w-full p-3.5 border border-border-default rounded-lg text-sm bg-surface-card text-text-primary leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-y"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-border-default bg-surface-card hover:bg-surface-muted text-xs font-semibold text-text-secondary transition"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={isSavingPost}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover disabled:bg-primary-disabled text-white text-xs font-semibold transition"
          >
            {isSavingPost && <Loader2 size={14} className="animate-spin" />}
            <span>{editingPostId ? "Cập nhật bài viết" : "Đăng bài viết"}</span>
          </button>
        </div>
      </form>
    </>
  );
}
