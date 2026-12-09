import { BadRequestException, Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type {
  AdminAuditCleanupResponse,
  AdminAuditLogItem,
  AdminAuditLogListResponse,
  AdminAuditLogSummary,
  AuditLogExportFormat,
} from '@viecngon/types';
import { AuditLogService } from 'src/audit/audit-log.service';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  AUDIT_EXPORT_MAX_ROWS,
  buildAuditLogsCsvBuffer,
  buildAuditLogsExcelBuffer,
} from './admin-audit-logs.exporter';
import type { QueryAdminAuditLogsDto } from './dto/query-admin-audit-logs.dto';

function parseDateFilter(raw?: string, endOfDay = false): Date | null {
  if (!raw?.trim()) return null;
  const trimmed = raw.trim();
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? new Date(`${trimmed}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}`)
    : new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function safeParseMetadata(
  raw?: string | null,
): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function mapAuditRow(row: {
  maLog: string;
  actorId: string | null;
  actorEmail: string | null;
  actorRole: string;
  action: string;
  module: string;
  entityType: string | null;
  entityId: string | null;
  summary: string;
  status: string;
  severity: string;
  ipAddress: string | null;
  userAgent: string | null;
  requestId: string | null;
  metadataJson: string | null;
  ngayTao: Date;
}): AdminAuditLogItem {
  return {
    id: row.maLog,
    actorId: row.actorId,
    actorEmail: row.actorEmail,
    actorRole: row.actorRole,
    action: row.action,
    module: row.module,
    entityType: row.entityType,
    entityId: row.entityId,
    summary: row.summary,
    status: row.status,
    severity: row.severity,
    ipAddress: row.ipAddress,
    userAgent: row.userAgent,
    requestId: row.requestId,
    metadata: safeParseMetadata(row.metadataJson),
    createdAt: row.ngayTao.toISOString(),
  };
}

@Injectable()
export class AdminAuditLogsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  private buildWhere(
    query: QueryAdminAuditLogsDto,
  ): Prisma.NhatKyHoatDongWhereInput {
    const where: Prisma.NhatKyHoatDongWhereInput = {};
    const keyword = query.q?.trim();

    if (keyword) {
      where.OR = [
        { actorEmail: { contains: keyword } },
        { action: { contains: keyword } },
        { summary: { contains: keyword } },
        { entityId: { contains: keyword } },
        { ipAddress: { contains: keyword } },
      ];
    }

    if (query.actorRole && query.actorRole !== 'ALL') {
      where.actorRole = query.actorRole.trim().toUpperCase();
    }
    if (query.module && query.module !== 'ALL') {
      where.module = query.module.trim().toUpperCase();
    }
    if (query.severity && query.severity !== 'ALL') {
      where.severity = query.severity.trim().toUpperCase();
    }
    if (query.status && query.status !== 'ALL') {
      where.status = query.status.trim().toUpperCase();
    }

    const from = parseDateFilter(query.fromDate, false);
    const to = parseDateFilter(query.toDate, true);
    if (from || to) {
      where.ngayTao = {
        ...(from ? { gte: from } : {}),
        ...(to ? { lte: to } : {}),
      };
    }

    return where;
  }

  private async getSummary(
    where: Prisma.NhatKyHoatDongWhereInput,
  ): Promise<AdminAuditLogSummary> {
    const [total, securityAlerts, adminActions, failedActions] =
      await Promise.all([
        this.prisma.nhatKyHoatDong.count({ where }),
        this.prisma.nhatKyHoatDong.count({
          where: { ...where, severity: { in: ['WARN', 'CRITICAL'] } },
        }),
        this.prisma.nhatKyHoatDong.count({
          where: { ...where, actorRole: 'ADMIN' },
        }),
        this.prisma.nhatKyHoatDong.count({
          where: { ...where, status: 'FAILED' },
        }),
      ]);

    return { total, securityAlerts, adminActions, failedActions };
  }

  async findAll(
    query: QueryAdminAuditLogsDto,
  ): Promise<AdminAuditLogListResponse> {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const skip = (page - 1) * limit;
    const where = this.buildWhere(query);

    const [rows, summary] = await Promise.all([
      this.prisma.nhatKyHoatDong.findMany({
        where,
        orderBy: { ngayTao: 'desc' },
        skip,
        take: limit,
      }),
      this.getSummary(where),
    ]);

    return {
      items: rows.map(mapAuditRow),
      total: summary.total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(summary.total / limit)),
      summary,
    };
  }

  async exportLogs(
    query: QueryAdminAuditLogsDto,
    format: AuditLogExportFormat,
    adminUser?: { id?: string; email?: string },
  ): Promise<{
    buffer: Buffer;
    filename: string;
    contentType: string;
    truncated: boolean;
    totalMatching: number;
    maxRows: number;
  }> {
    const where = this.buildWhere(query);
    const [rows, summary] = await Promise.all([
      this.prisma.nhatKyHoatDong.findMany({
        where,
        orderBy: { ngayTao: 'desc' },
        take: AUDIT_EXPORT_MAX_ROWS,
      }),
      this.getSummary(where),
    ]);

    const items = rows.map(mapAuditRow);
    const totalMatching = summary.total;
    const truncated = totalMatching > AUDIT_EXPORT_MAX_ROWS;
    const now = new Date();
    const stamp = `${now.getFullYear()}${`0${now.getMonth() + 1}`.slice(-2)}${`0${now.getDate()}`.slice(-2)}-${`0${now.getHours()}`.slice(-2)}${`0${now.getMinutes()}`.slice(-2)}`;

    const filterParts = [
      query.module && query.module !== 'ALL' ? `Module=${query.module}` : '',
      query.actorRole && query.actorRole !== 'ALL'
        ? `Role=${query.actorRole}`
        : '',
      query.severity && query.severity !== 'ALL'
        ? `Severity=${query.severity}`
        : '',
      query.status && query.status !== 'ALL' ? `Status=${query.status}` : '',
      query.fromDate ? `From=${query.fromDate}` : '',
      query.toDate ? `To=${query.toDate}` : '',
      query.q?.trim() ? `Keyword="${query.q.trim()}"` : '',
    ].filter(Boolean);

    const filterSummary =
      filterParts.length > 0 ? filterParts.join(' | ') : 'Tất cả nhật ký';

    void this.auditLog.record({
      action: 'EXPORT_AUDIT_LOGS',
      module: 'SYSTEM',
      entityType: 'AUDIT_LOG',
      actorId: adminUser?.id,
      actorEmail: adminUser?.email,
      actorRole: 'ADMIN',
      summary: `Admin xuất ${items.length}/${totalMatching} bản ghi nhật ký hệ thống (${format.toUpperCase()}).`,
      metadata: {
        format,
        exportedRows: items.length,
        totalMatching,
        truncated,
        filterSummary,
      },
    });

    if (format === 'csv') {
      return {
        buffer: buildAuditLogsCsvBuffer(items),
        filename: `viecngon-audit-logs-${stamp}.csv`,
        contentType: 'text/csv; charset=utf-8',
        truncated,
        totalMatching,
        maxRows: AUDIT_EXPORT_MAX_ROWS,
      };
    }

    const buffer = await buildAuditLogsExcelBuffer({
      items,
      summary,
      filterSummary,
      exportedBy: adminUser?.email || 'Admin',
    });

    return {
      buffer,
      filename: `viecngon-audit-logs-${stamp}.xlsx`,
      contentType:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      truncated,
      totalMatching,
      maxRows: AUDIT_EXPORT_MAX_ROWS,
    };
  }

  async cleanupOldLogs(
    retentionDays = 180,
    adminUser?: { id?: string; email?: string; isScheduled?: boolean },
  ): Promise<AdminAuditCleanupResponse> {
    const safeDays = Math.floor(Number(retentionDays));
    if (Number.isNaN(safeDays) || safeDays < 30 || safeDays > 3650) {
      throw new BadRequestException(
        'Thời gian lưu trữ nhật ký phải nằm trong khoảng 30 đến 3650 ngày.',
      );
    }

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - safeDays);

    const deleted = await this.prisma.nhatKyHoatDong.deleteMany({
      where: { ngayTao: { lt: cutoff } },
    });

    const isScheduled = Boolean(adminUser?.isScheduled);
    if (!isScheduled || deleted.count > 0) {
      void this.auditLog.record({
        action: isScheduled
          ? 'SYSTEM_AUDIT_RETENTION_CLEANUP'
          : 'ADMIN_CLEANUP_AUDIT_LOGS',
        module: 'SYSTEM',
        entityType: 'AUDIT_LOG',
        actorId: adminUser?.id,
        actorEmail: adminUser?.email,
        actorRole: isScheduled ? 'SYSTEM' : 'ADMIN',
        severity: deleted.count > 0 ? 'WARN' : 'INFO',
        summary: `${isScheduled ? 'Hệ thống tự động' : 'Admin'} dọn ${deleted.count} bản ghi Audit Log cũ hơn ${safeDays} ngày.`,
        metadata: {
          retentionDays: safeDays,
          cutoffDate: cutoff.toISOString(),
          deletedCount: deleted.count,
        },
      });
    }

    return {
      deletedCount: deleted.count,
      retentionDays: safeDays,
      cutoffDate: cutoff.toISOString(),
      message: `Đã dọn ${deleted.count.toLocaleString('vi-VN')} bản ghi nhật ký cũ hơn ${safeDays} ngày.`,
    };
  }
}
