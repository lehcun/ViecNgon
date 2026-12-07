import type {
  AccountStatus,
  CompanyTeamMemberWorkload,
  CompanyTeamOverviewResponse,
  TeamInviteItem,
} from '@viecngon/types';
import { normalizeApplicationStatus } from '../applications/application-status.helper';
import { isCorporateEmail } from '../common/utils/email-domain.util';
import {
  assertEmployerOwner,
  getEmployerContext,
} from '../common/utils/employer-scope.helper';
import type { PrismaService } from '../prisma/prisma.service';
import { computeCompanySeatQuota } from './recruiter-seat-limit.helper';

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const ACTIVE_JOB_STATUS_SET = new Set([
  'DANG_TUYEN',
  'DA_DUYET',
  'ĐANG TUYỂN',
  'ĐANG NHẬN HỒ SƠ',
]);
const CLOSED_INTERVIEW_STATUSES = new Set([
  'HUY',
  'DA_HUY',
  'CANCELLED',
  'HOAN_THANH',
  'DA_HOAN_THANH',
  'TU_CHOI',
]);

function getVnTodayBounds(now: Date) {
  const vn = new Date(now.getTime() + VN_OFFSET_MS);
  const startOfTodayVN = new Date(
    Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate()) - VN_OFFSET_MS,
  );
  return {
    startOfTodayVN,
    endOfTodayVN: new Date(startOfTodayVN.getTime() + DAY_MS - 1),
  };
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

function isActiveJobRecord(
  job: { trangThai: string; ngayHetHan: Date | null; deletedAt: Date | null },
  startOfTodayVN: Date,
): boolean {
  if (job.deletedAt !== null) return false;
  if (!ACTIVE_JOB_STATUS_SET.has((job.trangThai ?? '').trim().toUpperCase())) {
    return false;
  }
  return !job.ngayHetHan || new Date(job.ngayHetHan) >= startOfTodayVN;
}

export async function buildCompanyTeamOverview(
  prisma: PrismaService,
  userId: string,
): Promise<CompanyTeamOverviewResponse> {
  const ctx = await getEmployerContext(prisma, userId);
  assertEmployerOwner(ctx, 'xem danh sách và khối lượng công việc đội ngũ HR');

  const now = new Date();
  const { startOfTodayVN, endOfTodayVN } = getVnTodayBounds(now);
  const sevenDaysAgo = new Date(now.getTime() - 7 * DAY_MS);

  const [company, rawMembers, seatQuota, rawInvites] = await Promise.all([
    prisma.congTy.findUnique({
      where: { maCongTy: ctx.maCongTy },
      select: { tenCongTy: true },
    }),
    prisma.nhaTuyenDung.findMany({
      where: {
        maCongTy: ctx.maCongTy,
        taiKhoan: { deletedAt: null },
      },
      select: {
        maNTD: true,
        maTaiKhoan: true,
        hoTen: true,
        chucVu: true,
        vaiTroTrongCongTy: true,
        taiKhoan: { select: { email: true, sdt: true, trangThai: true } },
        congViecs: {
          where: { deletedAt: null },
          select: {
            trangThai: true,
            ngayHetHan: true,
            deletedAt: true,
            donXinViecs: {
              where: { deletedAt: null },
              select: {
                trangThai: true,
                lichPhongVans: {
                  where: { thoiGian: { gte: startOfTodayVN, lte: endOfTodayVN } },
                  select: { trangThaiLich: true },
                },
              },
            },
          },
        },
      },
    }),
    computeCompanySeatQuota(prisma, ctx.maCongTy),
    prisma.teamInvite.findMany({
      where: {
        maCongTy: ctx.maCongTy,
        trangThai: 'PENDING',
        createdAt: { gte: sevenDaysAgo },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: {
        nguoiMoi: {
          select: { hoTen: true, taiKhoan: { select: { email: true } } },
        },
      },
    }),
  ]);

  const members: CompanyTeamMemberWorkload[] = rawMembers
    .map((m) => {
      const role =
        (m.vaiTroTrongCongTy ?? '').trim().toUpperCase() === 'OWNER'
          ? ('OWNER' as const)
          : ('RECRUITER' as const);

      let activeJobsCount = 0;
      let unreviewedApplicationsCount = 0;
      let totalApplicationsCount = 0;
      let todayInterviewsCount = 0;

      for (const job of m.congViecs ?? []) {
        const isActive = isActiveJobRecord(job, startOfTodayVN);
        if (isActive) activeJobsCount += 1;

        for (const app of job.donXinViecs ?? []) {
          totalApplicationsCount += 1;
          if (!isActive) continue;
          if (normalizeApplicationStatus(app.trangThai) === 'CHO_DUYET') {
            unreviewedApplicationsCount += 1;
          }
          for (const iv of app.lichPhongVans ?? []) {
            if (!CLOSED_INTERVIEW_STATUSES.has(normalizeInterviewStatus(iv.trangThaiLich))) {
              todayInterviewsCount += 1;
            }
          }
        }
      }

      return {
        maNTD: m.maNTD,
        maTaiKhoan: m.maTaiKhoan,
        hoTen: m.hoTen?.trim() || m.taiKhoan.email,
        email: m.taiKhoan.email,
        sdt: m.taiKhoan.sdt ?? null,
        chucVu: m.chucVu ?? null,
        vaiTroTrongCongTy: role,
        accountStatus: (m.taiKhoan.trangThai as AccountStatus) || 'HOATDONG',
        isCurrentUser: m.maNTD === ctx.maNTD,
        isCorporateEmail: isCorporateEmail(m.taiKhoan.email),
        activeJobsCount,
        totalJobsCount: (m.congViecs ?? []).length,
        unreviewedApplicationsCount,
        totalApplicationsCount,
        todayInterviewsCount,
      };
    })
    .sort((a, b) => {
      if (a.vaiTroTrongCongTy !== b.vaiTroTrongCongTy) {
        return a.vaiTroTrongCongTy === 'OWNER' ? -1 : 1;
      }
      if (a.isCurrentUser !== b.isCurrentUser) {
        return a.isCurrentUser ? -1 : 1;
      }
      return a.hoTen.localeCompare(b.hoTen, 'vi');
    });

  const pendingInvites: TeamInviteItem[] = (rawInvites ?? []).map((inv) => ({
    id: inv.maLoiMoi,
    email: inv.email,
    role: 'RECRUITER',
    status: inv.expiresAt <= now ? 'EXPIRED' : 'PENDING',
    expiresAt: inv.expiresAt.toISOString(),
    createdAt: inv.createdAt.toISOString(),
    invitedByName:
      inv.nguoiMoi?.hoTen?.trim() ||
      inv.nguoiMoi?.taiKhoan?.email ||
      'Owner doanh nghiệp',
  }));

  return {
    companyName: company?.tenCongTy || 'Quý doanh nghiệp',
    summary: {
      totalMembers: members.length,
      activeMembers: members.filter((m) => m.accountStatus === 'HOATDONG').length,
      ownersCount: members.filter((m) => m.vaiTroTrongCongTy === 'OWNER').length,
      totalActiveJobs: members.reduce((s, m) => s + m.activeJobsCount, 0),
      totalUnreviewedApplications: members.reduce(
        (s, m) => s + m.unreviewedApplicationsCount,
        0,
      ),
      totalTodayInterviews: members.reduce((s, m) => s + m.todayInterviewsCount, 0),
    },
    members,
    seatQuota,
    pendingInvites,
  };
}
