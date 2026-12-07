import type { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock } from 'src/test/prisma-mock.util';
import {
  computeCompanySeatQuota,
  resolveSeatLimitForTier,
} from './recruiter-seat-limit.helper';

describe('recruiter-seat-limit.helper', () => {
  it('ánh xạ đúng giới hạn HR theo cấp độ gói dịch vụ', () => {
    expect(resolveSeatLimitForTier(0)).toMatchObject({
      tierName: 'Miễn phí',
      maxSeats: 1,
    });
    expect(resolveSeatLimitForTier(1)).toMatchObject({
      tierName: 'Cơ Bản',
      maxSeats: 1,
    });
    expect(resolveSeatLimitForTier(2)).toMatchObject({
      tierName: 'Tiêu Chuẩn',
      maxSeats: 2,
    });
    expect(resolveSeatLimitForTier(3)).toMatchObject({
      tierName: 'VIP',
      maxSeats: 3,
    });
    expect(resolveSeatLimitForTier(4)).toMatchObject({
      tierName: 'Kim Cương',
      maxSeats: 5,
    });
  });

  it('tính usedSeats = activeMembers + pendingInvites theo gói cao nhất đang chạy', async () => {
    const prisma = createPrismaMock();
    prisma.muaQuangCao.findMany.mockResolvedValue([
      { goiQuangCao: { capDoUuTien: 1 } },
      { goiQuangCao: { capDoUuTien: 3 } },
    ]);
    prisma.nhaTuyenDung.count.mockResolvedValue(2);
    prisma.teamInvite.count.mockResolvedValue(1);

    const quota = await computeCompanySeatQuota(
      prisma as unknown as PrismaService,
      'ct-1',
    );

    expect(quota).toEqual({
      tierLevel: 3,
      tierName: 'VIP',
      maxSeats: 3,
      activeMembers: 2,
      pendingInvites: 1,
      usedSeats: 3,
      canInviteMore: false,
    });
  });
});
