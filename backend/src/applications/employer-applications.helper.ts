import type {
  ApplicationItem,
  ApplicationTodayInterview,
  CandidateGraduationStatus,
  CvIdentityCheckResult,
} from '@viecngon/types';
import { parseStoredJson } from 'src/candidate/utils/cv-identity-check.util';
import {
  getEmployerContext,
  resolveEffectiveEmployerScope,
} from 'src/common/utils/employer-scope.helper';
import type { PrismaService } from 'src/prisma/prisma.service';

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const ACTIVE_JOB_STATUS_KEYS = new Set([
  'DANG_TUYEN',
  'DA_DUYET',
  'ACTIVE',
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

const pad2 = (n: number) => String(n).padStart(2, '0');

function getVnTodayRange(now: Date) {
  const vn = new Date(now.getTime() + VN_OFFSET_MS);
  const startOfTodayVN = new Date(
    Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate()) - VN_OFFSET_MS,
  );
  const endOfTodayVN = new Date(startOfTodayVN.getTime() + DAY_MS - 1);
  return { startOfTodayVN, endOfTodayVN };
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

function resolveGraduation(
  hocVans: Array<{ tenTruong: string; nganhHoc: string; ngayTotNghiep: Date | null }>,
  endOfTodayVN: Date,
): { graduationStatus: CandidateGraduationStatus; educationLabel: string | null } {
  if (!hocVans || hocVans.length === 0) {
    return { graduationStatus: 'CHUA_CAP_NHAT', educationLabel: null };
  }
  const isStudying = hocVans.some(
    (h) => !h.ngayTotNghiep || new Date(h.ngayTotNghiep) > endOfTodayVN,
  );
  const first = hocVans[0];
  const educationLabel =
    [first.tenTruong?.trim(), first.nganhHoc?.trim()].filter(Boolean).join(' • ') ||
    null;
  return {
    graduationStatus: isStudying ? 'CHUA_TOT_NGHIEP' : 'DA_TOT_NGHIEP',
    educationLabel,
  };
}

function resolveIsJobActive(
  job: { trangThai: string; ngayHetHan: Date | null; deletedAt: Date | null },
  startOfTodayVN: Date,
): boolean {
  if (job.deletedAt !== null) return false;
  const statusKey = (job.trangThai ?? '').trim().toUpperCase();
  if (!ACTIVE_JOB_STATUS_KEYS.has(statusKey)) return false;
  if (job.ngayHetHan && new Date(job.ngayHetHan) < startOfTodayVN) return false;
  return true;
}

function resolveTodayInterview(
  interviews: Array<{
    thoiGian: Date | null;
    hinhThuc: string;
    linkMeeting: string | null;
    trangThaiLich: string;
  }>,
): ApplicationTodayInterview | null {
  const active = interviews.find(
    (iv) =>
      iv.thoiGian != null &&
      !CLOSED_INTERVIEW_STATUSES.has(normalizeInterviewStatus(iv.trangThaiLich)),
  );
  if (!active || !active.thoiGian) return null;
  const vn = new Date(new Date(active.thoiGian).getTime() + VN_OFFSET_MS);
  return {
    time: `${pad2(vn.getUTCHours())}:${pad2(vn.getUTCMinutes())}`,
    isOnline: active.hinhThuc === 'ONLINE' || Boolean(active.linkMeeting?.trim()),
    linkMeeting: active.linkMeeting ?? null,
  };
}

export async function fetchCandidatesForEmployer(
  prisma: PrismaService,
  maTaiKhoan: string,
  requestedScope?: string,
  pagination?: { page?: number; limit?: number },
): Promise<ApplicationItem[]> {
  const ctx = await getEmployerContext(prisma, maTaiKhoan);
  const scope = resolveEffectiveEmployerScope(ctx, requestedScope);
  const { startOfTodayVN, endOfTodayVN } = getVnTodayRange(new Date());
  const take = Math.min(200, Math.max(1, Number(pagination?.limit) || 200));
  const page = Math.max(1, Number(pagination?.page) || 1);
  const skip = (page - 1) * take;

  const applications = await prisma.donXinViec.findMany({
    where: {
      deletedAt: null,
      congViec:
        scope === 'company'
          ? { nhaTuyenDung: { maCongTy: ctx.maCongTy } }
          : { maNTD: ctx.maNTD },
    },
    skip,
    take,
    include: {
      ungVien: {
        select: {
          maUngVien: true,
          tenUngVien: true,
          avatarUrl: true,
          cvUrl: true,
          taiKhoan: { select: { email: true, sdt: true } },
          hocVans: {
            select: { tenTruong: true, nganhHoc: true, ngayTotNghiep: true },
            orderBy: { ngayBatDau: 'desc' },
          },
          kyNangs: {
            take: 4,
            select: { kyNang: { select: { tenKyNang: true } } },
          },
        },
      },
      congViec: {
        select: {
          maCongViec: true,
          tenCongViec: true,
          trangThai: true,
          ngayHetHan: true,
          deletedAt: true,
          maNTD: true,
          nhaTuyenDung: {
            select: { hoTen: true, taiKhoan: { select: { email: true } } },
          },
        },
      },
      lichPhongVans: {
        where: { thoiGian: { gte: startOfTodayVN, lte: endOfTodayVN } },
        select: {
          thoiGian: true,
          hinhThuc: true,
          linkMeeting: true,
          trangThaiLich: true,
        },
        orderBy: { thoiGian: 'asc' },
      },
    },
    orderBy: { ngayNop: 'desc' },
  });

  return applications.map((app) => {
    const edu = resolveGraduation(app.ungVien.hocVans ?? [], endOfTodayVN);
    return {
      applicationId: app.maDon,
      candidateId: app.ungVien.maUngVien,
      candidateName: app.ungVien.tenUngVien,
      avatarUrl: app.ungVien.avatarUrl,
      contactEmail: app.ungVien.taiKhoan.email,
      jobId: app.congViec.maCongViec,
      jobTitle: app.congViec.tenCongViec,
      jobStatus: app.congViec.trangThai,
      isJobActive: resolveIsJobActive(app.congViec, startOfTodayVN),
      appliedAt: app.ngayNop,
      status: app.trangThai,
      cvUrl: app.fileCvUrl || app.ungVien.cvUrl,
      aiMatchScore: app.aiMatchScore ?? null,
      graduationStatus: edu.graduationStatus,
      educationLabel: edu.educationLabel,
      skills: (app.ungVien.kyNangs ?? [])
        .map((k) => k.kyNang?.tenKyNang)
        .filter((s): s is string => Boolean(s)),
      todayInterview: resolveTodayInterview(app.lichPhongVans ?? []),
      identityCheck: parseStoredJson<CvIdentityCheckResult>(
        app.identityCheckJson,
      ),
      ownerHrId: app.congViec.maNTD,
      ownerHrName:
        app.congViec.nhaTuyenDung?.hoTen?.trim() ||
        app.congViec.nhaTuyenDung?.taiKhoan?.email ||
        undefined,
      isOwnedByCurrentHr: app.congViec.maNTD === ctx.maNTD,
    };
  });
}
