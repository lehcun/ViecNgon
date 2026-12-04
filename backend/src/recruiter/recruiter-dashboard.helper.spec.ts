import { createPrismaMock } from 'src/test/prisma-mock.util';
import type { PrismaService } from '../prisma/prisma.service';
import { buildEmployerDashboardOverview } from './recruiter-dashboard.helper';

describe('buildEmployerDashboardOverview', () => {
  let prisma: ReturnType<typeof createPrismaMock>;

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-04T05:00:00.000Z')); // 12:00 UTC+7
    prisma = createPrismaMock();
    prisma.congTy.findUnique.mockResolvedValue({ tenCongTy: 'FPT Software' });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('khóa RECRUITER về scope mine ngay cả khi truyền scope=company', async () => {
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'ntd-hr-1',
      maTaiKhoan: 'acc-hr-1',
      maCongTy: 'ct-1',
      hoTen: 'Nguyễn HR',
      vaiTroTrongCongTy: 'RECRUITER',
    });

    const res = await buildEmployerDashboardOverview(
      prisma as unknown as PrismaService,
      'acc-hr-1',
      { range: '7d', scope: 'company' },
    );

    expect(res.role).toBe('RECRUITER');
    expect(res.effectiveScope).toBe('mine');
    expect(res.canSwitchScope).toBe(false);
    expect(prisma.congViec.count).toHaveBeenCalledWith({
      where: { maNTD: 'ntd-hr-1', deletedAt: null },
    });
    expect(prisma.donXinViec.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          deletedAt: null,
          congViec: { maNTD: 'ntd-hr-1', deletedAt: null },
        },
      }),
    );
  });

  it('mặc định OWNER xem toàn công ty và cho phép chuyển sang mine', async () => {
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'ntd-owner',
      maTaiKhoan: 'acc-owner',
      maCongTy: 'ct-1',
      hoTen: 'Trần Owner',
      vaiTroTrongCongTy: 'OWNER',
    });

    const companyRes = await buildEmployerDashboardOverview(
      prisma as unknown as PrismaService,
      'acc-owner',
      {},
    );
    expect(companyRes.role).toBe('OWNER');
    expect(companyRes.effectiveScope).toBe('company');
    expect(companyRes.canSwitchScope).toBe(true);
    expect(prisma.congViec.count).toHaveBeenCalledWith({
      where: { nhaTuyenDung: { maCongTy: 'ct-1' }, deletedAt: null },
    });

    const mineRes = await buildEmployerDashboardOverview(
      prisma as unknown as PrismaService,
      'acc-owner',
      { scope: 'mine' },
    );
    expect(mineRes.effectiveScope).toBe('mine');
    expect(prisma.congViec.count).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ maNTD: 'ntd-owner', deletedAt: null }),
      }),
    );
  });

  it('tổng hợp đúng trend 7d/30d, funnel 4 bước và actionQueue hôm nay', async () => {
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'ntd-owner',
      maTaiKhoan: 'acc-owner',
      maCongTy: 'ct-1',
      hoTen: 'Trần Owner',
      vaiTroTrongCongTy: 'OWNER',
    });
    prisma.congViec.count
      .mockResolvedValueOnce(12)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(7)
      .mockResolvedValueOnce(2);

    prisma.donXinViec.findMany
      .mockResolvedValueOnce([
        { trangThai: 'CHO_DUYET', ngayNop: new Date('2026-12-04T03:00:00.000Z'), aiMatchScore: 90, congViec: { trangThai: 'DANG_TUYEN', ngayHetHan: new Date('2026-12-20T00:00:00.000Z'), deletedAt: null } },
        { trangThai: 'CHUA_XEM', ngayNop: new Date('2026-12-03T08:00:00.000Z'), aiMatchScore: 72, congViec: { trangThai: 'DANG_TUYEN', ngayHetHan: null, deletedAt: null } },
        { trangThai: 'CHO_DUYET', ngayNop: new Date('2026-12-03T09:00:00.000Z'), aiMatchScore: 95, congViec: { trangThai: 'HET_HAN', ngayHetHan: new Date('2026-11-30T00:00:00.000Z'), deletedAt: null } },
        { trangThai: 'DA_XEM', ngayNop: new Date('2026-12-02T08:00:00.000Z'), aiMatchScore: 81 },
        { trangThai: 'PHONG_VAN', ngayNop: new Date('2026-12-01T08:00:00.000Z'), aiMatchScore: 88 },
        { trangThai: 'TRUNG_TUYEN', ngayNop: new Date('2026-11-26T08:00:00.000Z'), aiMatchScore: 95 },
      ])
      .mockResolvedValueOnce([]);

    prisma.lichPhongVan.findMany.mockResolvedValue([
      {
        thoiGian: new Date('2026-12-04T07:00:00.000Z'), // 14:00 UTC+7
        hinhThuc: 'ONLINE',
        linkMeeting: 'https://meet.google.com/abc',
        trangThaiLich: 'Đã lên lịch',
      },
      {
        thoiGian: new Date('2026-12-04T09:30:00.000Z'), // 16:30 UTC+7
        hinhThuc: 'OFFLINE',
        linkMeeting: null,
        trangThaiLich: 'Đã hủy',
      },
    ]);

    prisma.congViec.findMany
      .mockResolvedValueOnce([
        {
          maCongViec: 'job-exp-1',
          tenCongViec: 'Senior Backend',
          ngayHetHan: new Date('2026-12-06T05:00:00.000Z'), // 2 days left
        },
      ])
      .mockResolvedValueOnce([]);

    const res7d = await buildEmployerDashboardOverview(
      prisma as unknown as PrismaService,
      'acc-owner',
      { range: '7d' },
    );

    expect(res7d.trend).toHaveLength(7);
    expect(res7d.trend[6]).toEqual({
      date: '2026-12-04',
      label: 'T6',
      applications: 1,
    });
    expect(res7d.funnel).toEqual({
      newApplications: 3,
      reviewed: 1,
      interview: 1,
      hired: 1,
    });
    expect(res7d.actionQueue).toEqual({
      unreviewedApplicationsCount: 2,
      highMatchUnreviewedCount: 1,
      todayInterviewsCount: 1,
      todayInterviewTimes: ['14:00'],
      hasOnlineInterviewToday: true,
      expiringJobsCount: 1,
      nearestExpiringJob: {
        id: 'job-exp-1',
        title: 'Senior Backend',
        daysLeft: 2,
      },
    });
    expect(res7d.kpis.totalApplications.percentChangeThisWeek).toBe(400);

    // Kiểm tra range 30d
    prisma.donXinViec.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce([]);
    prisma.lichPhongVan.findMany.mockResolvedValueOnce([]);
    prisma.congViec.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce([]);

    const res30d = await buildEmployerDashboardOverview(
      prisma as unknown as PrismaService,
      'acc-owner',
      { range: '30d' },
    );
    expect(res30d.trend).toHaveLength(30);
    expect(res30d.trend[29].label).toBe('04/12');
  });

  it('gắn isVip, highMatchCount cho recentJobs và giữ nguyên aiMatchScore (kể cả null) ở recentApplicants', async () => {
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'ntd-owner',
      maTaiKhoan: 'acc-owner',
      maCongTy: 'ct-1',
      hoTen: 'Trần Owner',
      vaiTroTrongCongTy: 'OWNER',
    });

    prisma.congViec.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        {
          maCongViec: 'job-1',
          tenCongViec: 'Senior NestJS',
          slug: 'senior-nestjs',
          trangThai: 'DANG_TUYEN',
          doUuTien: 3,
          nhanQuangCao: 'HOT',
          ngayDang: new Date('2026-12-01T00:00:00.000Z'),
          donXinViecs: [
            { aiMatchScore: 85 },
            { aiMatchScore: 80 },
            { aiMatchScore: 60 },
            { aiMatchScore: null },
          ],
        },
        {
          maCongViec: 'job-2',
          tenCongViec: 'QA Engineer',
          slug: 'qa-engineer',
          trangThai: 'CHO_DUYET',
          doUuTien: 0,
          nhanQuangCao: null,
          ngayDang: new Date('2026-12-02T00:00:00.000Z'),
          donXinViecs: [],
        },
      ]);

    prisma.donXinViec.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        {
          maDon: 'app-1',
          ngayNop: new Date('2026-12-04T04:00:00.000Z'),
          trangThai: 'CHO_DUYET',
          aiMatchScore: 92,
          ungVien: {
            maUngVien: 'uv-1',
            tenUngVien: 'Nguyễn Minh Tuấn',
            avatarUrl: null,
          },
          congViec: { tenCongViec: 'Senior NestJS' },
        },
        {
          maDon: 'app-2',
          ngayNop: new Date('2026-12-04T02:00:00.000Z'),
          trangThai: 'DA_XEM',
          aiMatchScore: null,
          ungVien: {
            maUngVien: 'uv-2',
            tenUngVien: 'Trần Thu Hà',
            avatarUrl: 'https://example.com/ha.jpg',
          },
          congViec: { tenCongViec: 'QA Engineer' },
        },
      ]);

    const res = await buildEmployerDashboardOverview(
      prisma as unknown as PrismaService,
      'acc-owner',
      {},
    );

    expect(res.recentJobs).toHaveLength(2);
    expect(res.recentJobs[0]).toMatchObject({
      id: 'job-1',
      isVip: true,
      adLabel: 'HOT',
      applicationsCount: 4,
      highMatchCount: 2,
    });
    expect(res.recentJobs[1]).toMatchObject({
      id: 'job-2',
      isVip: false,
      adLabel: null,
      applicationsCount: 0,
      highMatchCount: 0,
    });
    expect(res.recentApplicants[0].aiMatchScore).toBe(92);
    expect(res.recentApplicants[1].aiMatchScore).toBeNull();
  });
});
