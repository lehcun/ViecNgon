import { Logger } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { Prisma } from '@prisma/client';
import type { AdminJobListItem, AdminJobStatus } from '@viecngon/types';

export const PENDING_JOB_STATUSES = ['CHO_DUYET', 'Chờ duyệt'];
export const APPROVED_JOB_STATUSES = [
  'DA_DUYET',
  'Đang tuyển',
  'DANG_TUYEN',
  'ACTIVE',
];
export const REJECTED_JOB_STATUSES = ['TU_CHOI', 'TU_CHUOI', 'Từ chối'];
export const HIDDEN_JOB_STATUSES = ['DA_AN', 'Đã ẩn', 'Đã đóng'];
export const EXPIRED_JOB_STATUSES = ['HET_HAN', 'Hết hạn'];

export const ADMIN_JOB_LIST_SELECT = {
  maCongViec: true,
  tenCongViec: true,
  slug: true,
  trangThai: true,
  thanhPho: true,
  loaiHinh: true,
  hinhThucLamViec: true,
  capBac: true,
  mucLuongToiThieu: true,
  mucLuongToiDa: true,
  ngayDang: true,
  ngayHetHan: true,
  luotXem: true,
  nhanQuangCao: true,
  nhaTuyenDung: {
    select: {
      congTy: {
        select: { maCongTy: true, tenCongTy: true, slug: true, logoUrl: true },
      },
      taiKhoan: {
        select: { maTaiKhoan: true, tenNguoiDung: true, email: true },
      },
    },
  },
  congViecKyNangs: { select: { kyNang: { select: { tenKyNang: true } } } },
  _count: { select: { donXinViecs: true } },
} satisfies Prisma.CongViecSelect;

export type AdminJobListRow = Prisma.CongViecGetPayload<{
  select: typeof ADMIN_JOB_LIST_SELECT;
}>;

