import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { EmployerQuotaSummary } from '@viecngon/types';
import { normalizePromotionBadge } from 'src/common/utils/package-tiers.util';
import { PrismaService } from 'src/prisma/prisma.service';

export const FREE_MONTHLY_JOB_LIMIT = 2;

export interface ConsumedQuotaResult {
  priorityLevel: number;
  promotionBadge: string | null;
  maMua: string | null;
  defaultDurationDays: number | null;
}

export function getStartOfCurrentMonth(now: Date): Date {
  return new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
}

export async function consumeJobPostingQuota(
  tx: Prisma.TransactionClient,
  maCongTy: string,
  now: Date,
): Promise<ConsumedQuotaResult> {
  const activeCampaign = await tx.muaQuangCao.findFirst({
    where: {
      nhaTuyenDung: { maCongTy },
      trangThai: { in: ['Đang chạy', 'DANG_CHAY'] },
      ngayKetThuc: { gte: now },
      soLuotConLai: { gt: 0 },
    },
    include: { goiQuangCao: true },
    orderBy: [{ goiQuangCao: { capDoUuTien: 'desc' } }, { ngayMua: 'asc' }],
  });

  if (activeCampaign) {
    const priorityLevel = activeCampaign.goiQuangCao.capDoUuTien ?? 1;
    const rawBadge =
      activeCampaign.goiQuangCao.loaiHuyHieu ||
      normalizePromotionBadge(
        activeCampaign.goiQuangCao.loaiQuangCao,
        priorityLevel,
      );

    await tx.muaQuangCao.update({
      where: { maMua: activeCampaign.maMua },
      data: { soLuotConLai: { decrement: 1 } },
    });

    return {
      priorityLevel,
      promotionBadge: rawBadge ? rawBadge.slice(0, 30) : null,
      maMua: activeCampaign.maMua,
      defaultDurationDays: activeCampaign.goiQuangCao.thoiGianHieuLuc ?? null,
    };
  }

  const startOfMonth = getStartOfCurrentMonth(now);
  const freeUsedThisMonth = await tx.congViec.count({
    where: {
      nhaTuyenDung: { maCongTy },
      maMua: null,
      doUuTien: 0,
      deletedAt: null,
      trangThai: {
        notIn: ['NHAP', 'Nháp', 'TU_CHOI', 'TU_CHUOI', 'Từ chối'],
      },
      ngayDang: { gte: startOfMonth },
    },
  });

  if (freeUsedThisMonth >= FREE_MONTHLY_JOB_LIMIT) {
    throw new BadRequestException({
      statusCode: 400,
      code: 'QUOTA_EXCEEDED',
      message: `Doanh nghiệp đã sử dụng hết ${FREE_MONTHLY_JOB_LIMIT} lượt đăng tin cơ bản miễn phí trong tháng này. Vui lòng mua gói dịch vụ để tiếp tục đăng tin.`,
    });
  }

  return {
    priorityLevel: 0,
    promotionBadge: null,
    maMua: null,
    defaultDurationDays: 30,
  };
}

export async function computeEmployerQuotaSummary(
  prisma: PrismaService | Prisma.TransactionClient,
  maCongTy: string,
  now = new Date(),
): Promise<EmployerQuotaSummary> {
  const startOfMonth = getStartOfCurrentMonth(now);
  const [paidAggregate, freeMonthlyUsed] = await Promise.all([
    prisma.muaQuangCao.aggregate({
      where: {
        nhaTuyenDung: { maCongTy },
        trangThai: { in: ['Đang chạy', 'DANG_CHAY'] },
        ngayKetThuc: { gte: now },
        soLuotConLai: { gt: 0 },
      },
      _sum: { soLuotConLai: true },
    }),
    prisma.congViec.count({
      where: {
        nhaTuyenDung: { maCongTy },
        maMua: null,
        doUuTien: 0,
        deletedAt: null,
        trangThai: {
          notIn: ['NHAP', 'Nháp', 'TU_CHOI', 'TU_CHUOI', 'Từ chối'],
        },
        ngayDang: { gte: startOfMonth },
      },
    }),
  ]);

  const paidCreditsRemaining = paidAggregate._sum.soLuotConLai ?? 0;
  const freeMonthlyRemaining = Math.max(
    0,
    FREE_MONTHLY_JOB_LIMIT - freeMonthlyUsed,
  );

  return {
    paidCreditsRemaining,
    freeMonthlyLimit: FREE_MONTHLY_JOB_LIMIT,
    freeMonthlyUsed,
    freeMonthlyRemaining,
    totalAvailableCredits: paidCreditsRemaining + freeMonthlyRemaining,
  };
}
