import type { Prisma } from '@prisma/client';
import type { JobDeleteBlocker, JobDeleteCheckResponse } from '@viecngon/types';
import type { PrismaService } from '../prisma/prisma.service';

type PrismaClientLike = PrismaService | Prisma.TransactionClient;

const EMPLOYED_OR_PENDING_RESIGN_KEYS = new Set([
  'TRUNG_TUYEN',
  'DUOC_NHAN',
  'DA_TUYEN',
  'HIRED',
  'TRÚNG TUYỂN',
  'ĐƯỢC NHẬN',
  'CHO_HR_XAC_NHAN_NGHI',
  'CHO_UV_XAC_NHAN_NGHI',
]);

const FINISHED_APPLICATION_KEYS = new Set([
  'TU_CHOI',
  'KHONG_PHU_HOP',
  'BI_LOAI',
  'TỪ CHỐI',
  'KHÔNG PHÙ HỢP',
  'BỊ LOẠI',
  'DA_NGHI_VIEC',
  'DA_RUT',
  'ĐÃ RÚT',
  'ĐÃ RÚT ĐƠN',
]);

const CLOSED_INTERVIEW_STATUS_KEYS = new Set([
  'DA_HUY',
  'ĐÃ HỦY',
  'HUY',
  'CANCELLED',
  'HOAN_THANH',
  'HOÀN THÀNH',
  'COMPLETED',
  'TU_CHOI',
  'TỪ CHỐI',
]);

const ALREADY_HIDDEN_JOB_STATUS_KEYS = new Set([
  'DA_AN',
  'ĐÃ ẨN',
  'DA_DONG',
  'ĐÃ ĐÓNG',
  'NHAP',
  'NHÁP',
]);

function normalizeKey(value?: string | null): string {
  return (value ?? '').trim().toUpperCase();
}

export async function evaluateJobDeleteConstraints(
  db: PrismaClientLike,
  job: { maCongViec: string; trangThai?: string | null },
  now = new Date(),
): Promise<JobDeleteCheckResponse> {
  const [apps, interviews] = await Promise.all([
    db.donXinViec.findMany({
      where: { maCongViec: job.maCongViec, deletedAt: null },
      select: { trangThai: true },
    }),
    db.lichPhongVan.findMany({
      where: {
        donXinViec: { maCongViec: job.maCongViec, deletedAt: null },
        thoiGian: { gt: now },
      },
      select: { trangThaiLich: true },
    }),
  ]);

  const blockers: JobDeleteBlocker[] = [];

  const employedCount = apps.filter((app) =>
    EMPLOYED_OR_PENDING_RESIGN_KEYS.has(normalizeKey(app.trangThai)),
  ).length;
  if (employedCount > 0) {
    blockers.push({
      code: 'JOB_EMPLOYED_CANDIDATES',
      label: 'Ứng viên đã trúng tuyển / chờ xác nhận nghỉ việc',
      count: employedCount,
      detail: `Tin tuyển dụng này đang có ${employedCount} ứng viên ở trạng thái Trúng tuyển hoặc đang chờ xác nhận nghỉ việc 2 chiều.`,
    });
  }

  const pendingAppsCount = apps.filter((app) => {
    const key = normalizeKey(app.trangThai);
    return (
      !FINISHED_APPLICATION_KEYS.has(key) &&
      !EMPLOYED_OR_PENDING_RESIGN_KEYS.has(key)
    );
  }).length;
  if (pendingAppsCount > 0) {
    blockers.push({
      code: 'JOB_PENDING_APPLICATIONS',
      label: 'Đơn ứng tuyển đang xử lý',
      count: pendingAppsCount,
      detail: `Đang có ${pendingAppsCount} hồ sơ ứng tuyển của ứng viên chờ duyệt hoặc trong quy trình phỏng vấn trên tin này.`,
    });
  }

  const upcomingInterviewsCount = interviews.filter(
    (iv) => !CLOSED_INTERVIEW_STATUS_KEYS.has(normalizeKey(iv.trangThaiLich)),
  ).length;
  if (upcomingInterviewsCount > 0) {
    blockers.push({
      code: 'JOB_UPCOMING_INTERVIEWS',
      label: 'Lịch phỏng vấn sắp diễn ra',
      count: upcomingInterviewsCount,
      detail: `Tin tuyển dụng này đang có ${upcomingInterviewsCount} lịch phỏng vấn sắp diễn ra với ứng viên.`,
    });
  }

  const isAlreadyHidden = ALREADY_HIDDEN_JOB_STATUS_KEYS.has(
    normalizeKey(job.trangThai),
  );

  return {
    canDelete: blockers.length === 0,
    jobId: job.maCongViec,
    blockers,
    suggestHide: blockers.length > 0 && !isAlreadyHidden,
  };
}
