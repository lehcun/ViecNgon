import { Logger } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { Prisma } from '@prisma/client';
import type {
  AdminUserListItem,
  AdminUserProvider,
  AdminUserRole,
  AdminUserStatus,
} from '@viecngon/types';

export const USER_LIST_SELECT = {
  maTaiKhoan: true,
  email: true,
  tenNguoiDung: true,
  sdt: true,
  provider: true,
  vaiTro: true,
  trangThai: true,
  ngayTao: true,
  ngayCapNhat: true,
  ungVien: { select: { avatarUrl: true } },
  nhaTuyenDung: {
    select: {
      vaiTroTrongCongTy: true,
      congTy: { select: { tenCongTy: true, slug: true, logoUrl: true } },
    },
  },
} satisfies Prisma.TaiKhoanSelect;

export interface UserListRow {
  maTaiKhoan: string;
  email: string;
  tenNguoiDung: string;
  sdt: string | null;
  provider: string;
  vaiTro: string;
  trangThai: string;
  ngayTao: Date;
  ngayCapNhat: Date;
  ungVien: { avatarUrl: string | null } | null;
  nhaTuyenDung: {
    vaiTroTrongCongTy: string;
    congTy: { tenCongTy: string; slug: string; logoUrl: string | null };
  } | null;
}

export const COMPANY_ROLE_LABELS: Record<'OWNER' | 'RECRUITER', string> = {
  OWNER: 'Quản trị viên công ty (Owner)',
  RECRUITER: 'Chuyên viên tuyển dụng (HR)',
};

export function truncateAdminUserText(
  value: string,
  maxLength: number,
): string {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, Math.max(0, maxLength - 1))}…`;
}

function normalizeRole(role: string): AdminUserRole {
  if (role === 'ADMIN' || role === 'NHATUYENDUNG' || role === 'UNGVIEN') {
    return role;
  }
  return 'UNGVIEN';
}

function normalizeStatus(status: string): AdminUserStatus {
  if (status === 'HOATDONG' || status === 'KHOA' || status === 'CHUAKICHHOAT') {
    return status;
  }
  return 'CHUAKICHHOAT';
}

function normalizeProvider(provider: string): AdminUserProvider {
  return provider === 'GOOGLE' ? 'GOOGLE' : 'LOCAL';
}

export function mapAdminUserListItem(row: UserListRow): AdminUserListItem {
  return {
    maTaiKhoan: row.maTaiKhoan,
    email: row.email,
    tenNguoiDung: row.tenNguoiDung,
    sdt: row.sdt,
    provider: normalizeProvider(row.provider),
    vaiTro: normalizeRole(row.vaiTro),
    trangThai: normalizeStatus(row.trangThai),
    ngayTao: row.ngayTao.toISOString(),
    ngayCapNhat: row.ngayCapNhat.toISOString(),
    avatarUrl:
      row.ungVien?.avatarUrl ?? row.nhaTuyenDung?.congTy?.logoUrl ?? null,
    companyName: row.nhaTuyenDung?.congTy?.tenCongTy ?? null,
    companySlug: row.nhaTuyenDung?.congTy?.slug ?? null,
    companyRole:
      row.nhaTuyenDung?.vaiTroTrongCongTy === 'OWNER'
        ? 'OWNER'
        : row.nhaTuyenDung
          ? 'RECRUITER'
          : null,
  };
}

export async function sendAdminUserStatusEmail(
  mailerService: MailerService,
  logger: Logger,
  email: string,
  displayName: string,
  status: 'HOATDONG' | 'KHOA',
  reason?: string,
): Promise<void> {
  if (!process.env.MAIL_HOST || !process.env.MAIL_USER) {
    return;
  }

  const safeName = displayName || email;
  const isLocked = status === 'KHOA';
  const subject = isLocked
    ? '[ViecNgon] Thông báo tạm khóa tài khoản'
    : '[ViecNgon] Tài khoản của bạn đã được kích hoạt';

  const reasonHtml =
    isLocked && reason?.trim()
      ? `<p style="margin:12px 0;padding:12px 16px;background:#fef2f2;border-left:4px solid #dc2626;color:#991b1b;border-radius:6px;"><strong>Lý do:</strong> ${reason.trim()}</p>`
      : '';

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#111827;line-height:1.6;">
      <h2 style="color:${isLocked ? '#dc2626' : '#059669'};margin-bottom:12px;">
        ${isLocked ? 'Tài khoản của bạn đã bị tạm khóa' : 'Tài khoản của bạn đã sẵn sàng hoạt động'}
      </h2>
      <p>Xin chào <strong>${safeName}</strong>,</p>
      <p>
        ${
          isLocked
            ? 'Quản trị viên ViecNgon vừa tạm khóa tài khoản của bạn do vi phạm chính sách sử dụng hệ thống.'
            : 'Quản trị viên ViecNgon đã kích hoạt tài khoản của bạn. Bạn có thể đăng nhập và sử dụng đầy đủ các tính năng trên hệ thống.'
        }
      </p>
      ${reasonHtml}
      <p style="font-size:13px;color:#6b7280;margin-top:20px;">
        Nếu bạn có thắc mắc, vui lòng liên hệ đội ngũ hỗ trợ ViecNgon.
      </p>
    </div>
  `;

  try {
    await mailerService.sendMail({ to: email, subject, html });
  } catch (error) {
    logger.warn(
      `Không thể gửi email thông báo trạng thái cho ${email}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}
