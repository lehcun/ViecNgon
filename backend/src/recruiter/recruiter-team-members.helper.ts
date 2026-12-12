import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuditLogService } from '../audit/audit-log.service';
import {
  assertEmployerOwner,
  getEmployerContext,
} from '../common/utils/employer-scope.helper';
import { PrismaService } from '../prisma/prisma.service';
import type {
  DeactivateTeamMemberDto,
  UpdateTeamMemberRoleDto,
} from './dto/team-management.dto';
import {
  computeCompanySeatQuota,
  isPrismaErrorCode,
} from './recruiter-seat-limit.helper';

export async function deactivateTeamMemberHelper(
  prisma: PrismaService,
  auditLog: AuditLogService | undefined,
  userId: string,
  memberNtdId: string,
  dto: DeactivateTeamMemberDto,
): Promise<{ message: string; transferredJobsCount: number }> {
  const ctx = await getEmployerContext(prisma, userId);
  assertEmployerOwner(ctx, 'vô hiệu hóa nhân sự HR');

  if (memberNtdId === ctx.maNTD) {
    throw new BadRequestException(
      'Không thể tự vô hiệu hóa tài khoản đang đăng nhập.',
    );
  }

  const transferredJobsCount = await prisma.$transaction(async (tx) => {
    const target = await tx.nhaTuyenDung.findFirst({
      where: {
        maNTD: memberNtdId,
        maCongTy: ctx.maCongTy,
        taiKhoan: { deletedAt: null },
      },
      select: {
        maNTD: true,
        maTaiKhoan: true,
        hoTen: true,
        vaiTroTrongCongTy: true,
        taiKhoan: { select: { email: true, trangThai: true } },
      },
    });
    if (!target) {
      throw new NotFoundException(
        'Không tìm thấy thành viên HR thuộc doanh nghiệp của bạn.',
      );
    }
    if (target.taiKhoan.trangThai === 'KHOA') {
      throw new BadRequestException('Tài khoản HR này đã bị vô hiệu hóa.');
    }

    if ((target.vaiTroTrongCongTy ?? '').trim().toUpperCase() === 'OWNER') {
      const otherOwners = await tx.nhaTuyenDung.count({
        where: {
          maCongTy: ctx.maCongTy,
          maNTD: { not: target.maNTD },
          vaiTroTrongCongTy: 'OWNER',
          taiKhoan: { deletedAt: null, trangThai: 'HOATDONG' },
        },
      });
      if (otherOwners === 0) {
        throw new BadRequestException(
          'Không thể vô hiệu hóa Owner duy nhất đang hoạt động. Vui lòng thăng cấp một HR khác lên Owner trước.',
        );
      }
    }

    const activeJobsOwned = await tx.congViec.count({
      where: { maNTD: target.maNTD, deletedAt: null },
    });

    let moved = 0;
    if (activeJobsOwned > 0) {
      const handoverId = dto.handoverToNtdId?.trim();
      if (!handoverId || handoverId === target.maNTD) {
        throw new BadRequestException(
          `Nhân sự này đang phụ trách ${activeJobsOwned} tin tuyển dụng. Vui lòng chọn thành viên nhận chuyển giao trước khi vô hiệu hóa.`,
        );
      }

      const recipient = await tx.nhaTuyenDung.findFirst({
        where: {
          maNTD: handoverId,
          maCongTy: ctx.maCongTy,
          taiKhoan: { deletedAt: null, trangThai: 'HOATDONG' },
        },
        select: { maNTD: true, maTaiKhoan: true, hoTen: true },
      });
      if (!recipient) {
        throw new BadRequestException(
          'Người nhận chuyển giao không hợp lệ hoặc không còn hoạt động trong công ty.',
        );
      }

      const transferResult = await tx.congViec.updateMany({
        where: { maNTD: target.maNTD, deletedAt: null },
        data: { maNTD: recipient.maNTD },
      });
      moved = transferResult.count;

      await tx.thongBao.create({
        data: {
          maTaiKhoan: recipient.maTaiKhoan,
          tieuDe: 'Nhận chuyển giao tin tuyển dụng từ đồng nghiệp',
          noiDung:
            `Bạn vừa được chuyển giao ${moved} tin tuyển dụng (kèm toàn bộ hồ sơ ứng tuyển & lịch phỏng vấn) từ ${target.hoTen || target.taiKhoan.email}.`.slice(
              0,
              500,
            ),
          trangThai: 'CHUA_DOC',
        },
      });
    }

    await tx.taiKhoan.update({
      where: { maTaiKhoan: target.maTaiKhoan },
      data: { trangThai: 'KHOA' },
    });

    await tx.thongBao.create({
      data: {
        maTaiKhoan: target.maTaiKhoan,
        tieuDe: 'Tài khoản HR doanh nghiệp đã bị vô hiệu hóa',
        noiDung: dto.reason?.trim()
          ? `Tài khoản của bạn đã được Owner công ty vô hiệu hóa. Lý do: ${dto.reason.trim()}`.slice(
              0,
              500,
            )
          : 'Tài khoản nhân sự HR của bạn tại doanh nghiệp đã được Owner tạm khóa.',
        trangThai: 'CHUA_DOC',
      },
    });

    return moved;
  });

  void auditLog?.record({
    action: 'DEACTIVATE_TEAM_MEMBER',
    module: 'USER',
    entityType: 'RECRUITER',
    entityId: memberNtdId,
    actorId: userId,
    summary: `Owner vô hiệu hóa HR ${memberNtdId} và chuyển giao ${transferredJobsCount} tin tuyển dụng.`,
  });

  return {
    message:
      transferredJobsCount > 0
        ? `Đã chuyển giao ${transferredJobsCount} tin tuyển dụng và vô hiệu hóa nhân sự.`
        : 'Đã vô hiệu hóa tài khoản nhân sự thành công.',
    transferredJobsCount,
  };
}

