"use client";

import React from "react";
import type { AdminAuditLogItem } from "@viecngon/types";
import { Copy, Globe, Monitor, Shield, User, X } from "lucide-react";
import toast from "react-hot-toast";
import { StatusBadge, type BadgeTone } from "@/components/ui/StatusBadge";

interface AdminAuditLogDetailDrawerProps {
  item: AdminAuditLogItem | null;
  onClose: () => void;
}

const SEVERITY_TONES: Record<string, BadgeTone> = {
  INFO: "info",
  WARN: "warning",
  CRITICAL: "danger",
};

export default function AdminAuditLogDetailDrawer({
  item,
  onClose,
}: AdminAuditLogDetailDrawerProps) {
  if (!item) return null;

  const formattedTime = new Date(item.createdAt).toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const metadataText = item.metadata
    ? JSON.stringify(item.metadata, null, 2)
    : null;

  const handleCopyJson = async () => {
    const payload = JSON.stringify(item, null, 2);
    await navigator.clipboard.writeText(payload).catch(() => null);
    toast.success("Đã sao chép chi tiết log (JSON)");
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs">
      <div className="w-full max-w-xl bg-surface-card h-full shadow-2xl border-l border-border-default flex flex-col">
        <div className="px-6 py-4 border-b border-border-default bg-surface-muted flex items-center justify-between">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-text-primary">
              Chi tiết nhật ký hoạt động
            </h2>
            <p className="text-xs font-mono text-text-muted mt-0.5">
              ID: {item.id}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết log"
            className="p-1.5 rounded-full text-text-muted hover:text-text-primary hover:bg-surface-subtle transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              type="custom"
              tone={SEVERITY_TONES[item.severity] ?? "neutral"}
              label={item.severity}
            />
            <StatusBadge
              type="custom"
              tone={item.status === "SUCCESS" ? "success" : "danger"}
              label={item.status === "SUCCESS" ? "Thành công" : "Thất bại"}
            />
            <span className="text-xs text-text-muted ml-auto tabular-nums">
              {formattedTime}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-surface-subtle border border-border-default">
            <p className="text-xs font-semibold text-text-muted uppercase mb-1">
              Mô tả sự kiện
            </p>
            <p className="text-sm font-medium text-text-primary leading-relaxed">
              {item.summary}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg border border-border-default space-y-1">
              <span className="text-text-muted flex items-center gap-1">
                <User size={13} /> Người thực hiện
              </span>
              <p className="font-semibold text-text-primary break-all">
                {item.actorEmail || "Hệ thống"}
              </p>
              <p className="text-text-muted">
                Vai trò: <strong className="text-text-primary">{item.actorRole}</strong>
              </p>
              {item.actorId && (
                <p className="font-mono text-[11px] text-text-subtle break-all">
                  {item.actorId}
                </p>
              )}
            </div>

            <div className="p-3 rounded-lg border border-border-default space-y-1">
              <span className="text-text-muted flex items-center gap-1">
                <Shield size={13} /> Nghiệp vụ & Đối tượng
              </span>
              <p className="font-semibold text-primary">{item.module}</p>
              <p className="font-mono text-text-primary break-all">
                {item.action}
              </p>
              {item.entityType && (
                <p className="font-mono text-[11px] text-text-muted break-all">
                  {item.entityType}
                  {item.entityId ? `: ${item.entityId}` : ""}
                </p>
              )}
            </div>

            <div className="p-3 rounded-lg border border-border-default space-y-1">
              <span className="text-text-muted flex items-center gap-1">
                <Globe size={13} /> Địa chỉ IP & Request
              </span>
              <p className="font-mono font-semibold text-text-primary">
                {item.ipAddress || "Không xác định"}
              </p>
              {item.requestId && (
                <p className="font-mono text-[11px] text-text-subtle break-all">
                  Req: {item.requestId}
                </p>
              )}
            </div>

            <div className="p-3 rounded-lg border border-border-default space-y-1">
              <span className="text-text-muted flex items-center gap-1">
                <Monitor size={13} /> Trình duyệt / Thiết bị
              </span>
              <p className="text-xs text-text-secondary break-all line-clamp-3">
                {item.userAgent || "Không có User-Agent"}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-text-muted uppercase">
                Metadata (Before / After / Chi tiết)
              </span>
              <button
                type="button"
                onClick={() => void handleCopyJson()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
              >
                <Copy size={13} />
                Sao chép JSON
              </button>
            </div>
            {metadataText ? (
              <pre className="p-4 rounded-xl bg-surface-muted border border-border-default text-xs font-mono text-text-primary overflow-x-auto leading-relaxed">
                {metadataText}
              </pre>
            ) : (
              <p className="text-xs text-text-muted italic p-3 rounded-lg bg-surface-page border border-border-subtle">
                Không có metadata đính kèm cho sự kiện này.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
