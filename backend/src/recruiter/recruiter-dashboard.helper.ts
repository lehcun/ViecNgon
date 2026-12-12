import type { Prisma } from '@prisma/client';
import type {
  DashboardActionQueue,
  DashboardChartRange,
  DashboardDailyTrendPoint,
  DashboardFunnelSummary,
  DashboardRecentApplicantItem,
  DashboardRecentJobItem,
  EmployerDashboardOverviewResponse,
} from '@viecngon/types';
import { normalizeApplicationStatus } from '../applications/application-status.helper';
import { getEmployerContext } from '../common/utils/employer-scope.helper';
import type { PrismaService } from '../prisma/prisma.service';
import type { GetDashboardOverviewQueryDto } from './dto/get-dashboard-overview-query.dto';
import { getVnStartOfToday } from './recruiter-seat-limit.helper';

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const ACTIVE_JOB_STATUS = 'DA_DUYET';
const PENDING_JOB_STATUSES = ['CHO_DUYET', 'Chờ duyệt'];
const VIP_AD_LABELS = new Set(['DIAMOND', 'SUPER_HOT', 'HOT']);
const CLOSED_INTERVIEW_STATUSES = new Set([
  'HUY',
  'DA_HUY',
  'CANCELLED',
  'HOAN_THANH',
  'DA_HOAN_THANH',
  'TU_CHOI',
]);
const VN_WEEKDAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

const toVnDate = (d: Date) => new Date(d.getTime() + VN_OFFSET_MS);
const fromVnDay = (y: number, m: number, d: number) =>
  new Date(Date.UTC(y, m, d) - VN_OFFSET_MS);
const pad2 = (n: number) => String(n).padStart(2, '0');

function getVnDateKey(date: Date): string {
  const vn = toVnDate(date);
  return `${vn.getUTCFullYear()}-${pad2(vn.getUTCMonth() + 1)}-${pad2(vn.getUTCDate())}`;
}

