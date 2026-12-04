import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock } from 'src/test/prisma-mock.util';
import { AuditLogService } from './audit-log.service';
import {
  extractClientIp,
  runWithRequestContext,
  setRequestContextActor,
} from './request-context.util';

describe('AuditLogService', () => {
  let service: AuditLogService;
  let prisma: ReturnType<typeof createPrismaMock>;

  beforeEach(async () => {
    prisma = createPrismaMock();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuditLogService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<AuditLogService>(AuditLogService);
  });

  it('tự lấy IP từ AsyncLocalStorage (hỗ trợ Cloudflare cf-connecting-ip) và lọc sạch dữ liệu nhạy cảm', async () => {
    const fakeReq = {
      headers: {
        'cf-connecting-ip': '203.0.113.42',
        'x-forwarded-for': '10.0.0.1, 203.0.113.42',
        'user-agent': 'Mozilla/5.0 TestBrowser',
      },
      socket: { remoteAddress: '::ffff:127.0.0.1' },
    } as never;

    expect(extractClientIp(fakeReq)).toBe('203.0.113.42');

    await new Promise<void>((resolve, reject) => {
      runWithRequestContext(
        {
          requestId: 'req-123',
          ipAddress: extractClientIp(fakeReq),
          userAgent: 'Mozilla/5.0 TestBrowser',
        },
        () => {
          setRequestContextActor({
            actorId: 'tk-admin',
            actorEmail: 'admin@viecngon.vn',
            actorRole: 'ADMIN',
          });

          service
            .record({
              action: 'ADMIN_UPDATE_USER_STATUS',
              module: 'USER',
              entityType: 'ACCOUNT',
              entityId: 'tk-99',
              summary: 'Khóa tài khoản vi phạm',
              severity: 'WARN',
              metadata: {
                before: { trangThai: 'HOATDONG' },
                after: { trangThai: 'KHOA' },
                password: 'secret-value',
                accessToken: 'jwt-secret-token',
              },
            })
            .then(resolve, reject);
        },
      );
    });

    expect(prisma.nhatKyHoatDong.create).toHaveBeenCalledTimes(1);
    const callArg = prisma.nhatKyHoatDong.create.mock.calls[0][0] as {
      data: Record<string, unknown>;
    };

    expect(callArg.data.actorId).toBe('tk-admin');
    expect(callArg.data.actorEmail).toBe('admin@viecngon.vn');
    expect(callArg.data.ipAddress).toBe('203.0.113.42');
    expect(callArg.data.requestId).toBe('req-123');

    const meta = JSON.parse(String(callArg.data.metadataJson)) as Record<
      string,
      unknown
    >;
    expect(meta.password).toBe('[REDACTED]');
    expect(meta.accessToken).toBe('[REDACTED]');
    expect(meta.after).toEqual({ trangThai: 'KHOA' });
  });

  it('không ném lỗi ra ngoài nếu DB ghi log gặp sự cố (fail-safe)', async () => {
    prisma.nhatKyHoatDong.create.mockRejectedValue(
      new Error('SQL connection error'),
    );

    await expect(
      service.record({
        action: 'LOGIN_SUCCESS',
        module: 'AUTH',
        summary: 'Đăng nhập thành công',
      }),
    ).resolves.toBeUndefined();
  });
});
