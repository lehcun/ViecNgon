import { Test, TestingModule } from '@nestjs/testing';
import * as ExcelJS from 'exceljs';
import { AuditLogService } from 'src/audit/audit-log.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock } from 'src/test/prisma-mock.util';
import { AdminAuditLogsService } from './admin-audit-logs.service';

describe('AdminAuditLogsService', () => {
  let service: AdminAuditLogsService;
  let prisma: ReturnType<typeof createPrismaMock>;
  let auditLogService: { record: jest.Mock };

  beforeEach(async () => {
    prisma = createPrismaMock();
    auditLogService = { record: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminAuditLogsService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditLogService, useValue: auditLogService },
      ],
    }).compile();

    service = module.get<AdminAuditLogsService>(AdminAuditLogsService);
  });

  const sampleRow = {
    maLog: 'log-1',
    actorId: 'tk-1',
    actorEmail: 'admin@viecngon.vn',
    actorRole: 'ADMIN',
    action: 'ADMIN_APPROVE_JOB',
    module: 'JOB',
    entityType: 'JOB',
    entityId: 'job-1',
    summary: '=CMD("calc") Duyệt tin tuyển dụng Senior NestJS',
    status: 'SUCCESS',
    severity: 'INFO',
    ipAddress: '203.0.113.10',
    userAgent: 'Mozilla/5.0',
    requestId: 'req-1',
    metadataJson: JSON.stringify({ before: 'CHO_DUYET', after: 'DA_DUYET' }),
    ngayTao: new Date('2026-12-04T08:00:00.000Z'),
  };

  it('findAll trả về danh sách phân trang kèm 4 KPI summary', async () => {
    prisma.nhatKyHoatDong.findMany.mockResolvedValue([sampleRow]);
    prisma.nhatKyHoatDong.count
      .mockResolvedValueOnce(15)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(8)
      .mockResolvedValueOnce(2);

    const res = await service.findAll({ page: 1, limit: 20, module: 'JOB' });

    expect(res.items).toHaveLength(1);
    expect(res.items[0].metadata).toEqual({
      before: 'CHO_DUYET',
      after: 'DA_DUYET',
    });
    expect(res.summary).toEqual({
      total: 15,
      securityAlerts: 3,
      adminActions: 8,
      failedActions: 2,
    });
  });

  it('exportLogs xuất Excel (.xlsx) hợp lệ và tự ghi lại audit log EXPORT_AUDIT_LOGS', async () => {
    prisma.nhatKyHoatDong.findMany.mockResolvedValue([sampleRow]);
    prisma.nhatKyHoatDong.count
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(0);

    const exported = await service.exportLogs(
      { module: 'JOB' },
      'xlsx',
      { id: 'admin-1', email: 'admin@viecngon.vn' },
    );

    expect(exported.filename).toMatch(/^viecngon-audit-logs-.*\.xlsx$/);
    expect(auditLogService.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'EXPORT_AUDIT_LOGS',
        module: 'SYSTEM',
        actorEmail: 'admin@viecngon.vn',
      }),
    );

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(exported.buffer as never);
    expect(wb.worksheets.map((ws) => ws.name)).toEqual([
      'Tổng quan',
      'Nhật ký chi tiết',
    ]);
  });

  it('exportLogs xuất CSV có UTF-8 BOM và chống Excel formula injection', async () => {
    prisma.nhatKyHoatDong.findMany.mockResolvedValue([sampleRow]);
    prisma.nhatKyHoatDong.count.mockResolvedValue(1);

    const exported = await service.exportLogs({}, 'csv', {
      id: 'admin-1',
      email: 'admin@viecngon.vn',
    });

    const csvText = exported.buffer.toString('utf8');
    expect(csvText.startsWith('\uFEFF')).toBe(true);
    expect(csvText).toContain("'=CMD");
    expect(exported.truncated).toBe(false);
  });

  it('exportLogs đánh dấu truncated=true khi tổng bản ghi vượt quá giới hạn 10.000 dòng', async () => {
    prisma.nhatKyHoatDong.findMany.mockResolvedValue([sampleRow]);
    prisma.nhatKyHoatDong.count
      .mockResolvedValueOnce(12_500)
      .mockResolvedValueOnce(10)
      .mockResolvedValueOnce(100)
      .mockResolvedValueOnce(5);

    const exported = await service.exportLogs({}, 'csv', {
      id: 'admin-1',
      email: 'admin@viecngon.vn',
    });

    expect(exported.truncated).toBe(true);
    expect(exported.totalMatching).toBe(12_500);
    expect(exported.maxRows).toBe(10_000);
  });

  it('cleanupOldLogs xóa log quá hạn retentionDays và ghi nhận AuditLog', async () => {
    prisma.nhatKyHoatDong.deleteMany.mockResolvedValue({ count: 42 });

    const res = await service.cleanupOldLogs(180, {
      id: 'admin-1',
      email: 'admin@viecngon.vn',
    });

    expect(res.deletedCount).toBe(42);
    expect(res.retentionDays).toBe(180);
    expect(prisma.nhatKyHoatDong.deleteMany).toHaveBeenCalled();
    expect(auditLogService.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'ADMIN_CLEANUP_AUDIT_LOGS' }),
    );
  });
});
