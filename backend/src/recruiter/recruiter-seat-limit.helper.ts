import type { Prisma } from '@prisma/client';
import type { TeamSeatQuota } from '@viecngon/types';
import type { PrismaService } from '../prisma/prisma.service';

type PrismaClientLike = PrismaService | Prisma.TransactionClient;

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

export function isPrismaErrorCode(error: unknown, code: string): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === code
  );
}

export function getVnStartOfToday(now = new Date()): Date {
  const vn = new Date(now.getTime() + VN_OFFSET_MS);
  return new Date(
    Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate()) -
      VN_OFFSET_MS,
  );
}

/**
 * Giới hạn tài khoản HR theo cấp độ gói dịch vụ cao nhất đang hoạt động:
 * - Free / Cơ bản (0–1): tối đa 1 HR
 * - Tiêu chuẩn (2): tối đa 2 HR
 * - VIP (3): tối đa 3 HR
 * - Kim Cương (4+): tối đa 5 HR
 */
export function resolveSeatLimitForTier(tierLevel: number): {
  tierLevel: number;
  tierName: string;
  maxSeats: number;
} {
  if (tierLevel >= 4) {
    return { tierLevel: 4, tierName: 'Kim Cương', maxSeats: 5 };
  }
  if (tierLevel === 3) {
    return { tierLevel: 3, tierName: 'VIP', maxSeats: 3 };
  }
  if (tierLevel === 2) {
    return { tierLevel: 2, tierName: 'Tiêu Chuẩn', maxSeats: 2 };
  }
  if (tierLevel === 1) {
    return { tierLevel: 1, tierName: 'Cơ Bản', maxSeats: 1 };
  }
  return { tierLevel: 0, tierName: 'Miễn phí', maxSeats: 1 };
}

export async function computeCompanySeatQuota(
  prisma: PrismaClientLike,
  maCongTy: string,
  excludeInviteId?: string,
): Promise<TeamSeatQuota> {
  const now = new Date();
  const startOfTodayVN = getVnStartOfToday(now);

  const [activeCampaigns, activeMembers, pendingInvites] = await Promise.all([
    prisma.muaQuangCao.findMany({
      where: {
        OR: [{ maCongTy }, { nhaTuyenDung: { maCongTy } }],
        trangThai: { in: ['Đang chạy', 'DANG_CHAY'] },
        ngayKetThuc: { gte: startOfTodayVN },
      },
      select: {
        goiQuangCao: { select: { capDoUuTien: true } },
      },
    }),
    prisma.nhaTuyenDung.count({
      where: {
        maCongTy,
        taiKhoan: { deletedAt: null, trangThai: 'HOATDONG' },
      },
    }),
    prisma.teamInvite.count({
      where: {
        maCongTy,
        trangThai: 'PENDING',
        expiresAt: { gt: now },
        ...(excludeInviteId ? { maLoiMoi: { not: excludeInviteId } } : {}),
      },
    }),
  ]);

  const highestTier = activeCampaigns.reduce((max, item) => {
    const level = item.goiQuangCao?.capDoUuTien ?? 0;
    return level > max ? level : max;
  }, 0);

  const resolved = resolveSeatLimitForTier(highestTier);
  const usedSeats = activeMembers + pendingInvites;

  return {
    tierLevel: resolved.tierLevel,
    tierName: resolved.tierName,
    maxSeats: resolved.maxSeats,
    activeMembers,
    pendingInvites,
    usedSeats,
    canInviteMore: usedSeats < resolved.maxSeats,
  };
}
