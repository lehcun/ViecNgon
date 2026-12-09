import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AdminAuditCleanupPayload,
  AdminAuditCleanupResponse,
  AdminAuditLogListResponse,
  AdminAuditLogQueryParams,
  AuditLogExportFormat,
} from "@viecngon/types";
import toast from "react-hot-toast";
import { API_BASE_URL } from "@/lib/env";
import { adminAuditLogKeys } from "@/queries/queryKeys";

function buildAuditLogSearchParams(
  params: AdminAuditLogQueryParams,
): URLSearchParams {
  const qs = new URLSearchParams();
  if (params.page) qs.set("page", String(params.page));
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.q?.trim()) qs.set("q", params.q.trim());
  if (params.actorRole && params.actorRole !== "ALL") {
    qs.set("actorRole", params.actorRole);
  }
  if (params.module && params.module !== "ALL") {
    qs.set("module", params.module);
  }
  if (params.severity && params.severity !== "ALL") {
    qs.set("severity", params.severity);
  }
  if (params.status && params.status !== "ALL") {
    qs.set("status", params.status);
  }
  if (params.fromDate) qs.set("fromDate", params.fromDate);
  if (params.toDate) qs.set("toDate", params.toDate);
  return qs;
}

function parseDownloadFilename(
  headerValue: string | null,
  fallback: string,
): string {
  if (!headerValue) return fallback;
  const match = /filename="?([^";]+)"?/i.exec(headerValue);
  return match?.[1]?.trim() || fallback;
}

export function useAdminAuditLogs(params: AdminAuditLogQueryParams) {
  return useQuery<AdminAuditLogListResponse>({
    queryKey: adminAuditLogKeys.list(params),
    queryFn: async () => {
      const qs = buildAuditLogSearchParams(params);
      const res = await fetch(
        `${API_BASE_URL}/admin/audit-logs?${qs.toString()}`,
        {
          method: "GET",
          credentials: "include",
        },
      );
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(
          body?.message || "Không thể tải nhật ký hoạt động hệ thống.",
        );
      }
      return res.json();
    },
    staleTime: 30_000,
  });
}

export interface ExportAuditLogsResult {
  filename: string;
  truncated: boolean;
  totalMatching: number;
  maxRows: number;
}

export function useExportAdminAuditLogs() {
  const queryClient = useQueryClient();

  return useMutation<
    ExportAuditLogsResult,
    Error,
    { params: AdminAuditLogQueryParams; format: AuditLogExportFormat }
  >({
    mutationFn: async ({ params, format }) => {
      const qs = buildAuditLogSearchParams({
        ...params,
        page: undefined,
        limit: undefined,
      });
      qs.set("format", format);

      const res = await fetch(
        `${API_BASE_URL}/admin/audit-logs/export?${qs.toString()}`,
        {
          method: "GET",
          credentials: "include",
        },
      );

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message || "Xuất file nhật ký thất bại.");
      }

      const truncated = res.headers.get("x-export-truncated") === "true";
      const totalMatching = Number(
        res.headers.get("x-export-total-count") || "0",
      );
      const maxRows = Number(res.headers.get("x-export-max-rows") || "10000");

      const blob = await res.blob();
      const filename = parseDownloadFilename(
        res.headers.get("content-disposition"),
        `viecngon-audit-logs.${format}`,
      );

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      return { filename, truncated, totalMatching, maxRows };
    },
    onSuccess: (result) => {
      if (result.truncated) {
        toast(
          `Đã tải ${result.filename} (${result.maxRows.toLocaleString("vi-VN")}/${result.totalMatching.toLocaleString("vi-VN")} dòng). Vui lòng thu hẹp bộ lọc ngày để xuất hết dữ liệu.`,
          { duration: 6000 },
        );
      } else {
        toast.success(`Đã tải xuống ${result.filename}`);
      }
      void queryClient.invalidateQueries({ queryKey: adminAuditLogKeys.all });
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });
}

export function useCleanupAdminAuditLogs() {
  const queryClient = useQueryClient();

  return useMutation<
    AdminAuditCleanupResponse,
    Error,
    AdminAuditCleanupPayload
  >({
    mutationFn: async (payload) => {
      const res = await fetch(`${API_BASE_URL}/admin/audit-logs/cleanup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(
          body?.message || "Không thể dọn dẹp nhật ký hoạt động cũ.",
        );
      }
      return res.json();
    },
    onSuccess: (data) => {
      toast.success(data.message);
      void queryClient.invalidateQueries({ queryKey: adminAuditLogKeys.all });
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });
}
