"use client";

import React, { useRef } from "react";
import Image from "next/image";
import { Camera, Link as LinkIcon, Trash2 } from "lucide-react";
import { FieldError, getFieldA11yProps } from "@/components/ui/FormField";

interface PersonalInfoAvatarColumnProps {
  avatarUrl: string;
  userName: string;
  isAvatarUrlValid: boolean;
  showAvatarInput: boolean;
  avatarUrlError?: string;
  onToggleAvatarInput: () => void;
  onSelectFile: (file: File | undefined) => void;
  onClearAvatar: () => void;
  onChangeAvatarUrl: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlurAvatarUrl: () => void;
}

export default function PersonalInfoAvatarColumn({
  avatarUrl,
  userName,
  isAvatarUrlValid,
  showAvatarInput,
  avatarUrlError,
  onToggleAvatarInput,
  onSelectFile,
  onClearAvatar,
  onChangeAvatarUrl,
  onBlurAvatarUrl,
}: PersonalInfoAvatarColumnProps) {
  const avatarFileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-col items-center gap-4 w-full md:w-1/4">
      <input
        ref={avatarFileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          onSelectFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <button
        type="button"
        onClick={() => avatarFileInputRef.current?.click()}
        title="Tải ảnh đại diện từ máy"
        className="relative group rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {isAvatarUrlValid ? (
          <div className="relative w-32 h-32 rounded-full overflow-hidden shadow-md border-2 border-slate-200">
            <Image
              src={avatarUrl.trim()}
              alt={userName || "Avatar"}
              fill
              unoptimized
              sizes="128px"
              className="object-cover"
            />
          </div>
        ) : (
          <div className="w-32 h-32 rounded-full bg-primary text-white flex items-center justify-center text-5xl font-semibold shadow-md">
            {userName ? userName.charAt(0).toUpperCase() : "U"}
          </div>
        )}
        <span className="absolute inset-0 rounded-full bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
          <Camera size={22} />
        </span>
      </button>

      <div className="flex items-center gap-4 text-sm font-medium">
        <button
          type="button"
          onClick={() => avatarFileInputRef.current?.click()}
          className="flex items-center gap-1 text-primary hover:text-primary-hover transition-colors cursor-pointer"
        >
          <Camera size={16} /> {avatarUrl ? "Đổi ảnh" : "Thêm ảnh"}
        </button>
        {avatarUrl && (
          <button
            type="button"
            onClick={onClearAvatar}
            className="flex items-center gap-1 text-slate-500 hover:text-danger transition-colors cursor-pointer"
          >
            <Trash2 size={16} /> Xoá
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={onToggleAvatarInput}
        className="inline-flex items-center gap-1 text-[11px] font-medium text-text-muted hover:text-primary transition-colors"
      >
        <LinkIcon size={11} />
        <span>{showAvatarInput ? "Ẩn nhập URL" : "Hoặc dán URL ảnh"}</span>
      </button>

      {(showAvatarInput || Boolean(avatarUrlError)) && (
        <div className="w-full mt-2 animate-in fade-in duration-150">
          <label
            htmlFor="avatarUrl"
            className="block text-[11px] text-slate-500 font-medium mb-1 text-center"
          >
            Đường dẫn ảnh (URL)
          </label>
          <input
            id="avatarUrl"
            type="url"
            name="avatarUrl"
            value={avatarUrl}
            onChange={onChangeAvatarUrl}
            onBlur={onBlurAvatarUrl}
            placeholder="https://example.com/avatar.jpg"
            className={`w-full text-xs p-2 border rounded-md outline-none transition-all ${
              avatarUrlError
                ? "border-danger bg-danger-soft/20 focus:border-danger focus:ring-2 focus:ring-danger/20"
                : "border-slate-300 focus:border-primary focus:ring-1 focus:ring-primary"
            }`}
            {...getFieldA11yProps("avatarUrl", avatarUrlError)}
          />
          <FieldError id="avatarUrl-error" message={avatarUrlError} />
        </div>
      )}
    </div>
  );
}