export async function reactivateTeamMemberHelper(
  prisma: PrismaService,
  auditLog: AuditLogService | undefined,
  userId: string,
  memberNtdId: string,
): Promise<{ message: string }> {
  const ctx = await getEmployerContext(prisma, userId);
  assertEmployerOwner(ctx, 'kích hoạt lại nhân sự HR');

  try {
    await prisma.$transaction(
      async (tx) => {
        const target = await tx.nhaTuyenDung.findFirst({
          where: {
            maNTD: memberNtdId,
            maCongTy: ctx.maCongTy,
            taiKhoan: { deletedAt: null },
          },
          select: {
            maTaiKhoan: true,
            taiKhoan: { select: { trangThai: true } },
          },
        });
        if (!target) {
          throw new NotFoundException('Không tìm thấy nhân sự thuộc công ty.');
        }
        if (target.taiKhoan.trangThai === 'HOATDONG') {
          throw new BadRequestException('Nhân sự này đang hoạt động.');
        }

        const quota = await computeCompanySeatQuota(tx, ctx.maCongTy);
        if (!quota.canInviteMore) {
          throw new BadRequestException(
            `Đã đạt giới hạn ${quota.usedSeats}/${quota.maxSeats} tài khoản HR của gói ${quota.tierName}. Vui lòng nâng cấp gói hoặc thu hồi lời mời đang chờ trước.`,
          );
        }

        await tx.taiKhoan.update({
          where: { maTaiKhoan: target.maTaiKhoan },
          data: { trangThai: 'HOATDONG' },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  } catch (error) {
    if (isPrismaErrorCode(error, 'P2034')) {
      throw new ConflictException(
        'Hệ thống đang xử lý cập nhật nhân sự khác, vui lòng thử lại.',
      );
    }
    throw error;
  }

  void auditLog?.record({
    action: 'REACTIVATE_TEAM_MEMBER',
    module: 'USER',
    entityType: 'RECRUITER',
    entityId: memberNtdId,
    actorId: userId,
    summary: `Owner kích hoạt lại nhân sự HR ${memberNtdId}.`,
  });

  return { message: 'Đã kích hoạt lại tài khoản nhân sự thành công.' };
}

export async function updateTeamMemberRoleHelper(
  prisma: PrismaService,
  auditLog: AuditLogService | undefined,
  userId: string,
  memberNtdId: string,
  dto: UpdateTeamMemberRoleDto,
): Promise<{ message: string }> {
  const ctx = await getEmployerContext(prisma, userId);
  assertEmployerOwner(ctx, 'thay đổi vai trò nhân sự HR');

  const targetName = await prisma.$transaction(async (tx) => {
    const target = await tx.nhaTuyenDung.findFirst({
      where: {
        maNTD: memberNtdId,
        maCongTy: ctx.maCongTy,
        taiKhoan: { deletedAt: null },
      },
      select: {
        maNTD: true,
        maTaiKhoan: true,
        vaiTroTrongCongTy: true,
        hoTen: true,
        taiKhoan: { select: { email: true, trangThai: true } },
      },
    });
    if (!target) {
      throw new NotFoundException('Không tìm thấy nhân sự thuộc công ty.');
    }

    if (dto.vaiTroTrongCongTy === 'OWNER') {
      if (target.taiKhoan.trangThai !== 'HOATDONG') {
        throw new BadRequestException(
          'Chỉ có thể chuyển quyền Owner cho nhân sự HR đang hoạt động.',
        );
      }

      // Mỗi doanh nghiệp chỉ có duy nhất 1 Owner -> hạ các Owner cũ thành RECRUITER
      await tx.nhaTuyenDung.updateMany({
        where: {
          maCongTy: ctx.maCongTy,
          vaiTroTrongCongTy: 'OWNER',
          maNTD: { not: target.maNTD },
        },
        data: { vaiTroTrongCongTy: 'RECRUITER' },
      });

      await tx.thongBao.create({
        data: {
          maTaiKhoan: target.maTaiKhoan,
          tieuDe:
            'Bạn vừa được chuyển giao quyền Quản trị viên công ty (Owner)',
          noiDung: `${ctx.hoTen} đã chuyển quyền Owner doanh nghiệp cho bạn. Bạn hiện có toàn quyền quản trị đội ngũ HR và hồ sơ công ty.`,
          trangThai: 'CHUA_DOC',
        },
      });
    } else if (target.vaiTroTrongCongTy === 'OWNER') {
      const otherOwners = await tx.nhaTuyenDung.count({
        where: {
          maCongTy: ctx.maCongTy,
          maNTD: { not: target.maNTD },
          vaiTroTrongCongTy: 'OWNER',
          taiKhoan: { deletedAt: null, trangThai: 'HOATDONG' },
        },
      });
      if (otherOwners === 0) {
        throw new BadRequestException(
          'Doanh nghiệp phải có ít nhất 1 Owner đang hoạt động.',
        );
      }
    }

    await tx.nhaTuyenDung.update({
      where: { maNTD: target.maNTD },
      data: { vaiTroTrongCongTy: dto.vaiTroTrongCongTy },
    });

    return target.hoTen?.trim() || target.taiKhoan.email;
  });

  void auditLog?.record({
    action: 'UPDATE_TEAM_MEMBER_ROLE',
    module: 'USER',
    entityType: 'RECRUITER',
    entityId: memberNtdId,
    actorId: userId,
    summary: `Cập nhật vai trò nhân sự ${memberNtdId} thành ${dto.vaiTroTrongCongTy}.`,
  });

  return {
    message:
      dto.vaiTroTrongCongTy === 'OWNER'
        ? `Đã chuyển quyền Owner cho ${targetName}. Tài khoản của bạn hiện chuyển sang Recruiter.`
        : `Đã chuyển vai trò của ${targetName} thành Recruiter.`,
  };
}
