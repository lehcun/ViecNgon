import { Injectable, Logger } from '@nestjs/common';
import type {
  AuditLogModule,
  AuditLogSeverity,
  AuditLogStatus,
} from '@viecngon/types';
import { PrismaService } from 'src/prisma/prisma.service';
import { sanitizeAuditMetadata } from './audit-log.sanitizer';
import { getRequestContext } from './request-context.util';

export interface AuditLogRecordInput {
  action: string;
  module: AuditLogModule;
  summary: string;
  entityType?: string | null;
  entityId?: string | null;
  status?: AuditLogStatus;
  severity?: AuditLogSeverity;
  actorId?: string | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
  metadata?: Record<string, unknown> | null;
}

function clip(value: string | null | undefined, maxLen: number): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLen) : null;
}

@Injectable()
export class AuditLogService {
  private readonly logger = new Logger(AuditLogService.name);

  constructor(private readonly prisma: PrismaService) {}

  async record(input: AuditLogRecordInput): Promise<void> {
    try {
      const ctx = getRequestContext();
      const actorId = clip(input.actorId ?? ctx?.actorId, 50);
      const actorEmail = clip(input.actorEmail ?? ctx?.actorEmail, 100);
      const actorRole = clip(input.actorRole ?? ctx?.actorRole, 20) || 'SYSTEM';
      const ipAddress = clip(input.ipAddress ?? ctx?.ipAddress, 64);
      const userAgent = clip(input.userAgent ?? ctx?.userAgent, 300);
      const requestId = clip(input.requestId ?? ctx?.requestId, 50);

      await this.prisma.nhatKyHoatDong.create({
        data: {
          actorId,
          actorEmail,
          actorRole,
          action: input.action.trim().slice(0, 80),
          module: String(input.module).trim().slice(0, 40),
          entityType: clip(input.entityType, 40),
          entityId: clip(input.entityId, 50),
          summary: input.summary.trim().slice(0, 500),
          status: input.status ?? 'SUCCESS',
          severity: input.severity ?? 'INFO',
          ipAddress,
          userAgent,
          requestId,
          metadataJson: sanitizeAuditMetadata(input.metadata),
        },
      });
    } catch (error) {
      this.logger.warn(
        `Không thể ghi Audit Log (${input.action}): ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}
