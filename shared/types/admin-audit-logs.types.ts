export type AuditLogSeverity = 'INFO' | 'WARN' | 'CRITICAL';

export type AuditLogStatus = 'SUCCESS' | 'FAILED';

export type AuditLogModule =
  | 'AUTH'
  | 'USER'
  | 'JOB'
  | 'APPLICATION'
  | 'PACKAGE'
  | 'REVIEW'
  | 'SYSTEM';

export type AuditLogExportFormat = 'xlsx' | 'csv';

export interface AdminAuditLogItem {
  id: string;
  actorId: string | null;
  actorEmail: string | null;
  actorRole: string;
  action: string;
  module: AuditLogModule | string;
  entityType: string | null;
  entityId: string | null;
  summary: string;
  status: AuditLogStatus | string;
  severity: AuditLogSeverity | string;
  ipAddress: string | null;
  userAgent: string | null;
  requestId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface AdminAuditLogSummary {
  total: number;
  securityAlerts: number;
  adminActions: number;
  failedActions: number;
}

export interface AdminAuditLogQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  actorRole?: string;
  module?: string;
  severity?: string;
  status?: string;
  fromDate?: string;
  toDate?: string;
}

export interface AdminAuditLogListResponse {
  items: AdminAuditLogItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  summary: AdminAuditLogSummary;
}

export interface AdminAuditCleanupPayload {
  retentionDays?: number;
}

export interface AdminAuditCleanupResponse {
  deletedCount: number;
  retentionDays: number;
  cutoffDate: string;
  message: string;
}
