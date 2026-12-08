import { BadRequestException } from '@nestjs/common';
import { createPrismaMock } from 'src/test/prisma-mock.util';
import {
  assertCanApplyToCompany,
  assertCanReapply,
  findCompanyApplicationLock,
  resolveApplicationCv,
  resolveCandidateJobApplicationStates,
} from './candidate-application.helper';
import {
  respondToInterviewHelper,
  withdrawApplicationHelper,
} from './candidate-application-actions.helper';

describe('CandidateApplicationHelpers', () => {
  it('resolveApplicationCv miễn rào cản 70% với file UPLOAD nhưng chặn file GENERATED khi hồ sơ < 70%', () => {
    const lowCandidate = {
      maUngVien: 'uv-1',
      tenUngVien: 'Nguyễn Văn A',
      chuyenMon: null,
      ngaySinh: null,
      diaChi: null,
      gioiThieuBanThan: null,
      cvUrl: 'https://cdn/gen.pdf',
      taiKhoan: { tenNguoiDung: 'Nguyễn Văn A', sdt: null },
      kinhNghiems: [],
      hocVans: [],
      kyNangs: [],
      chungChis: [],
      ngoaiNgus: [],
      portfolios: [],
      danhSachFileCv: [
        {
          maFileCv: 'cv-upload',
          tenFile: 'my-cv.pdf',
          fileUrl: 'https://cdn/upload.pdf',
          loaiFile: 'UPLOAD',
          ngayTaiLen: new Date(),
        },
        {
          maFileCv: 'cv-gen',
          tenFile: 'gen.pdf',
          fileUrl: 'https://cdn/gen.pdf',
          loaiFile: 'GENERATED',
          ngayTaiLen: new Date(),
        },
      ],
    } as any;

    const uploadRes = resolveApplicationCv(lowCandidate, {
      maCongViec: 'job-1',
      maCvFile: 'cv-upload',
    });
    expect(uploadRes).toEqual({
      finalCvUrl: 'https://cdn/upload.pdf',
      maFileCv: 'cv-upload',
      identityCheckJson: JSON.stringify({
        status: 'UNVERIFIED',
        mismatches: [],
      }),
    });

    expect(() =>
      resolveApplicationCv(lowCandidate, {
        maCongViec: 'job-1',
        maCvFile: 'cv-gen',
      }),
    ).toThrow(BadRequestException);

    expect(() =>
      resolveApplicationCv(lowCandidate, {
        maCongViec: 'job-1',
        maCvFile: 'cv-not-found',
      }),
    ).toThrow(BadRequestException);
  });

  it('assertCanReapply chặn khi đơn đang mở, chặn trong cooldown 30 ngày và cho phép sau 30 ngày', async () => {
    const prisma = createPrismaMock();
    const now = new Date('2026-12-06T00:00:00.000Z');

    prisma.donXinViec.findFirst.mockResolvedValueOnce({
      trangThai: 'PHONG_VAN',
      ngayNop: new Date('2026-11-01T00:00:00.000Z'),
    });
    await expect(
      assertCanReapply(prisma as any, 'uv-1', 'job-1', now),
    ).rejects.toThrow('Bạn đã nộp hồ sơ cho công việc này rồi.');

    prisma.donXinViec.findFirst.mockResolvedValueOnce({
      trangThai: 'BI_LOAI',
      ngayNop: new Date('2026-11-26T00:00:00.000Z'),
      ngayCapNhat: new Date('2026-11-26T00:00:00.000Z'),
    });
    await expect(
      assertCanReapply(prisma as any, 'uv-1', 'job-1', now),
    ).rejects.toThrow('Bạn có thể ứng tuyển lại vị trí này từ ngày');

    prisma.donXinViec.findFirst.mockResolvedValueOnce({
      trangThai: 'BI_LOAI',
      ngayNop: new Date('2026-11-01T00:00:00.000Z'),
      ngayCapNhat: new Date('2026-11-05T00:00:00.000Z'),
    });
    await expect(
      assertCanReapply(prisma as any, 'uv-1', 'job-1', now),
    ).resolves.toBeUndefined();
  });

  it('withdrawApplicationHelper cho phép rút từ CHO_DUYET kèm thông báo HR và chặn từ PHONG_VAN', async () => {
    const prisma = createPrismaMock();
    prisma.ungVien.findUnique.mockResolvedValue({
      maUngVien: 'uv-1',
      tenUngVien: 'Trần Thị B',
      taiKhoan: { tenNguoiDung: 'Trần Thị B' },
    });

    prisma.donXinViec.findFirst.mockResolvedValueOnce({
      maDon: 'don-1',
      trangThai: 'CHO_DUYET',
      congViec: {
        tenCongViec: 'Backend NestJS',
        nhaTuyenDung: { maTaiKhoan: 'hr-tk-1' },
      },
    });
    const res = await withdrawApplicationHelper(
      prisma as any,
      'tk-uv-1',
      'don-1',
      'Đã nhận offer khác',
    );
    expect(res.applicationStatus).toBe('DA_RUT');
    expect(prisma.donXinViec.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { maDon: 'don-1' },
        data: expect.objectContaining({
          trangThai: 'DA_RUT',
          lyDoRut: 'Đã nhận offer khác',
        }),
      }),
    );
    expect(prisma.thongBao.create).toHaveBeenCalledTimes(1);

    prisma.donXinViec.findFirst.mockResolvedValueOnce({
      maDon: 'don-2',
      trangThai: 'PHONG_VAN',
      congViec: {
        tenCongViec: 'Backend NestJS',
        nhaTuyenDung: { maTaiKhoan: 'hr-tk-1' },
      },
    });
    await expect(
      withdrawApplicationHelper(prisma as any, 'tk-uv-1', 'don-2'),
    ).rejects.toThrow(BadRequestException);
  });

  it('respondToInterviewHelper yêu cầu lý do khi từ chối và cập nhật DA_XAC_NHAN khi xác nhận', async () => {
    const prisma = createPrismaMock();
    prisma.ungVien.findUnique.mockResolvedValue({
      maUngVien: 'uv-1',
      tenUngVien: 'Lê Văn C',
      taiKhoan: { tenNguoiDung: 'Lê Văn C' },
    });
    prisma.lichPhongVan.findFirst.mockResolvedValue({
      maLich: 'iv-1',
      maDon: 'don-1',
      thoiGian: new Date(Date.now() + 86_400_000),
      trangThaiLich: 'Đã lên lịch',
      donXinViec: {
        congViec: {
          tenCongViec: 'Fullstack TS',
          nhaTuyenDung: { maTaiKhoan: 'hr-tk-1' },
        },
      },
    });

    await expect(
      respondToInterviewHelper(prisma as any, 'tk-uv-1', 'don-1', 'iv-1', {
        action: 'DECLINE',
      }),
    ).rejects.toThrow('Vui lòng nhập lý do từ chối phỏng vấn');

    const ok = await respondToInterviewHelper(
      prisma as any,
      'tk-uv-1',
      'don-1',
      'iv-1',
      { action: 'CONFIRM' },
    );
    expect(ok.status).toBe('DA_XAC_NHAN');
    expect(prisma.lichPhongVan.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { maLich: 'iv-1' },
        data: expect.objectContaining({ trangThaiLich: 'DA_XAC_NHAN' }),
      }),
    );
    expect(prisma.thongBao.create).toHaveBeenCalledTimes(1);
  });

  describe('company-scope application lock', () => {
    const now = new Date('2026-12-08T00:00:00.000Z');

    it('chặn khi ứng viên đang có đơn ở trạng thái xử lý tại vị trí khác cùng công ty (kể cả chuỗi legacy)', async () => {
      const prisma = createPrismaMock();
      prisma.donXinViec.findMany.mockResolvedValue([
        {
          maDon: 'don-active',
          maCongViec: 'job-a',
          trangThai: 'Phỏng vấn',
          ngayNop: new Date('2026-12-01T00:00:00.000Z'),
          ngayCapNhat: new Date('2026-12-02T00:00:00.000Z'),
          congViec: { tenCongViec: 'Backend NestJS', slug: 'backend-nestjs' },
        },
      ]);

      const lock = await findCompanyApplicationLock(
        prisma as any,
        'uv-1',
        'ct-1',
        'job-b',
        now,
      );

      expect(prisma.donXinViec.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            maUngVien: 'uv-1',
            deletedAt: null,
            maCongViec: { not: 'job-b' },
            congViec: {
              deletedAt: null,
              nhaTuyenDung: { maCongTy: 'ct-1' },
            },
          },
        }),
      );
      expect(lock).toEqual(
        expect.objectContaining({
          reason: 'ACTIVE_APPLICATION',
          applicationId: 'don-active',
          jobId: 'job-a',
          jobTitle: 'Backend NestJS',
          jobSlug: 'backend-nestjs',
          status: 'PHONG_VAN',
          eligibleAt: null,
        }),
      );

      await expect(
        assertCanApplyToCompany(prisma as any, 'uv-1', 'ct-1', 'job-b', now),
      ).rejects.toThrow('Backend NestJS');
    });

    it('chặn trong vòng 90 ngày khi vừa DUOC_NHAN tại vị trí khác cùng công ty và mở khóa sau >= 90 ngày', async () => {
      const prisma = createPrismaMock();
      prisma.donXinViec.findMany.mockResolvedValueOnce([
        {
          maDon: 'don-hired-recent',
          maCongViec: 'job-a',
          trangThai: 'Trúng tuyển',
          ngayNop: new Date('2026-10-01T00:00:00.000Z'),
          ngayCapNhat: new Date('2026-11-01T00:00:00.000Z'),
          congViec: { tenCongViec: 'Tech Lead', slug: 'tech-lead' },
        },
      ]);

      const lock = await findCompanyApplicationLock(
        prisma as any,
        'uv-1',
        'ct-1',
        'job-b',
        now,
      );
      expect(lock).toEqual(
        expect.objectContaining({
          reason: 'RECENTLY_HIRED',
          applicationId: 'don-hired-recent',
          status: 'DUOC_NHAN',
        }),
      );
      expect(lock?.eligibleAt).toBe(
        new Date(
          new Date('2026-11-01T00:00:00.000Z').getTime() +
            90 * 24 * 60 * 60 * 1000,
        ).toISOString(),
      );
      expect(lock?.message).toMatch(/\d{2}\/\d{2}\/\d{4}/);

      prisma.donXinViec.findMany.mockResolvedValueOnce([
        {
          maDon: 'don-hired-recent',
          maCongViec: 'job-a',
          trangThai: 'DUOC_NHAN',
          ngayNop: new Date('2026-10-01T00:00:00.000Z'),
          ngayCapNhat: new Date('2026-11-01T00:00:00.000Z'),
          congViec: { tenCongViec: 'Tech Lead', slug: 'tech-lead' },
        },
      ]);
      await expect(
        assertCanApplyToCompany(prisma as any, 'uv-1', 'ct-1', 'job-b', now),
      ).rejects.toThrow(BadRequestException);

      // Đủ 90 ngày -> không còn khóa
      prisma.donXinViec.findMany.mockResolvedValueOnce([
        {
          maDon: 'don-hired-old',
          maCongViec: 'job-a',
          trangThai: 'DUOC_NHAN',
          ngayNop: new Date('2026-08-01T00:00:00.000Z'),
          ngayCapNhat: new Date('2026-09-09T00:00:00.000Z'), // exactly 90 days before 2026-12-08
          congViec: { tenCongViec: 'Tech Lead', slug: 'tech-lead' },
        },
      ]);
      await expect(
        assertCanApplyToCompany(prisma as any, 'uv-1', 'ct-1', 'job-b', now),
      ).resolves.toBeUndefined();
    });

    it('không khóa vị trí khác cùng công ty khi đơn cũ là DA_RUT', async () => {
      const prisma = createPrismaMock();
      prisma.donXinViec.findMany.mockResolvedValue([
        {
          maDon: 'don-withdrawn',
          maCongViec: 'job-c',
          trangThai: 'DA_RUT',
          ngayNop: new Date('2026-12-04T00:00:00.000Z'),
          ngayCapNhat: new Date('2026-12-05T00:00:00.000Z'),
          congViec: { tenCongViec: 'DevOps', slug: 'devops' },
        },
      ]);

      const lock = await findCompanyApplicationLock(
        prisma as any,
        'uv-1',
        'ct-1',
        'job-b',
        now,
      );
      expect(lock).toBeNull();
      await expect(
        assertCanApplyToCompany(prisma as any, 'uv-1', 'ct-1', 'job-b', now),
      ).resolves.toBeUndefined();
    });

    it('khóa vị trí khác cùng công ty trong 30 ngày khi đơn cũ bị BI_LOAI (kể cả legacy) và mở khóa sau >= 30 ngày', async () => {
      const prisma = createPrismaMock();
      prisma.donXinViec.findMany.mockResolvedValueOnce([
        {
          maDon: 'don-rejected',
          maCongViec: 'job-a',
          trangThai: 'Từ chối',
          ngayNop: new Date('2026-12-01T00:00:00.000Z'),
          ngayCapNhat: new Date('2026-12-03T00:00:00.000Z'),
          congViec: { tenCongViec: 'QA Engineer', slug: 'qa-engineer' },
        },
      ]);

      const lock = await findCompanyApplicationLock(
        prisma as any,
        'uv-1',
        'ct-1',
        'job-b',
        now,
      );
      expect(lock).toEqual(
        expect.objectContaining({
          reason: 'RECENTLY_REJECTED',
          applicationId: 'don-rejected',
          jobId: 'job-a',
          status: 'BI_LOAI',
          eligibleAt: new Date(
            new Date('2026-12-03T00:00:00.000Z').getTime() +
              30 * 24 * 60 * 60 * 1000,
          ).toISOString(),
        }),
      );
      expect(lock?.message).toMatch(/\d{2}\/\d{2}\/\d{4}/);

      prisma.donXinViec.findMany.mockResolvedValueOnce([
        {
          maDon: 'don-rejected',
          maCongViec: 'job-a',
          trangThai: 'BI_LOAI',
          ngayNop: new Date('2026-12-01T00:00:00.000Z'),
          ngayCapNhat: new Date('2026-12-03T00:00:00.000Z'),
          congViec: { tenCongViec: 'QA Engineer', slug: 'qa-engineer' },
        },
      ]);
      await expect(
        assertCanApplyToCompany(prisma as any, 'uv-1', 'ct-1', 'job-b', now),
      ).rejects.toThrow(BadRequestException);

      // Đủ 30 ngày -> mở khóa
      prisma.donXinViec.findMany.mockResolvedValueOnce([
        {
          maDon: 'don-rejected-old',
          maCongViec: 'job-a',
          trangThai: 'BI_LOAI',
          ngayNop: new Date('2026-11-01T00:00:00.000Z'),
          ngayCapNhat: new Date('2026-11-08T00:00:00.000Z'),
          congViec: { tenCongViec: 'QA Engineer', slug: 'qa-engineer' },
        },
      ]);
      await expect(
        assertCanApplyToCompany(prisma as any, 'uv-1', 'ct-1', 'job-b', now),
      ).resolves.toBeUndefined();
    });

    it('ưu tiên RECENTLY_HIRED > ACTIVE_APPLICATION > RECENTLY_REJECTED khi tồn tại nhiều đơn', async () => {
      const prisma = createPrismaMock();
      prisma.donXinViec.findMany.mockResolvedValue([
        {
          maDon: 'don-rejected',
          maCongViec: 'job-r',
          trangThai: 'BI_LOAI',
          ngayNop: new Date('2026-12-05T00:00:00.000Z'),
          ngayCapNhat: new Date('2026-12-06T00:00:00.000Z'),
          congViec: { tenCongViec: 'QA', slug: 'qa' },
        },
        {
          maDon: 'don-active',
          maCongViec: 'job-a',
          trangThai: 'CHO_DUYET',
          ngayNop: new Date('2026-12-05T00:00:00.000Z'),
          ngayCapNhat: new Date('2026-12-05T00:00:00.000Z'),
          congViec: { tenCongViec: 'Frontend React', slug: 'frontend-react' },
        },
        {
          maDon: 'don-hired',
          maCongViec: 'job-c',
          trangThai: 'DUOC_NHAN',
          ngayNop: new Date('2026-11-10T00:00:00.000Z'),
          ngayCapNhat: new Date('2026-11-20T00:00:00.000Z'),
          congViec: { tenCongViec: 'Backend Go', slug: 'backend-go' },
        },
      ]);

      const lock = await findCompanyApplicationLock(
        prisma as any,
        'uv-1',
        'ct-1',
        'job-b',
        now,
      );
      expect(lock?.reason).toBe('RECENTLY_HIRED');
      expect(lock?.applicationId).toBe('don-hired');

      prisma.donXinViec.findMany.mockResolvedValueOnce([
        {
          maDon: 'don-rejected',
          maCongViec: 'job-r',
          trangThai: 'BI_LOAI',
          ngayNop: new Date('2026-12-05T00:00:00.000Z'),
          ngayCapNhat: new Date('2026-12-06T00:00:00.000Z'),
          congViec: { tenCongViec: 'QA', slug: 'qa' },
        },
        {
          maDon: 'don-active',
          maCongViec: 'job-a',
          trangThai: 'CHO_DUYET',
          ngayNop: new Date('2026-12-05T00:00:00.000Z'),
          ngayCapNhat: new Date('2026-12-05T00:00:00.000Z'),
          congViec: { tenCongViec: 'Frontend React', slug: 'frontend-react' },
        },
      ]);
      const lockActive = await findCompanyApplicationLock(
        prisma as any,
        'uv-1',
        'ct-1',
        'job-b',
        now,
      );
      expect(lockActive?.reason).toBe('ACTIVE_APPLICATION');
    });

    it('resolveCandidateJobApplicationStates phân giải hàng loạt cho job đang mở, job BI_LOAI < 30d, job BI_LOAI >= 30d và job bị khóa RECENTLY_REJECTED', async () => {
      const prisma = createPrismaMock();
      prisma.ungVien.findUnique.mockResolvedValue({ maUngVien: 'uv-1' });
      prisma.donXinViec.findMany.mockResolvedValue([
        {
          maDon: 'don-rej-recent',
          maCongViec: 'job-a',
          trangThai: 'BI_LOAI',
          ngayNop: new Date('2026-12-01T00:00:00.000Z'),
          ngayCapNhat: new Date('2026-12-02T00:00:00.000Z'),
          ngayRut: null,
          congViec: {
            tenCongViec: 'Backend NestJS',
            slug: 'backend-nestjs',
            nhaTuyenDung: { maCongTy: 'ct-a' },
          },
        },
        {
          maDon: 'don-rej-old',
          maCongViec: 'job-old',
          trangThai: 'BI_LOAI',
          ngayNop: new Date('2026-10-01T00:00:00.000Z'),
          ngayCapNhat: new Date('2026-10-15T00:00:00.000Z'),
          ngayRut: null,
          congViec: {
            tenCongViec: 'DevOps',
            slug: 'devops',
            nhaTuyenDung: { maCongTy: 'ct-c' },
          },
        },
      ]);

      const states = await resolveCandidateJobApplicationStates(
        prisma as any,
        'tk-uv-1',
        [
          { maCongViec: 'job-a', maCongTy: 'ct-a' },
          { maCongViec: 'job-b', maCongTy: 'ct-a' },
          { maCongViec: 'job-old', maCongTy: 'ct-c' },
          { maCongViec: 'job-other', maCongTy: 'ct-b' },
        ],
        now,
      );

      expect(prisma.donXinViec.findMany).toHaveBeenCalledTimes(1);
      expect(states.get('job-a')).toEqual({
        isApplied: true,
        status: 'BI_LOAI',
        applicationId: 'don-rej-recent',
        canReapply: false,
        reapplyEligibleAt: new Date(
          new Date('2026-12-02T00:00:00.000Z').getTime() +
            30 * 24 * 60 * 60 * 1000,
        ).toISOString(),
        companyApplicationLock: null,
      });
      expect(states.get('job-b')).toEqual(
        expect.objectContaining({
          isApplied: false,
          status: null,
          canReapply: false,
          reapplyEligibleAt: null,
          companyApplicationLock: expect.objectContaining({
            reason: 'RECENTLY_REJECTED',
            applicationId: 'don-rej-recent',
            jobId: 'job-a',
          }),
        }),
      );
      expect(states.get('job-old')).toEqual({
        isApplied: false,
        status: 'BI_LOAI',
        applicationId: 'don-rej-old',
        canReapply: true,
        reapplyEligibleAt: null,
        companyApplicationLock: null,
      });
      expect(states.get('job-other')).toEqual({
        isApplied: false,
        status: null,
        applicationId: null,
        canReapply: false,
        reapplyEligibleAt: null,
        companyApplicationLock: null,
      });
    });
  });
});
