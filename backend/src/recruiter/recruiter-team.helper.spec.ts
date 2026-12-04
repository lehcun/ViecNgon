import { ForbiddenException } from '@nestjs/common';
import type { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock } from 'src/test/prisma-mock.util';
import { buildCompanyTeamOverview } from './recruiter-team.helper';

describe('buildCompanyTeamOverview', () => {
  let prisma: ReturnType<typeof createPrismaMock>;

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-04T05:00:00.000Z')); // 12:00 UTC+7
    prisma = createPrismaMock();
    prisma.congTy.findUnique.mockResolvedValue({ tenCongTy: 'FPT Software' });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('chặn RECRUITER với ForbiddenException (403)', async () => {
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'hr-1',
      maTaiKhoan: 'tk-hr-1',
      maCongTy: 'ct-1',
      hoTen: 'Lê Thảo HR',
      vaiTroTrongCongTy: 'RECRUITER',
    });

    await expect(
      buildCompanyTeamOverview(prisma as unknown as PrismaService, 'tk-hr-1'),
    ).rejects.toThrow(ForbiddenException);
  });

  it('tổng hợp đúng khối lượng công việc từng HR, bao gồm HR bị khóa và loại tin hết hạn khỏi queue chờ', async () => {
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'hr-owner',
      maTaiKhoan: 'tk-owner',
      maCongTy: 'ct-1',
      hoTen: 'Trần Hoàng Owner',
      vaiTroTrongCongTy: 'OWNER',
    });

    prisma.nhaTuyenDung.findMany.mockResolvedValue([
      {
        maNTD: 'hr-locked',
        maTaiKhoan: 'tk-locked',
        hoTen: 'Nguyễn Bị Khóa',
        chucVu: 'IT Recruiter',
        vaiTroTrongCongTy: 'RECRUITER',
        taiKhoan: { email: 'locked@vn.vn', sdt: null, trangThai: 'KHOA' },
        congViecs: [
          {
            trangThai: 'DA_AN',
            ngayHetHan: null,
            deletedAt: null,
            donXinViecs: [
              { trangThai: 'CHO_DUYET', lichPhongVans: [] },
            ],
          },
        ],
      },
      {
        maNTD: 'hr-1',
        maTaiKhoan: 'tk-hr-1',
        hoTen: 'Lê Thảo HR',
        chucVu: 'Talent Acquisition',
        vaiTroTrongCongTy: 'RECRUITER',
        taiKhoan: { email: 'thao@vn.vn', sdt: '0901234567', trangThai: 'HOATDONG' },
        congViecs: [
          {
            trangThai: 'DANG_TUYEN',
            ngayHetHan: new Date('2026-12-20T00:00:00.000Z'),
            deletedAt: null,
            donXinViecs: [
              {
                trangThai: 'CHO_DUYET',
                lichPhongVans: [],
              },
              {
                trangThai: 'PHONG_VAN',
                lichPhongVans: [
                  { trangThaiLich: 'Đã lên lịch' },
                  { trangThaiLich: 'Đã hủy' },
                ],
              },
            ],
          },
          {
            trangThai: 'HET_HAN',
            ngayHetHan: new Date('2026-11-30T00:00:00.000Z'),
            deletedAt: null,
            donXinViecs: [{ trangThai: 'CHO_DUYET', lichPhongVans: [] }],
          },
        ],
      },
      {
        maNTD: 'hr-owner',
        maTaiKhoan: 'tk-owner',
        hoTen: 'Trần Hoàng Owner',
        chucVu: 'Head of HR',
        vaiTroTrongCongTy: 'OWNER',
        taiKhoan: { email: 'owner@vn.vn', sdt: '0909999999', trangThai: 'HOATDONG' },
        congViecs: [
          {
            trangThai: 'DA_DUYET',
            ngayHetHan: null,
            deletedAt: null,
            donXinViecs: [{ trangThai: 'CHO_DUYET', lichPhongVans: [] }],
          },
        ],
      },
    ]);

    const res = await buildCompanyTeamOverview(
      prisma as unknown as PrismaService,
      'tk-owner',
    );

    expect(res.companyName).toBe('FPT Software');
    expect(res.summary).toEqual({
      totalMembers: 3,
      activeMembers: 2,
      ownersCount: 1,
      totalActiveJobs: 2,
      totalUnreviewedApplications: 2,
      totalTodayInterviews: 1,
    });
    expect(res.members.map((m) => m.maNTD)).toEqual([
      'hr-owner',
      'hr-1',
      'hr-locked',
    ]);
    expect(res.members[1]).toMatchObject({
      activeJobsCount: 1,
      totalJobsCount: 2,
      unreviewedApplicationsCount: 1,
      totalApplicationsCount: 3,
      todayInterviewsCount: 1,
    });
    expect(res.members[2]).toMatchObject({
      accountStatus: 'KHOA',
      activeJobsCount: 0,
      unreviewedApplicationsCount: 0,
      totalApplicationsCount: 1,
    });
  });
});
