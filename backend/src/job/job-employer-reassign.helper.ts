import { BadRequestException, NotFoundException } from '@nestjs/common';
import type {
  CompanyHrMemberItem,
  ReassignEmployerJobResponse,
} from '@viecngon/types';
import type { AuditLogService } from 'src/audit/audit-log.service';
import {
  assertEmployerOwner,
  getEmployerContext,
} from 'src/common/utils/employer-scope.helper';
import type { PrismaService } from 'src/prisma/prisma.service';

export async function listCompanyHrMembers(
  prisma: PrismaService,
  userId: string,
): Promise<CompanyHrMemberItem[]> {
  const ctx = await getEmployerContext(prisma, userId);
  assertEmployerOwner(ctx, 'xem danh sách nhân sự HR để bàn giao tin');

  const members = await prisma.nhaTuyenDung.findMany({
    where: {
      maCongTy: ctx.maCongTy,
      taiKhoan: {
        deletedAt: null,
        trangThai: 'HOATDONG',
      },
    },
    select: {
      maNTD: true,
      maTaiKhoan: true,
      hoTen: true,
      chucVu: true,
      vaiTroTrongCongTy: true,
      taiKhoan: { select: { email: true } },
    },
    orderBy: [{ vaiTroTrongCongTy: 'asc' }, { hoTen: 'asc' }],
  });

  return members.map((m) => ({
    maNTD: m.maNTD,
    maTaiKhoan: m.maTaiKhoan,
    hoTen: m.hoTen?.trim() || m.taiKhoan.email,
    email: m.taiKhoan.email,
    chucVu: m.chucVu ?? null,
    vaiTroTrongCongTy:
      (m.vaiTroTrongCongTy ?? '').trim().toUpperCase() === 'OWNER'
        ? 'OWNER'
        : 'RECRUITER',
  }));
}

export async function reassignEmployerJobRecord(
  prisma: PrismaService,
  auditLog: AuditLogService | undefined,
  userId: string,
  jobId: string,
  targetMaNTD: string,
): Promise<ReassignEmployerJobResponse> {
  const ctx = await getEmployerContext(prisma, userId);
  assertEmployerOwner(ctx, 'chuyển người phụ trách tin tuyển dụng');

  const cleanTargetId = targetMaNTD.trim();
  const result = await prisma.$transaction(async (tx) => {
    const job = await tx.congViec.findFirst({
      where: { maCongViec: jobId, deletedAt: null },
      select: {
        maCongViec: true,
        tenCongViec: true,
        maNTD: true,
        nhaTuyenDung: {
          select: {
            maCongTy: true,
            maTaiKhoan: true,
            hoTen: true,
          },
        },
      },
    });

    if (!job || job.nhaTuyenDung.maCongTy !== ctx.maCongTy) {
      throw new NotFoundException(
        'Không tìm thấy tin tuyển dụng thuộc doanh nghiệp của bạn.',
      );
    }

    const targetHr = await tx.nhaTuyenDung.findFirst({
      where: {
        maNTD: cleanTargetId,
        maCongTy: ctx.maCongTy,
        taiKhoan: {
          deletedAt: null,
          trangThai: 'HOATDONG',
        },
      },
      select: {
        maNTD: true,
        maTaiKhoan: true,
        hoTen: true,
        taiKhoan: { select: { email: true } },
      },
    });

    if (!targetHr) {
      throw new BadRequestException(
        'Nhân sự HR được chọn không thuộc công ty hoặc đang bị khóa.',
      );
    }

    if (job.maNTD === targetHr.maNTD) {
      throw new BadRequestException(
        'Tin tuyển dụng này đã thuộc quyền phụ trách của nhân sự đã chọn.',
      );
    }

    await tx.congViec.update({
      where: { maCongViec: jobId },
      data: { maNTD: targetHr.maNTD },
    });

    const newOwnerName = targetHr.hoTen?.trim() || targetHr.taiKhoan.email;
    const oldOwnerName = job.nhaTuyenDung.hoTen?.trim() || 'HR trước';

    await tx.thongBao.create({
      data: {
        maTaiKhoan: targetHr.maTaiKhoan,
        tieuDe: `Bạn được bàn giao tin tuyển dụng: ${job.tenCongViec}`.slice(
          0,
          255,
        ),
        noiDung: `${ctx.hoTen} đã chuyển quyền phụ trách tin "${job.tenCongViec}" (từ ${oldOwnerName}) sang cho bạn.`,
        trangThai: 'CHUA_DOC',
      },
    });

    if (
      job.nhaTuyenDung.maTaiKhoan !== ctx.maTaiKhoan &&
      job.nhaTuyenDung.maTaiKhoan !== targetHr.maTaiKhoan
    ) {
      await tx.thongBao.create({
        data: {
          maTaiKhoan: job.nhaTuyenDung.maTaiKhoan,
          tieuDe: `Tin tuyển dụng đã được bàn giao: ${job.tenCongViec}`.slice(
            0,
            255,
          ),
          noiDung: `Quản trị viên ${ctx.hoTen} đã chuyển quyền phụ trách tin "${job.tenCongViec}" sang cho ${newOwnerName}.`,
          trangThai: 'CHUA_DOC',
        },
      });
    }

    return {
      jobTitle: job.tenCongViec,
      oldOwnerId: job.maNTD,
      oldOwnerName,
      newOwnerId: targetHr.maNTD,
      newOwnerName,
    };
  });

  void auditLog?.record({
    action: 'EMPLOYER_REASSIGN_JOB',
    module: 'JOB',
    entityType: 'JOB',
    entityId: jobId,
    actorId: ctx.maTaiKhoan,
    actorRole: 'NHATUYENDUNG',
    summary: `Owner chuyển tin "${result.jobTitle}" từ ${result.oldOwnerName} -> ${result.newOwnerName}.`,
    metadata: {
      before: { maNTD: result.oldOwnerId, name: result.oldOwnerName },
      after: { maNTD: result.newOwnerId, name: result.newOwnerName },
    },
  });

  return {
    message: `Đã chuyển quyền phụ trách tin "${result.jobTitle}" cho ${result.newOwnerName}.`,
    jobId,
    ownerHrId: result.newOwnerId,
    ownerHrName: result.newOwnerName,
  };
}