function normalizeInterviewStatus(status?: string | null): string {
  return (status ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_');
}

function getVnTimeBoundaries(now: Date) {
  const vn = toVnDate(now);
  const [y, m, d, dow] = [
    vn.getUTCFullYear(),
    vn.getUTCMonth(),
    vn.getUTCDate(),
    vn.getUTCDay(),
  ];
  const mondayOffset = dow === 0 ? 6 : dow - 1;
  const startOfTodayVN = getVnStartOfToday(now);
  const startOfCurrentWeekVN = fromVnDay(y, m, d - mondayOffset);
  return {
    startOfTodayVN,
    endOfTodayVN: new Date(startOfTodayVN.getTime() + DAY_MS - 1),
    startOfCurrentMonthVN: fromVnDay(y, m, 1),
    startOfCurrentWeekVN,
    startOfLastWeekVN: new Date(startOfCurrentWeekVN.getTime() - 7 * DAY_MS),
    threeDaysFromNow: new Date(now.getTime() + 3 * DAY_MS),
  };
}

function buildTrendBuckets(
  now: Date,
  range: DashboardChartRange,
  apps: Array<{ ngayNop: Date }>,
): DashboardDailyTrendPoint[] {
  const days = range === '30d' ? 30 : 7;
  const vn = toVnDate(now);
  const counts = new Map<string, number>();
  for (const app of apps) {
    const key = getVnDateKey(new Date(app.ngayNop));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const points: DashboardDailyTrendPoint[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const dt = new Date(
      Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate() - i),
    );
    const dateKey = `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
    const label =
      range === '30d'
        ? `${pad2(dt.getUTCDate())}/${pad2(dt.getUTCMonth() + 1)}`
        : VN_WEEKDAY_LABELS[dt.getUTCDay()];
    points.push({
      date: dateKey,
      label,
      applications: counts.get(dateKey) ?? 0,
    });
  }
  return points;
}

function isActiveJobRecord(
  job: { trangThai: string; ngayHetHan: Date | null; deletedAt: Date | null },
  startOfTodayVN: Date,
): boolean {
  if (job.deletedAt !== null) return false;
  if ((job.trangThai ?? '').trim().toUpperCase() !== ACTIVE_JOB_STATUS)
    return false;
  return !job.ngayHetHan || new Date(job.ngayHetHan) >= startOfTodayVN;
}

function summarizeApplications(
  apps: Array<{
    trangThai: string;
    ngayNop: Date;
    aiMatchScore: number | null;
    congViec?: {
      trangThai: string;
      ngayHetHan: Date | null;
      deletedAt: Date | null;
    } | null;
  }>,
  bounds: ReturnType<typeof getVnTimeBoundaries>,
  now: Date,
  range: DashboardChartRange,
) {
  const funnel: DashboardFunnelSummary = {
    newApplications: 0,
    reviewed: 0,
    interview: 0,
    hired: 0,
  };
  let [appsThisWeek, appsLastWeek, unreviewedCount, highMatchUnreviewedCount] =
    [0, 0, 0, 0];

  for (const app of apps) {
    const canonical = normalizeApplicationStatus(app.trangThai);
    if (canonical === 'CHO_DUYET') {
      funnel.newApplications += 1;
      const onActiveJob =
        !app.congViec || isActiveJobRecord(app.congViec, bounds.startOfTodayVN);
      if (onActiveJob) {
        unreviewedCount += 1;
        if ((app.aiMatchScore ?? 0) >= 85) highMatchUnreviewedCount += 1;
      }
    } else if (canonical === 'DANG_XEM_XET') funnel.reviewed += 1;
    else if (canonical === 'PHONG_VAN') funnel.interview += 1;
    else if (canonical === 'DUOC_NHAN') funnel.hired += 1;

    const appliedAt = new Date(app.ngayNop);
    if (appliedAt >= bounds.startOfCurrentWeekVN) appsThisWeek += 1;
    else if (
      appliedAt >= bounds.startOfLastWeekVN &&
      appliedAt < bounds.startOfCurrentWeekVN
    )
      appsLastWeek += 1;
  }

  const percentChangeThisWeek =
    appsLastWeek > 0
      ? Number(
          (((appsThisWeek - appsLastWeek) / appsLastWeek) * 100).toFixed(1),
        )
      : appsThisWeek > 0
        ? 100
        : 0;

  return {
    totalApplicationsCount: apps.length,
    percentChangeThisWeek,
    funnel,
    unreviewedCount,
    highMatchUnreviewedCount,
    trend: buildTrendBuckets(now, range, apps),
  };
}

function buildActionQueue(
  unreviewedApplicationsCount: number,
  highMatchUnreviewedCount: number,
  todayInterviews: Array<{
    thoiGian: Date | null;
    hinhThuc: string;
    linkMeeting: string | null;
    trangThaiLich: string;
  }>,
  expiringJobs: Array<{
    maCongViec: string;
    tenCongViec: string;
    ngayHetHan: Date | null;
  }>,
  now: Date,
): DashboardActionQueue {
  const active = todayInterviews.filter(
    (iv) =>
      !CLOSED_INTERVIEW_STATUSES.has(
        normalizeInterviewStatus(iv.trangThaiLich),
      ),
  );
  const todayInterviewTimes = active
    .filter((iv) => iv.thoiGian != null)
    .map((iv) => {
      const vn = toVnDate(new Date(iv.thoiGian as Date));
      return `${pad2(vn.getUTCHours())}:${pad2(vn.getUTCMinutes())}`;
    });
  const firstExp = expiringJobs[0];
  return {
    unreviewedApplicationsCount,
    highMatchUnreviewedCount,
    todayInterviewsCount: active.length,
    todayInterviewTimes,
    hasOnlineInterviewToday: active.some(
      (iv) => iv.hinhThuc === 'ONLINE' || Boolean(iv.linkMeeting?.trim()),
    ),
    expiringJobsCount: expiringJobs.length,
    nearestExpiringJob: firstExp?.ngayHetHan
      ? {
          id: firstExp.maCongViec,
          title: firstExp.tenCongViec,
          daysLeft: Math.max(
            0,
            Math.ceil(
              (new Date(firstExp.ngayHetHan).getTime() - now.getTime()) /
                DAY_MS,
            ),
          ),
        }
      : null,
  };
}

async function queryDashboardData(
  prisma: PrismaService,
  companyId: string,
  jobWhere: Prisma.CongViecWhereInput,
  appWhere: Prisma.DonXinViecWhereInput,
  bounds: ReturnType<typeof getVnTimeBoundaries>,
) {
  const activeJobWhere: Prisma.CongViecWhereInput = {
    ...jobWhere,
    trangThai: ACTIVE_JOB_STATUS,
    OR: [{ ngayHetHan: null }, { ngayHetHan: { gte: bounds.startOfTodayVN } }],
  };
  const [
    company,
    totalJobsCount,
    jobsCreatedThisMonth,
    activeJobsCount,
    pendingJobsCount,
    allScopedApps,
    todayInterviews,
    expiringJobs,
    recentJobsRaw,
    recentApplicantsRaw,
  ] = await Promise.all([
    prisma.congTy.findUnique({
      where: { maCongTy: companyId },
      select: { tenCongTy: true },
    }),
    prisma.congViec.count({ where: jobWhere }),
    prisma.congViec.count({
      where: { ...jobWhere, ngayDang: { gte: bounds.startOfCurrentMonthVN } },
    }),
    prisma.congViec.count({
      where: { ...jobWhere, trangThai: ACTIVE_JOB_STATUS },
    }),
    prisma.congViec.count({
      where: { ...jobWhere, trangThai: { in: PENDING_JOB_STATUSES } },
    }),
    prisma.donXinViec.findMany({
      where: appWhere,
      select: {
        trangThai: true,
        ngayNop: true,
        aiMatchScore: true,
        congViec: {
          select: { trangThai: true, ngayHetHan: true, deletedAt: true },
        },
      },
    }),
    prisma.lichPhongVan.findMany({
      where: {
        thoiGian: { gte: bounds.startOfTodayVN, lte: bounds.endOfTodayVN },
        donXinViec: { deletedAt: null, congViec: activeJobWhere },
      },
      select: {
        thoiGian: true,
        hinhThuc: true,
        linkMeeting: true,
        trangThaiLich: true,
      },
      orderBy: { thoiGian: 'asc' },
    }),
    prisma.congViec.findMany({
      where: {
        ...jobWhere,
        trangThai: ACTIVE_JOB_STATUS,
        ngayHetHan: {
          gte: bounds.startOfTodayVN,
          lte: bounds.threeDaysFromNow,
        },
      },
      select: { maCongViec: true, tenCongViec: true, ngayHetHan: true },
      orderBy: { ngayHetHan: 'asc' },
    }),
    prisma.congViec.findMany({
      where: jobWhere,
      orderBy: { ngayDang: 'desc' },
      take: 4,
      select: {
        maCongViec: true,
        tenCongViec: true,
        slug: true,
        trangThai: true,
        doUuTien: true,
        nhanQuangCao: true,
        ngayDang: true,
        donXinViecs: {
          where: { deletedAt: null },
          select: { aiMatchScore: true },
        },
      },
    }),
    prisma.donXinViec.findMany({
      where: appWhere,
      orderBy: { ngayNop: 'desc' },
      take: 4,
      select: {
        maDon: true,
        ngayNop: true,
        trangThai: true,
        aiMatchScore: true,
        ungVien: {
          select: { maUngVien: true, tenUngVien: true, avatarUrl: true },
        },
        congViec: { select: { tenCongViec: true } },
      },
    }),
  ]);
  return {
    company,
    totalJobsCount,
    jobsCreatedThisMonth,
    activeJobsCount,
    pendingJobsCount,
    allScopedApps,
    todayInterviews,
    expiringJobs,
    recentJobsRaw,
    recentApplicantsRaw,
  };
}

export async function buildEmployerDashboardOverview(
  prisma: PrismaService,
  userId: string,
  query: GetDashboardOverviewQueryDto,
): Promise<EmployerDashboardOverviewResponse> {
  const ctx = await getEmployerContext(prisma, userId);
  const range: DashboardChartRange = query.range === '30d' ? '30d' : '7d';
  const effectiveScope = !ctx.isOwner
    ? 'mine'
    : query.scope === 'mine'
      ? 'mine'
      : 'company';
  const jobWhere: Prisma.CongViecWhereInput =
    effectiveScope === 'company'
      ? { nhaTuyenDung: { maCongTy: ctx.maCongTy }, deletedAt: null }
      : { maNTD: ctx.maNTD, deletedAt: null };
  const appWhere: Prisma.DonXinViecWhereInput = {
    deletedAt: null,
    congViec: jobWhere,
  };

  const now = new Date();
  const bounds = getVnTimeBoundaries(now);
  const data = await queryDashboardData(
    prisma,
    ctx.maCongTy,
    jobWhere,
    appWhere,
    bounds,
  );
  const appSummary = summarizeApplications(
    data.allScopedApps,
    bounds,
    now,
    range,
  );

  const recentJobs: DashboardRecentJobItem[] = data.recentJobsRaw.map((job) => {
    const adLabel = job.nhanQuangCao ?? null;
    return {
      id: job.maCongViec,
      title: job.tenCongViec,
      slug: job.slug,
      status: job.trangThai,
      applicationsCount: job.donXinViecs.length,
      highMatchCount: job.donXinViecs.filter(
        (app) => (app.aiMatchScore ?? 0) >= 80,
      ).length,
      isVip:
        job.doUuTien >= 3 || (adLabel !== null && VIP_AD_LABELS.has(adLabel)),
      adLabel,
      postedAt: new Date(job.ngayDang).toISOString(),
    };
  });

  const recentApplicants: DashboardRecentApplicantItem[] =
    data.recentApplicantsRaw.map((app) => ({
      applicationId: app.maDon,
      candidateId: app.ungVien.maUngVien,
      candidateName: app.ungVien.tenUngVien,
      avatarUrl: app.ungVien.avatarUrl ?? null,
      jobTitle: app.congViec.tenCongViec,
      aiMatchScore: app.aiMatchScore ?? null,
      appliedAt: new Date(app.ngayNop).toISOString(),
      status: app.trangThai,
    }));

  return {
    role: ctx.vaiTroTrongCongTy,
    effectiveScope,
    canSwitchScope: ctx.isOwner,
    companyName: data.company?.tenCongTy || 'Quý doanh nghiệp',
    recruiterName: ctx.hoTen,
    range,
    kpis: {
      totalJobs: {
        count: data.totalJobsCount,
        changeThisMonth: data.jobsCreatedThisMonth,
      },
      activeJobs: { count: data.activeJobsCount },
      pendingJobs: {
        count: data.pendingJobsCount,
        avgReviewTimeText: '~2h xét duyệt',
      },
      totalApplications: {
        count: appSummary.totalApplicationsCount,
        percentChangeThisWeek: appSummary.percentChangeThisWeek,
      },
    },
    trend: appSummary.trend,
    funnel: appSummary.funnel,
    actionQueue: buildActionQueue(
      appSummary.unreviewedCount,
      appSummary.highMatchUnreviewedCount,
      data.todayInterviews,
      data.expiringJobs,
      now,
    ),
    recentJobs,
    recentApplicants,
  };
}
