import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { AuditLogService } from '../../audit/audit-log.service';
import type { PrismaService } from '../../prisma/prisma.service';
import { AdminCompaniesService } from './admin-companies.service';

describe('AdminCompaniesService', () => {
  let service: AdminCompaniesService;
  let prismaMock: {
    congTy: {
      findMany: jest.Mock;
      findFirst: jest.Mock;
      count: jest.Mock;
      update: jest.Mock;
    };
    congViec: {
      findMany: jest.Mock;
      updateMany: jest.Mock;
    };
    donXinViec: {
      findMany: jest.Mock;
    };
    thongBao: {
      createMany: jest.Mock;
    };
    baiViet: {
      findFirst: jest.Mock;
      update: jest.Mock;
    };
    $transaction: jest.Mock;
  };
  let auditLogMock: { record: jest.Mock };

  beforeEach(() => {
    prismaMock = {
      congTy: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        count: jest.fn(),
        update: jest.fn(),
      },
      congViec: {
        findMany: jest.fn().mockResolvedValue([]),
        updateMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
      donXinViec: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      thongBao: {
        createMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      baiViet: {
        findFirst: jest.fn(),
        update: jest.fn(),
      },
      $transaction: jest.fn((cb: (tx: typeof prismaMock) => unknown) =>
        Promise.resolve(cb(prismaMock)),
      ),
    };
    auditLogMock = { record: jest.fn().mockResolvedValue(undefined) };

    service = new AdminCompaniesService(
      prismaMock as unknown as PrismaService,
      auditLogMock as unknown as AuditLogService,
    );
  });

  const makeCompanyRow = (overrides: Record<string, unknown> = {}) => ({
    maCongTy: 'cty-1',
    tenCongTy: 'FPT Software',
    tenPhapLy: 'Công ty TNHH Phần mềm FPT',
    slug: 'fpt-software',
    logoUrl: null,
    maSoThue: '0101248141',
    giayPhepKdUrl: 'https://cdn.example.com/gpkd.pdf',
    trangThaiXacThuc: 'CHO_XAC_THUC',
    lyDoTuChoiKyb: null,
    lyDoDinhChi: null,
    ngayXacThuc: null,
    ngayDinhChi: null,
    ngayTao: new Date('2026-12-01T00:00:00Z'),
    nhaTuyenDungs: [
      {
        vaiTroTrongCongTy: 'OWNER',
        hoTen: 'Nguyễn Văn HR',
        taiKhoan: {
          maTaiKhoan: 'tk-owner-1',
          email: 'owner@fpt.com',
          deletedAt: null,
        },
      },
    ],
    _count: { baiViets: 1 },
    ...overrides,
  });

  it('updateKyb duyệt KYB (APPROVE) cấp tick xanh, thông báo Owner và ghi AuditLog', async () => {
    prismaMock.congTy.findFirst.mockResolvedValue({
      maCongTy: 'cty-1',
      tenCongTy: 'FPT Software',
      trangThaiXacThuc: 'CHO_XAC_THUC',
    });
    prismaMock.congTy.update.mockResolvedValue(
      makeCompanyRow({
        trangThaiXacThuc: 'DA_XAC_THUC',
        ngayXacThuc: new Date('2026-12-09T10:00:00Z'),
      }),
    );

    const res = await service.updateKyb('cty-1', { action: 'APPROVE' });

    expect(res.company.trangThaiXacThuc).toBe('DA_XAC_THUC');
    expect(prismaMock.thongBao.createMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.arrayContaining([
          expect.objectContaining({ maTaiKhoan: 'tk-owner-1' }),
        ]),
      }),
    );
    expect(auditLogMock.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'ADMIN_APPROVE_COMPANY_KYB' }),
    );
  });

  it('suspendCompany đặt BI_DINH_CHI, ẩn toàn bộ job (anBoiAdmin=true) và báo cho ứng viên đang ứng tuyển', async () => {
    prismaMock.congTy.findFirst.mockResolvedValue({
      maCongTy: 'cty-1',
      tenCongTy: 'Scam Corp',
      trangThaiXacThuc: 'CHO_XAC_THUC',
    });
    prismaMock.congTy.update.mockResolvedValue(
      makeCompanyRow({
        tenCongTy: 'Scam Corp',
        trangThaiXacThuc: 'BI_DINH_CHI',
        lyDoDinhChi: 'Thu phí ứng viên trái phép',
      }),
    );
    prismaMock.donXinViec.findMany.mockResolvedValue([
      { ungVien: { maTaiKhoan: 'tk-uv-1' } },
      { ungVien: { maTaiKhoan: 'tk-uv-1' } },
      { ungVien: { maTaiKhoan: 'tk-uv-2' } },
    ]);

    const res = await service.suspendCompany('cty-1', {
      reason: 'Thu phí ứng viên trái phép',
    });

    expect(res.company.trangThaiXacThuc).toBe('BI_DINH_CHI');
    expect(prismaMock.congViec.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          trangThai: 'DA_AN',
          anBoiAdmin: true,
        }),
      }),
    );
    expect(prismaMock.thongBao.createMany).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        data: expect.arrayContaining([
          expect.objectContaining({ maTaiKhoan: 'tk-uv-1' }),
          expect.objectContaining({ maTaiKhoan: 'tk-uv-2' }),
        ]),
      }),
    );
    expect(auditLogMock.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'ADMIN_SUSPEND_COMPANY',
        severity: 'CRITICAL',
      }),
    );
  });

  it('moderatePost yêu cầu lý do khi ẩn bài viết và cập nhật trạng thái DA_AN', async () => {
    await expect(
      service.moderatePost('cty-1', 'post-1', { action: 'HIDE' }),
    ).rejects.toThrow(BadRequestException);

    prismaMock.baiViet.findFirst.mockResolvedValueOnce(null);
    await expect(
      service.moderatePost('cty-1', 'post-404', { action: 'SHOW' }),
    ).rejects.toThrow(NotFoundException);

    prismaMock.baiViet.findFirst.mockResolvedValueOnce({
      maBaiViet: 'post-1',
      tieuDe: 'Blog tuyển dụng',
      maCongTy: 'cty-1',
    });
    prismaMock.baiViet.update.mockResolvedValue({
      maBaiViet: 'post-1',
      tieuDe: 'Blog tuyển dụng',
      anhBiaUrl: null,
      noiDung: 'Nội dung',
      ngayDang: new Date('2026-12-01T00:00:00Z'),
      trangThai: 'DA_AN',
      lyDoAn: 'Chứa link quảng cáo cờ bạc',
    });

    const res = await service.moderatePost('cty-1', 'post-1', {
      action: 'HIDE',
      reason: 'Chứa link quảng cáo cờ bạc',
    });
    expect(res.post.trangThai).toBe('DA_AN');
    expect(auditLogMock.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'ADMIN_HIDE_COMPANY_POST' }),
    );
  });
});
