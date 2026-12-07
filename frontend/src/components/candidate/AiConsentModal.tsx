"use client";

import React from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";

interface AiConsentModalProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function AiConsentNoticeBox({ checked, onChange }: AiConsentModalProps) {
  return (
    <div className="mb-4 rounded-xl border border-ai-border bg-ai-light/50 p-4 space-y-2.5 text-left">
      <div className="flex items-center gap-2 text-xs font-bold text-ai">
        <Sparkles size={14} className="shrink-0" />
        <span>Đồng ý xử lý dữ liệu CV bằng AI (Nghị định 13/2023/NĐ-CP)</span>
      </div>
      <label className="flex items-start gap-2.5 cursor-pointer select-none">
        <input
          id="ai-data-consent"
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-0.5 w-4 h-4 rounded border-border-default text-primary focus:ring-primary cursor-pointer"
        />
        <span className="text-xs text-text-secondary leading-relaxed">
          Tôi đồng ý cho ViecNgon gửi nội dung tệp CV tới{" "}
          <strong>Google Gemini AI</strong> để bóc tách thông tin tự động và
          lưu trữ bảo mật trên <strong>Cloudinary</strong> theo{" "}
          <Link
            href="/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary font-semibold underline"
          >
            Chính sách bảo mật
          </Link>
          .
        </span>
      </label>
    </div>
  );
}
