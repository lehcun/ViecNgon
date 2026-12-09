import {
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { AdminAuditLogsService } from './admin-audit-logs.service';

const RETENTION_INTERVAL_MS = 24 * 60 * 60 * 1000;
const DEFAULT_RETENTION_DAYS = 180;

@Injectable()
export class AdminAuditRetentionService
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(AdminAuditRetentionService.name);
  private intervalRef: ReturnType<typeof setInterval> | null = null;

  constructor(private readonly auditLogsService: AdminAuditLogsService) {}

  onModuleInit(): void {
    if (process.env.NODE_ENV === 'test') return;
    this.intervalRef = setInterval(() => {
      void this.runRetentionCleanup();
    }, RETENTION_INTERVAL_MS);
    this.intervalRef.unref?.();
  }

  onModuleDestroy(): void {
    if (this.intervalRef) {
      clearInterval(this.intervalRef);
      this.intervalRef = null;
    }
  }

  async runRetentionCleanup(): Promise<void> {
    try {
      const result = await this.auditLogsService.cleanupOldLogs(
        DEFAULT_RETENTION_DAYS,
        { isScheduled: true },
      );
      if (result.deletedCount > 0) {
        this.logger.log(
          `Retention cleanup removed ${result.deletedCount} audit logs older than ${DEFAULT_RETENTION_DAYS} days.`,
        );
      }
    } catch (error) {
      this.logger.warn(
        `Scheduled audit retention cleanup failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
