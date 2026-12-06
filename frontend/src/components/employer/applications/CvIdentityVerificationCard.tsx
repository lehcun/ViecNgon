"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import type { CvIdentityCheckResult } from "@viecngon/types";

interface CvIdentityVerificationCardProps {
  identityCheck?: CvIdentityCheckResult | null;
}

export default function CvIdentityVerificationCard({
  identityCheck,
}: CvIdentityVerificationCardProps) {
  if (!identityCheck || identityCheck.status !== "MISMATCH") {
    return null;
  }

  return (
    <section
      aria-label="Cần xác minh danh tính (Reference Check)"
      className="bg-warning-soft border border-warning-border rounded-xl p-5 space-y-3.5 shadow-xs"
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-full bg-warning-light text-warning-text border border-warning-border flex items-center justify-center shrink-0">
          <AlertTriangle size={18} />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-bold text-warning-text">
            Cần xác minh danh tính (Reference Check)
          </h2>
          <p className="text-xs sm:text-sm text-text-secondary mt-0.5 leading-relaxed">
            Thông tin trích xuất từ CV PDF có sự khác biệt so với hồ sơ tài
            khoản ViecNgon của ứng viên. Bạn nên đối chiếu kỹ trước khi sắp xếp
            phỏng vấn.
          </p>
        </div>
      </div>

      {identityCheck.mismatches.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-warning-border bg-surface-card">
          <div className="grid grid-cols-12 gap-2 px-3.5 py-2 bg-warning-light/60 border-b border-warning-border text-[11px] font-bold uppercase tracking-wide text-warning-text">
            <span className="col-span-3">Trường thông tin</span>
            <span className="col-span-4">Hồ sơ tài khoản</span>
            <span className="col-span-5">Đọc từ CV PDF</span>
          </div>
          <div className="divide-y divide-border-subtle">
            {identityCheck.mismatches.map((item) => (
              <div
                key={item.field}
                className="grid grid-cols-12 gap-2 px-3.5 py-2.5 text-xs items-center"
              >
                <span className="col-span-3 font-semibold text-text-main">
                  {item.label}
                </span>
                <span className="col-span-4 text-text-secondary break-all">
                  {item.profileValue}
                </span>
                <span className="col-span-5 font-medium text-warning-text break-all">
                  {item.cvValue || "Không khớp"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
