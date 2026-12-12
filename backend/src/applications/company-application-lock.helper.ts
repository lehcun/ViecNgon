import { BadRequestException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type {
  CompanyApplicationLock,
  CompanyApplicationLockReason,
} from '@viecngon/types';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  type CanonicalApplicationStatus,
  normalizeApplicationStatus,
} from './application-status.helper';

const HIRED_COMPANY_COOLDOWN_MS = 90 * 24 * 60 * 60 * 1000;
const REJECTED_COMPANY_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;
const REAPPLY_SAME_JOB_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;
const ACTIVE_COMPANY_LOCK_STATUSES = new Set<CanonicalApplicationStatus>([
  'CHO_DUYET',
  'DANG_XEM_XET',
  'PHONG_VAN',
]);

export interface CompanyLockRow {
  maDon: string;
  maCongViec: string;
  trangThai: string;
  ngayNop: Date;
  ngayCapNhat: Date | null;
  ngayRut?: Date | null;
  congViec?: {
    tenCongViec: string;
    slug: string;
    nhaTuyenDung?: { maCongTy: string } | null;
  } | null;
}

export interface CandidateJobApplicationState {
  isApplied: boolean;
  status: string | null;
  applicationId: string | null;
  canReapply: boolean;
  reapplyEligibleAt: string | null;
  companyApplicationLock: CompanyApplicationLock | null;
}

export function formatDdMmYyyy(date: Date): string {
  const vn = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const d = String(vn.getUTCDate()).padStart(2, '0');
  const m = String(vn.getUTCMonth() + 1).padStart(2, '0');
  const y = vn.getUTCFullYear();
  return `${d}/${m}/${y}`;
}

function pickLatestCooldownLock(
  rows: CompanyLockRow[],
  now: Date,
  config: {
    targetStatus: CanonicalApplicationStatus;
    cooldownMs: number;
    reason: CompanyApplicationLockReason;
    buildMessage: (jobTitle: string, eligibleDateStr: string) => string;
  },
): CompanyApplicationLock | null {
  let latest: { lock: CompanyApplicationLock; eligibleMs: number } | null =
    null;

  for (const row of rows) {
    if (normalizeApplicationStatus(row.trangThai) !== config.targetStatus) {
      continue;
    }
    const anchorDate = row.ngayCapNhat ?? row.ngayNop;
    const eligibleAt = new Date(anchorDate.getTime() + config.cooldownMs);
    if (now.getTime() >= eligibleAt.getTime()) continue;

    if (!latest || eligibleAt.getTime() > latest.eligibleMs) {
      const jobTitle = row.congViec?.tenCongViec ?? 'vị trí khác';
      latest = {
        eligibleMs: eligibleAt.getTime(),
        lock: {
          reason: config.reason,
          applicationId: row.maDon,
          jobId: row.maCongViec,
          jobTitle,
          jobSlug: row.congViec?.slug ?? null,
          status: config.targetStatus,
          eligibleAt: eligibleAt.toISOString(),
          message: config.buildMessage(jobTitle, formatDdMmYyyy(eligibleAt)),
        },
      };
    }
  }

  return latest?.lock ?? null;
}

export function resolveCompanyLockFromRows(
  rows: CompanyLockRow[],
  now: Date = new Date(),
): CompanyApplicationLock | null {
  const hiredLock = pickLatestCooldownLock(rows, now, {
    targetStatus: 'DUOC_NHAN',
    cooldownMs: HIRED_COMPANY_COOLDOWN_MS,
    reason: 'RECENTLY_HIRED',
    buildMessage: (jobTitle, dateStr) =>
      `Bạn vừa trúng tuyển vị trí "${jobTitle}" tại công ty này. Bạn có thể ứng tuyển vị trí khác tại đây từ ngày ${dateStr}.`,
  });
  if (hiredLock) return hiredLock;

  for (const row of rows) {
    const canonical = normalizeApplicationStatus(row.trangThai) ?? 'CHO_DUYET';
    if (!ACTIVE_COMPANY_LOCK_STATUSES.has(canonical)) continue;
    const jobTitle = row.congViec?.tenCongViec ?? 'vị trí khác';
    return {
      reason: 'ACTIVE_APPLICATION',
      applicationId: row.maDon,
      jobId: row.maCongViec,
      jobTitle,
      jobSlug: row.congViec?.slug ?? null,
      status: canonical,
      eligibleAt: null,
      message: `Bạn đang có hồ sơ ứng tuyển vị trí "${jobTitle}" tại công ty này đang được xử lý. Vui lòng chờ kết quả hoặc rút đơn hiện tại trước khi ứng tuyển vị trí khác cùng công ty.`,
    };
  }

  return pickLatestCooldownLock(rows, now, {
    targetStatus: 'BI_LOAI',
    cooldownMs: REJECTED_COMPANY_COOLDOWN_MS,
    reason: 'RECENTLY_REJECTED',
    buildMessage: (jobTitle, dateStr) =>
      `Hồ sơ vị trí "${jobTitle}" tại công ty này chưa phù hợp. Bạn có thể ứng tuyển vị trí khác tại công ty này từ ngày ${dateStr}.`,
  });
}

