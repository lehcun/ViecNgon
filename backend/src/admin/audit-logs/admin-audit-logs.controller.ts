import { Controller, Get, Query, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type express from 'express';
import type { AdminAuditLogListResponse } from '@viecngon/types';
import { AdminOnly } from '../../auth/decorators/admin-only.decorator';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import type { AuthUser } from '../../auth/guards/jwt-auth.guard';
import { AdminAuditLogsService } from './admin-audit-logs.service';
import { QueryAdminAuditLogsDto } from './dto/query-admin-audit-logs.dto';

@Controller('admin/audit-logs')
@AdminOnly()
export class AdminAuditLogsController {
  constructor(private readonly auditLogsService: AdminAuditLogsService) {}

  @Get()
  findAll(
    @Query() query: QueryAdminAuditLogsDto,
  ): Promise<AdminAuditLogListResponse> {
    return this.auditLogsService.findAll(query);
  }

  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @Get('export')
  async exportLogs(
    @Query() query: QueryAdminAuditLogsDto,
    @CurrentUser() user: AuthUser,
    @Res() res: express.Response,
  ): Promise<void> {
    const format = query.format === 'csv' ? 'csv' : 'xlsx';
    const { buffer, filename, contentType } =
      await this.auditLogsService.exportLogs(query, format, user);

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
    res.send(buffer);
  }
}