export function truncateAdminJobText(value: string, maxLength: number): string {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, Math.max(0, maxLength - 1))}…`;
}

function normalizeAdminJobStatus(
  rawStatus: string,
  ngayHetHan: Date | null,
): AdminJobStatus {
  const trimmed = (rawStatus || '').trim();
  if (PENDING_JOB_STATUSES.includes(trimmed)) return 'CHO_DUYET';
  if (REJECTED_JOB_STATUSES.includes(trimmed)) return 'TU_CHOI';
  if (HIDDEN_JOB_STATUSES.includes(trimmed)) return 'DA_AN';
  if (EXPIRED_JOB_STATUSES.includes(trimmed)) return 'HET_HAN';
  if (ngayHetHan && ngayHetHan < new Date()) return 'HET_HAN';
  if (APPROVED_JOB_STATUSES.includes(trimmed)) return 'DA_DUYET';
  return 'CHO_DUYET';
}

export function mapAdminJobListItem(row: AdminJobListRow): AdminJobListItem {
  return {
    maCongViec: row.maCongViec,
    tenCongViec: row.tenCongViec,
    slug: row.slug,
    trangThai: normalizeAdminJobStatus(row.trangThai, row.ngayHetHan),
    thanhPho: row.thanhPho,
    loaiHinh: row.loaiHinh,
    hinhThucLamViec: row.hinhThucLamViec,
    capBac: row.capBac,
    mucLuongToiThieu:
      row.mucLuongToiThieu !== null ? Number(row.mucLuongToiThieu) : null,
    mucLuongToiDa:
      row.mucLuongToiDa !== null ? Number(row.mucLuongToiDa) : null,
    ngayDang: row.ngayDang.toISOString(),
    ngayHetHan: row.ngayHetHan ? row.ngayHetHan.toISOString() : null,
    luotXem: row.luotXem,
    applicationsCount: row._count.donXinViecs,
    nhanQuangCao: row.nhanQuangCao,
    company: {
      maCongTy: row.nhaTuyenDung.congTy.maCongTy,
      tenCongTy: row.nhaTuyenDung.congTy.tenCongTy,
      slug: row.nhaTuyenDung.congTy.slug,
      logoUrl: row.nhaTuyenDung.congTy.logoUrl,
    },
    recruiter: {
      maTaiKhoan: row.nhaTuyenDung.taiKhoan.maTaiKhoan,
      tenNguoiDung: row.nhaTuyenDung.taiKhoan.tenNguoiDung,
      email: row.nhaTuyenDung.taiKhoan.email,
    },
    skills: row.congViecKyNangs.map((item) => item.kyNang.tenKyNang),
  };
}

export function buildAdminJobStatusFilter(
  status: AdminJobStatus,
  now: Date,
): Prisma.CongViecWhereInput {
  switch (status) {
    case 'CHO_DUYET':
      return { trangThai: { in: PENDING_JOB_STATUSES } };
    case 'DA_DUYET':
      return {
        trangThai: { in: APPROVED_JOB_STATUSES },
        OR: [{ ngayHetHan: null }, { ngayHetHan: { gte: now } }],
      };
    case 'TU_CHOI':
      return { trangThai: { in: REJECTED_JOB_STATUSES } };
    case 'DA_AN':
      return { trangThai: { in: HIDDEN_JOB_STATUSES } };
    case 'HET_HAN':
      return {
        OR: [
          { trangThai: { in: EXPIRED_JOB_STATUSES } },
          { trangThai: { in: APPROVED_JOB_STATUSES }, ngayHetHan: { lt: now } },
        ],
      };
  }
}

export async function sendAdminJobModerationEmail(
  mailerService: MailerService,
  logger: Logger,
  email: string,
  displayName: string,
  jobTitle: string,
  action: 'APPROVE' | 'REJECT' | 'HIDE',
  reason: string,
): Promise<void> {
  if (!process.env.MAIL_HOST || !process.env.MAIL_USER) {
    return;
  }

  const safeName = displayName || email;
  const isApproved = action === 'APPROVE';
  const subject = isApproved
    ? `[ViecNgon] Tin tuyển dụng đã được duyệt: ${jobTitle}`
    : action === 'REJECT'
      ? `[ViecNgon] Tin tuyển dụng cần chỉnh sửa: ${jobTitle}`
      : `[ViecNgon] Thông báo ẩn tin tuyển dụng: ${jobTitle}`;

  const reasonHtml =
    !isApproved && reason
      ? `<p style="margin:12px 0;padding:12px 16px;background:#fef2f2;border-left:4px solid #dc2626;color:#991b1b;border-radius:6px;"><strong>Lý do:</strong> ${reason}</p>`
      : '';

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#111827;line-height:1.6;">
      <h2 style="color:${isApproved ? '#059669' : '#dc2626'};margin-bottom:12px;">
        ${isApproved ? 'Tin tuyển dụng đã được phê duyệt' : action === 'REJECT' ? 'Tin tuyển dụng bị từ chối' : 'Tin tuyển dụng đã bị ẩn'}
      </h2>
      <p>Xin chào <strong>${safeName}</strong>,</p>
      <p>
        ${
          isApproved
            ? `Tin tuyển dụng <strong>${jobTitle}</strong> đã vượt qua kiểm duyệt và đang hiển thị công khai trên ViecNgon.`
            : `Tin tuyển dụng <strong>${jobTitle}</strong> đã được Quản trị viên cập nhật trạng thái kiểm duyệt.`
        }
      </p>
      ${reasonHtml}
      <p style="font-size:13px;color:#6b7280;margin-top:20px;">
        Trân trọng,<br/>Đội ngũ kiểm duyệt ViecNgon
      </p>
    </div>
  `;

  try {
    await mailerService.sendMail({ to: email, subject, html });
  } catch (error) {
    logger.warn(
      `Không thể gửi email kiểm duyệt tin cho ${email}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}
