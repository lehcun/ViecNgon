import { ForbiddenException, NotFoundException } from '@nestjs/common';
import type { EmployerCompanyRole, EmployerScope } from '@viecngon/types';
import type { PrismaService } from 'src/prisma/prisma.service';

export interface EmployerContext {
  maNTD: string;
  maTaiKhoan: string;
  maCongTy: string;
  hoTen: string;
  vaiTroTrongCongTy: EmployerCompanyRole;
  isOwner: boolean;
}

export async function getEmployerContext(
  prisma: PrismaService,
  userId: string,
): Promise<EmployerContext> {
  const hr = await prisma.nhaTuyenDung.findUnique({
    where: { maTaiKhoan: userId },
    select: {
      maNTD: true,
      maTaiKhoan: true,
      maCongTy: true,
      hoTen: true,
      vaiTroTrongCongTy: true,
    },
  });

  if (!hr) {
    throw new NotFoundException('Không tìm thấy thông tin nhà tuyển dụng.');
  }

  const normalizedRole = (hr.vaiTroTrongCongTy ?? '').trim().toUpperCase();
  const isOwner = normalizedRole === 'OWNER';

  return {
    maNTD: hr.maNTD,
    maTaiKhoan: hr.maTaiKhoan,
    maCongTy: hr.maCongTy,
    hoTen: hr.hoTen?.trim() || 'Nhà tuyển dụng',
    vaiTroTrongCongTy: isOwner ? 'OWNER' : 'RECRUITER',
    isOwner,
  };
}

export function assertEmployerOwner(
  ctx: EmployerContext,
  actionLabel: string,
): void {
  if (!ctx.isOwner) {
    throw new ForbiddenException(
      `Chỉ Quản trị viên công ty (Owner) mới có quyền ${actionLabel}.`,
    );
  }
}

export function resolveEffectiveEmployerScope(
  ctx: EmployerContext,
  requestedScope?: string,
): EmployerScope {
  if (!ctx.isOwner) {
    return 'mine';
  }
  return requestedScope === 'company' ? 'company' : 'mine';
}

export function assertCanAccessEmployerJob(
  ctx: EmployerContext,
  job: {
    maNTD: string;
    maCongTy: string;
    ownerHrName?: string | null;
  },
  mode: 'READ' | 'WRITE',
  customMessage?: string,
): void {
  if (job.maCongTy !== ctx.maCongTy && job.maNTD !== ctx.maNTD) {
    throw new ForbiddenException(
      customMessage ||
        'Bạn không có quyền truy cập tài nguyên của doanh nghiệp khác.',
    );
  }

  if (mode === 'WRITE') {
    if (job.maNTD !== ctx.maNTD) {
      if (ctx.isOwner) {
        const assignee = job.ownerHrName?.trim() || 'HR khác';
        throw new ForbiddenException(
          `Tin tuyển dụng này đang do ${assignee} phụ trách. Vui lòng chuyển người phụ trách trước khi thao tác để tránh xung đột.`,
        );
      }
      throw new ForbiddenException(
        customMessage ||
          'Bạn chỉ có quyền thao tác trên tin tuyển dụng và ứng viên do chính mình phụ trách.',
      );
    }
    return;
  }

  if (job.maNTD !== ctx.maNTD && !ctx.isOwner) {
    throw new ForbiddenException(
      customMessage ||
        'Bạn chỉ có quyền xem tin tuyển dụng và ứng viên do chính mình phụ trách.',
    );
  }
}
