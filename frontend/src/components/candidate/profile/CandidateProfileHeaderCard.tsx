"use client";

import Link from "next/link";
import Image from "next/image";
import {
  Camera,
  Edit3,
  Mail,
  Phone,
  Calendar,
  User,
  MapPin,
  Link as LinkIcon,
} from "lucide-react";
import { formatDateVN, sanitizeRichHtml, toSafeHttpUrl } from "@/lib/formatters";
import type { CandidateProfileResponse } from "@viecngon/types";

interface CandidateProfileHeaderCardProps {
  candidateProfile: CandidateProfileResponse;
  candidateDisplayName: string;
  onEditInfo: () => void;
  onEditAboutMe: () => void;
  onTriggerAvatarUpload: () => void;
}

export default function CandidateProfileHeaderCard({
  candidateProfile,
  candidateDisplayName,
  onEditInfo,
  onEditAboutMe,
  onTriggerAvatarUpload,
}: CandidateProfileHeaderCardProps) {
  return (
    <>
      <div className="bg-surface-card rounded-xl border border-border-default p-6 sm:p-7 shadow-xs relative">
        <button
          type="button"
          onClick={onEditInfo}
          className="absolute top-5 right-5 text-text-subtle hover:text-primary transition-colors p-2 rounded-lg hover:bg-surface-subtle cursor-pointer"
          title="Chỉnh sửa thông tin cơ bản"
        >
          <Edit3 size={18} />
        </button>

        <div className="flex items-center gap-5 mb-6 pr-8">
          <div className="relative shrink-0">
            {candidateProfile.avatarUrl ? (
              <div className="relative w-20 h-20 rounded-full overflow-hidden border border-border-default shadow-xs">
                <Image
                  src={candidateProfile.avatarUrl}
                  alt={candidateDisplayName}
                  fill
                  unoptimized
                  sizes="80px"
                  className="object-cover"
                />
              </div>
            ) : (
              <div className="w-20 h-20 bg-primary text-white rounded-full flex items-center justify-center text-2xl font-bold shadow-xs">
                {candidateDisplayName.charAt(0).toUpperCase()}
              </div>
            )}

            <button
              type="button"
              onClick={onTriggerAvatarUpload}
              title="Cập nhật ảnh đại diện"
              aria-label="Cập nhật ảnh đại diện"
              className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-surface-card border border-border-default text-text-secondary hover:text-primary shadow-sm flex items-center justify-center transition cursor-pointer"
            >
              <Camera size={14} />
            </button>
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-text-main truncate">
              {candidateDisplayName}
            </h1>
            <p className="text-text-secondary font-medium text-sm mt-1 truncate">
              {candidateProfile.profession || "Chưa cập nhật chuyên môn"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3.5 gap-x-6 pt-5 border-t border-border-subtle">
          <div className="flex items-center gap-2.5 text-sm text-text-secondary">
            <Mail size={16} className="text-text-subtle shrink-0" />
            <span className="truncate">{candidateProfile.account.email}</span>
          </div>
          <div className="flex items-center gap-2.5 text-sm text-text-secondary">
            <Phone size={16} className="text-text-subtle shrink-0" />
            <span>
              {candidateProfile.account.phoneNumber || "Chưa cập nhật SĐT"}
            </span>
          </div>
          <div className="flex items-center gap-2.5 text-sm text-text-secondary">
            <Calendar size={16} className="text-text-subtle shrink-0" />
            <span>
              {candidateProfile.dateOfBirth
                ? formatDateVN(candidateProfile.dateOfBirth)
                : "Chưa cập nhật"}
            </span>
          </div>
          <div className="flex items-center gap-2.5 text-sm text-text-secondary">
            <User size={16} className="text-text-subtle shrink-0" />
            <span>{candidateProfile.gender || "Chưa cập nhật"}</span>
          </div>
          <div className="flex items-center gap-2.5 text-sm text-text-secondary">
            <MapPin size={16} className="text-text-subtle shrink-0" />
            <span className="truncate">
              {candidateProfile.address || "Chưa cập nhật địa chỉ"}
            </span>
          </div>
          <div className="flex items-center gap-2.5 text-sm text-text-secondary">
            <LinkIcon size={16} className="text-text-subtle shrink-0" />
            {(() => {
              const rawLink = candidateProfile.personalLink || candidateProfile.cvUrl || "";
              const safeHref = toSafeHttpUrl(rawLink, true);
              if (safeHref) {
                return (
                  <Link
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline truncate max-w-50"
                  >
                    {rawLink.trim().replace(/^https?:\/\//i, "")}
                  </Link>
                );
              }
              return (
                <span className="text-text-subtle italic">
                  {rawLink ? rawLink : "Chưa cập nhật website / link"}
                </span>
              );
            })()}
          </div>
        </div>
      </div>

      <div className="bg-surface-card rounded-xl border border-border-default p-6 sm:p-7 shadow-xs">
        <div className="flex items-center justify-between mb-4 border-b border-border-subtle pb-3.5">
          <h2 className="text-lg font-bold text-text-main">
            Giới thiệu bản thân
          </h2>
          <button
            type="button"
            onClick={onEditAboutMe}
            className="text-text-subtle hover:text-primary transition-colors p-1.5 rounded-lg hover:bg-surface-subtle cursor-pointer"
            title="Chỉnh sửa giới thiệu bản thân"
          >
            <Edit3 size={18} />
          </button>
        </div>
        {candidateProfile.aboutMe ? (
          <div
            className="prose prose-slate prose-li:marker:text-primary max-w-none text-text-secondary text-sm leading-relaxed"
            dangerouslySetInnerHTML={{
              __html: sanitizeRichHtml(candidateProfile.aboutMe),
            }}
          />
        ) : (
          <p className="text-sm text-text-muted italic">
            Chưa cập nhật phần giới thiệu bản thân. Bấm vào biểu tượng chỉnh sửa
            để bổ sung thông tin thu hút nhà tuyển dụng.
          </p>
        )}
      </div>
    </>
  );
}
