import {
  BadRequestException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import type { AdminUserActionResponse } from '@viecngon/types';
import type { AuditLogService } from '../../audit/audit-log.service';
import { PrismaService } from '../../prisma/prisma.service';
import {
  mapAdminUserListItem,
  sendAdminUserStatusEmail,
  truncateAdminUserText,
  USER_LIST_SELECT,
} from './admin-users.mapper';
import type { ModerateKybDto } from './dto/moderate-kyb.dto';

export async function moderateCompanyKybHelper(params: {
  prisma: PrismaService;
  mailerService: MailerService;
  auditLog?: AuditLogService;
  logger: Logger;
  targetId: string;
  dto: ModerateKybDto;
  currentAdminId: string;
}): Promise<AdminUserActionResponse> {
  const {
    prisma,
    mailerService,
    auditLog,
    logger,
    targetId,
    dto,
    currentAdminId,
  } = params;

  const isApprove = dto.action === 'APPROVE';
  const cleanReason = dto.reason?.trim().slice(0, 500) || '';
  if (!isApprove && !cleanReason) {
    throw new BadRequestException(
      'Vui lòng nhập lý do từ chối hồ sơ KYB để doanh nghiệp biết và bổ sung.',
    );
  }

  const now = new Date();
  const updatedAccount = await prisma.$transaction(async (tx) => {
    const target = await tx.taiKhoan.findFirst({
      where: { maTaiKhoan: targetId, deletedAt: null },
      select: {
        maTaiKhoan: true,
        email: true,
        tenNguoiDung: true,
        vaiTro: true,
        nhaTuyenDung: {
          select: {
            maNTD: true,
            maCongTy: true,
            congTy: { select: { maCongTy: true, tenCongTy: true } },
          },
        },
      },
    });

    if (!target || target.vaiTro !== 'NHATUYENDUNG' || !target.nhaTuyenDung) {
      throw new NotFoundException(
        'Không tìm thấy hồ sơ Nhà tuyển dụng hợp lệ để xét duyệt KYB.',
      );
    }

    await tx.congTy.update({
      where: { maCongTy: target.nhaTuyenDung.maCongTy },
      data: isApprove
        ? {
            trangThaiXacThuc: 'DA_XAC_THUC',
            ngayXacThuc: now,
            lyDoTuChoiKyb: null,
          }
        : {
            trangThaiXacThuc: 'TU_CHOI',
            lyDoTuChoiKyb: cleanReason,
          },
    });

    const refreshed = await tx.taiKhoan.update({
      where: { maTaiKhoan: targetId },
      data: {
        trangThai: isApprove ? 'HOATDONG' : 'CHUAKICHHOAT',
      },
      select: USER_LIST_SELECT,
    });

    await tx.thongBao.create({
      data: {
        maTaiKhoan: target.maTaiKhoan,
        tieuDe: truncateAdminUserText(
          isApprove
            ? `Hồ sơ KYB ${target.nhaTuyenDung.congTy.tenCongTy} đã được xác thực`
            : `Hồ sơ KYB ${target.nhaTuyenDung.congTy.tenCongTy} cần bổ sung thêm`,
          255,
        ),
        noiDung: isApprove
          ? 'Doanh nghiệp của bạn đã vượt qua bước xác thực KYB và tài khoản Nhà tuyển dụng đã được kích hoạt.'
          : `Hồ sơ KYB bị từ chối với lý do: ${cleanReason}. Vui lòng cập nhật lại Mã số thuế hoặc Giấy phép kinh doanh tại trang Chờ duyệt KYB.`,
        trangThai: 'CHUA_DOC',
      },
    });

    return refreshed;
  });

  if (isApprove) {
    await sendAdminUserStatusEmail(
      mailerService,
      logger,
      updatedAccount.email,
      updatedAccount.tenNguoiDung,
      'HOATDONG',
    );
  } else if (process.env.MAIL_HOST && process.env.MAIL_USER) {
    try {
      await mailerService.sendMail({
        to: updatedAccount.email,
        subject: '[ViecNgon] Hồ sơ xác thực doanh nghiệp (KYB) cần bổ sung',
        html: `<p>Xin chào <strong>${updatedAccount.tenNguoiDung}</strong>,</p><p>Hồ sơ KYB của doanh nghiệp chưa đạt yêu cầu với lý do: <strong>${cleanReason}</strong>.</p><p>Vui lòng đăng nhập cổng Nhà tuyển dụng để bổ sung lại MST / Giấy phép kinh doanh.</p>`,
      });
    } catch (error) {
      logger.warn(
        `Không thể gửi email từ chối KYB cho ${updatedAccount.email}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  void auditLog?.record({
    action: isApprove ? 'ADMIN_APPROVE_KYB' : 'ADMIN_REJECT_KYB',
    module: 'USER',
    entityType: 'ACCOUNT',
    entityId: updatedAccount.maTaiKhoan,
    actorId: currentAdminId,
    actorRole: 'ADMIN',
    severity: isApprove ? 'INFO' : 'WARN',
    summary: isApprove
      ? `Admin duyệt KYB và kích hoạt NTD ${updatedAccount.email}.`
      : `Admin từ chối KYB cho NTD ${updatedAccount.email}.`,
    metadata: { reason: cleanReason || null },
  });

  return {
    message: isApprove
      ? `Đã duyệt KYB và kích hoạt tài khoản ${updatedAccount.email}.`
      : `Đã từ chối hồ sơ KYB cho ${updatedAccount.email}.`,
    user: mapAdminUserListItem(updatedAccount),
  };
}
