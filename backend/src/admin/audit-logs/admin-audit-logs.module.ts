import { Module } from '@nestjs/common';
import { AdminAuditLogsController } from './admin-audit-logs.controller';
import { AdminAuditLogsService } from './admin-audit-logs.service';
import { AdminAuditRetentionService } from './admin-audit-retention.service';

@Module({
  controllers: [AdminAuditLogsController],
  providers: [AdminAuditLogsService, AdminAuditRetentionService],
})
export class AdminAuditLogsModule {}