export async function findCompanyApplicationLock(
  prisma: PrismaService | Prisma.TransactionClient,
  maUngVien: string,
  maCongTy: string,
  excludeJobId: string,
  now: Date = new Date(),
): Promise<CompanyApplicationLock | null> {
  if (!maUngVien || !maCongTy) return null;

  const rows =
    (await prisma.donXinViec.findMany({
      where: {
        maUngVien,
        deletedAt: null,
        maCongViec: { not: excludeJobId },
        congViec: { deletedAt: null, nhaTuyenDung: { maCongTy } },
      },
      orderBy: [{ ngayCapNhat: 'desc' }, { ngayNop: 'desc' }],
      select: {
        maDon: true,
        maCongViec: true,
        trangThai: true,
        ngayNop: true,
        ngayCapNhat: true,
        congViec: { select: { tenCongViec: true, slug: true } },
      },
    })) ?? [];

  return resolveCompanyLockFromRows(rows as CompanyLockRow[], now);
}

export async function assertCanApplyToCompany(
  prisma: PrismaService | Prisma.TransactionClient,
  maUngVien: string,
  maCongTy: string | null | undefined,
  excludeJobId: string,
  now: Date = new Date(),
): Promise<void> {
  if (!maCongTy) return;
  const lock = await findCompanyApplicationLock(
    prisma,
    maUngVien,
    maCongTy,
    excludeJobId,
    now,
  );
  if (lock) throw new BadRequestException(lock.message);
}

export async function resolveCandidateJobApplicationStates(
  prisma: PrismaService,
  userId: string | undefined,
  jobs: Array<{ maCongViec: string; maCongTy?: string | null }>,
  now: Date = new Date(),
): Promise<Map<string, CandidateJobApplicationState>> {
  const result = new Map<string, CandidateJobApplicationState>();
  if (!userId || jobs.length === 0) return result;

  const candidate = await prisma.ungVien.findUnique({
    where: { maTaiKhoan: userId },
    select: { maUngVien: true },
  });
  if (!candidate) return result;

  const jobIds = Array.from(new Set(jobs.map((j) => j.maCongViec)));
  const companyIds = Array.from(
    new Set(jobs.map((j) => j.maCongTy).filter((id): id is string => Boolean(id))),
  );
  const orFilters: Array<Record<string, unknown>> = [
    { maCongViec: { in: jobIds } },
  ];
  if (companyIds.length > 0) {
    orFilters.push({ nhaTuyenDung: { maCongTy: { in: companyIds } } });
  }

  const rows =
    ((await prisma.donXinViec.findMany({
      where: {
        maUngVien: candidate.maUngVien,
        deletedAt: null,
        congViec: { deletedAt: null, OR: orFilters },
      },
      orderBy: [{ ngayCapNhat: 'desc' }, { ngayNop: 'desc' }],
      select: {
        maDon: true,
        maCongViec: true,
        trangThai: true,
        ngayNop: true,
        ngayCapNhat: true,
        ngayRut: true,
        congViec: {
          select: {
            tenCongViec: true,
            slug: true,
            nhaTuyenDung: { select: { maCongTy: true } },
          },
        },
      },
    })) as CompanyLockRow[] | undefined) ?? [];

  for (const job of jobs) {
    const directApps = rows
      .filter((r) => r.maCongViec === job.maCongViec)
      .sort((a, b) => b.ngayNop.getTime() - a.ngayNop.getTime());

    const companyLock = job.maCongTy
      ? resolveCompanyLockFromRows(
          rows.filter(
            (r) =>
              r.congViec?.nhaTuyenDung?.maCongTy === job.maCongTy &&
              r.maCongViec !== job.maCongViec,
          ),
          now,
        )
      : null;

    if (directApps.length > 0) {
      const latest = directApps[0];
      const canonical = normalizeApplicationStatus(latest.trangThai) ?? 'CHO_DUYET';
      if (canonical !== 'BI_LOAI' && canonical !== 'DA_RUT') {
        result.set(job.maCongViec, {
          isApplied: true,
          status: latest.trangThai,
          applicationId: latest.maDon,
          canReapply: false,
          reapplyEligibleAt: null,
          companyApplicationLock: null,
        });
        continue;
      }

      const anchorDate = latest.ngayRut ?? latest.ngayCapNhat ?? latest.ngayNop;
      const eligibleAt = new Date(
        anchorDate.getTime() + REAPPLY_SAME_JOB_COOLDOWN_MS,
      );
      if (now.getTime() < eligibleAt.getTime()) {
        result.set(job.maCongViec, {
          isApplied: true,
          status: canonical,
          applicationId: latest.maDon,
          canReapply: false,
          reapplyEligibleAt: eligibleAt.toISOString(),
          companyApplicationLock: null,
        });
      } else {
        result.set(job.maCongViec, {
          isApplied: false,
          status: canonical,
          applicationId: latest.maDon,
          canReapply: !companyLock,
          reapplyEligibleAt: null,
          companyApplicationLock: companyLock,
        });
      }
      continue;
    }

    result.set(job.maCongViec, {
      isApplied: false,
      status: null,
      applicationId: null,
      canReapply: false,
      reapplyEligibleAt: null,
      companyApplicationLock: companyLock,
    });
  }

  return result;
}
