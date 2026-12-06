import type { Prisma } from '@prisma/client';
import type {
  AdminUserDeleteBlocker,
  AdminUserDeleteCheckResponse,
  AdminUserRole,
} from '@viecngon/types';
import type { PrismaService } from '../../prisma/prisma.service';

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
]);

function isEmploymentLockedStatus(status?: string | null): boolean {
  return EMPLOYED_OR_PENDING_RESIGN_KEYS.has(normalizeKey(status));
}

function isFinishedApplicationStatus(status?: string | null): boolean {
  return FINISHED_APPLICATION_KEYS.has(normalizeKey(status));
}

const ACTIVE_JOB_STATUS_KEYS = new Set([
  'DA_DUYET',
  'ĐÃ DUYỆT',
  'APPROVED',
  'DANG_TUYEN',
  'ĐANG TUYỂN',
  'ACTIVE',
  'CHO_DUYET',
  'CHỜ DUYỆT',
]);

const ACTIVE_CAMPAIGN_STATUS_KEYS = new Set([
  'DANG_CHAY',
  'ĐANG CHẠY',
  'ACTIVE',
  'HOAT_DONG',
  'HOẠT ĐỘNG',
]);

const PENDING_PAYMENT_STATUS_KEYS = new Set([
  'PENDING',
  'CHO_THANH_TOAN',
  'CHỜ THANH TOÁN',
  'CHỜ XỬ LÝ',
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

function normalizeKey(value?: string | null): string {
  return (value ?? '').trim().toUpperCase();
}

export const TARGET_ACCOUNT_DELETE_SELECT = {
  maTaiKhoan: true,
  email: true,
  vaiTro: true,
  trangThai: true,
  ungVien: { select: { maUngVien: true } },
  nhaTuyenDung: {
    select: {
      maNTD: true,
      maCongTy: true,
      vaiTroTrongCongTy: true,
    },
  },
} as const;

export interface TargetAccountForDelete {
  maTaiKhoan: string;
  email: string;
  vaiTro: string;
  trangThai: string;
  ungVien?: { maUngVien: string } | null;
  nhaTuyenDung?: {
    maNTD: string;
    maCongTy: string;
    vaiTroTrongCongTy: string;
  } | null;
}

export async function evaluateUserDeleteConstraints(
  db: PrismaClientLike,
  target: TargetAccountForDelete,
  currentAdminId: string,
  now = new Date(),
): Promise<AdminUserDeleteCheckResponse> {
  const blockers: AdminUserDeleteBlocker[] = [];

  if (target.maTaiKhoan === currentAdminId) {
    blockers.push({
      code: 'SELF_DELETE',
      label: 'Tài khoản đang đăng nhập',
      count: 1,
      detail: 'Không thể tự xóa tài khoản quản trị đang đăng nhập.',
    });
  }

  if (target.vaiTro === 'ADMIN' && target.trangThai === 'HOATDONG') {
    const activeAdmins = await db.taiKhoan.count({
      where: { vaiTro: 'ADMIN', trangThai: 'HOATDONG', deletedAt: null },
    });
    if (activeAdmins <= 1) {
      blockers.push({
        code: 'LAST_ACTIVE_ADMIN',
        label: 'Quản trị viên duy nhất',
        count: 1,
        detail:
          'Không thể xóa tài khoản quản trị viên hoạt động cuối cùng của hệ thống.',
      });
    }
  }

  if (target.vaiTro === 'NHATUYENDUNG' && target.nhaTuyenDung) {
    const { maNTD, maCongTy, vaiTroTrongCongTy } = target.nhaTuyenDung;
    const [jobs, apps, interviews, campaigns, companyHrs] = await Promise.all([
      db.congViec.findMany({
        where: { maNTD, deletedAt: null },
        select: { trangThai: true, ngayHetHan: true },
      }),
      db.donXinViec.findMany({
        where: { congViec: { maNTD }, deletedAt: null },
        select: { trangThai: true },
      }),
      db.lichPhongVan.findMany({
        where: {
          donXinViec: { congViec: { maNTD }, deletedAt: null },
          thoiGian: { gt: now },
        },
        select: { trangThaiLich: true },
      }),
      db.muaQuangCao.findMany({
        where: { maNTD },
        select: {
          trangThai: true,
          ngayKetThuc: true,
          thanhToans: { select: { trangThaiTT: true } },
        },
      }),
      db.nhaTuyenDung.findMany({
        where: {
          maCongTy,
          maNTD: { not: maNTD },
          taiKhoan: { deletedAt: null, trangThai: 'HOATDONG' },
        },
        select: { vaiTroTrongCongTy: true },
      }),
    ]);

    const activeJobsCount = jobs.filter((job) => {
      const key = normalizeKey(job.trangThai);
      if (!ACTIVE_JOB_STATUS_KEYS.has(key)) return false;
      if (job.ngayHetHan && job.ngayHetHan < now) return false;
      return true;
    }).length;
    if (activeJobsCount > 0) {
      blockers.push({
        code: 'HR_ACTIVE_JOBS',
        label: 'Tin tuyển dụng đang mở / chờ duyệt',
        count: activeJobsCount,
        detail: `HR đang phụ trách ${activeJobsCount} tin tuyển dụng đang hiển thị hoặc chờ duyệt.`,
      });
    }

    const pendingAppsCount = apps.filter(
      (app) => !isFinishedApplicationStatus(app.trangThai),
    ).length;
    if (pendingAppsCount > 0) {
      blockers.push({
        code: 'HR_PENDING_APPLICATIONS',
        label: 'Đơn ứng tuyển chưa kết thúc',
        count: pendingAppsCount,
        detail: `Có ${pendingAppsCount} đơn ứng tuyển trên các tin của HR này chưa được xử lý xong hoặc đang chờ xác nhận nghỉ việc.`,
      });
    }

    const upcomingInterviewsCount = interviews.filter(
      (iv) => !CLOSED_INTERVIEW_STATUS_KEYS.has(normalizeKey(iv.trangThaiLich)),
    ).length;
    if (upcomingInterviewsCount > 0) {
      blockers.push({
        code: 'HR_UPCOMING_INTERVIEWS',
        label: 'Lịch phỏng vấn sắp diễn ra',
        count: upcomingInterviewsCount,
        detail: `HR đang có ${upcomingInterviewsCount} lịch phỏng vấn sắp diễn ra với ứng viên.`,
      });
    }

    const activeCampaignOrPaymentCount = campaigns.filter((c) => {
      const isCampaignActive =
        ACTIVE_CAMPAIGN_STATUS_KEYS.has(normalizeKey(c.trangThai)) &&
        c.ngayKetThuc > now;
      const hasPendingPayment = (c.thanhToans ?? []).some((p) =>
        PENDING_PAYMENT_STATUS_KEYS.has(normalizeKey(p.trangThaiTT)),
      );
      return isCampaignActive || hasPendingPayment;
    }).length;
    if (activeCampaignOrPaymentCount > 0) {
      blockers.push({
        code: 'HR_ACTIVE_CAMPAIGNS_OR_PAYMENTS',
        label: 'Gói dịch vụ / giao dịch đang hiệu lực',
        count: activeCampaignOrPaymentCount,
        detail: `HR đang có ${activeCampaignOrPaymentCount} chiến dịch quảng cáo còn hiệu lực hoặc giao dịch đang chờ thanh toán.`,
      });
    }

    if (normalizeKey(vaiTroTrongCongTy) === 'OWNER') {
      const otherOwners = companyHrs.filter(
        (hr) => normalizeKey(hr.vaiTroTrongCongTy) === 'OWNER',
      ).length;
      const otherMembers = companyHrs.length;
      if (otherOwners === 0 && otherMembers > 0) {
        blockers.push({
          code: 'HR_SOLE_COMPANY_OWNER',
          label: 'Owner duy nhất của công ty',
          count: otherMembers,
          detail: `Đây là Owner duy nhất trong khi công ty vẫn còn ${otherMembers} thành viên HR khác đang hoạt động. Hãy chuyển quyền Owner trước khi xóa.`,
        });
      }
    }
  }

  if (target.vaiTro === 'UNGVIEN' && target.ungVien) {
    const { maUngVien } = target.ungVien;
    const [apps, interviews] = await Promise.all([
      db.donXinViec.findMany({
        where: { maUngVien, deletedAt: null },
        select: { trangThai: true },
      }),
      db.lichPhongVan.findMany({
        where: {
          donXinViec: { maUngVien, deletedAt: null },
          thoiGian: { gt: now },
        },
        select: { trangThaiLich: true },
      }),
    ]);

    const employedCount = apps.filter((app) =>
      isEmploymentLockedStatus(app.trangThai),
    ).length;
    if (employedCount > 0) {
      blockers.push({
        code: 'CANDIDATE_EMPLOYED_OR_PENDING_RESIGN',
        label: 'Đang trúng tuyển / chờ xác nhận nghỉ việc',
        count: employedCount,
        detail: `Ứng viên đang có ${employedCount} đơn ở trạng thái Trúng tuyển hoặc đang chờ xác nhận nghỉ việc 2 chiều.`,
      });
    }

    const activeAppsCount = apps.filter(
      (app) =>
        !isFinishedApplicationStatus(app.trangThai) &&
        !isEmploymentLockedStatus(app.trangThai),
    ).length;
    if (activeAppsCount > 0) {
      blockers.push({
        code: 'CANDIDATE_ACTIVE_APPLICATIONS',
        label: 'Đơn ứng tuyển đang xử lý',
        count: activeAppsCount,
        detail: `Ứng viên đang có ${activeAppsCount} hồ sơ đang chờ duyệt hoặc trong quy trình phỏng vấn tại doanh nghiệp.`,
      });
    }

    const upcomingInterviewsCount = interviews.filter(
      (iv) => !CLOSED_INTERVIEW_STATUS_KEYS.has(normalizeKey(iv.trangThaiLich)),
    ).length;
    if (upcomingInterviewsCount > 0) {
      blockers.push({
        code: 'CANDIDATE_UPCOMING_INTERVIEWS',
        label: 'Lịch phỏng vấn sắp diễn ra',
        count: upcomingInterviewsCount,
        detail: `Ứng viên đang có ${upcomingInterviewsCount} lịch phỏng vấn sắp diễn ra với Nhà tuyển dụng.`,
      });
    }
  }

  return {
    canDelete: blockers.length === 0,
    userId: target.maTaiKhoan,
    role: target.vaiTro as AdminUserRole,
    blockers,
    suggestLock: blockers.length > 0 && target.trangThai !== 'KHOA',
  };
}
