import { BadRequestException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  consumeJobPostingQuota,
  FREE_MONTHLY_JOB_LIMIT,
  getStartOfCurrentMonth,
} from './job-quota.helper';

describe('job-quota.helper', () => {
  it('getStartOfCurrentMonth tính mốc đầu tháng theo múi giờ Việt Nam (UTC+7)', () => {
    // 2026-05-01 00:30 giờ VN = 2026-04-30 17:30 UTC
    const earlyMorningVn = new Date('2026-04-30T17:30:00.000Z');
    const start = getStartOfCurrentMonth(earlyMorningVn);
    expect(start.toISOString()).toBe('2026-04-30T17:00:00.000Z');
  });

  it('consumeJobPostingQuota trừ lượt gói trả phí atomically và báo lỗi nếu tranh chấp hết lượt', async () => {
    const now = new Date('2026-05-10T05:00:00.000Z');
    const tx = {
      muaQuangCao: {
        findFirst: jest.fn().mockResolvedValue({
          maMua: 'mua-1',
          goiQuangCao: {
            capDoUuTien: 3,
            loaiHuyHieu: 'SUPER_HOT',
            loaiQuangCao: 'SUPER_HOT',
            thoiGianHieuLuc: 45,
          },
        }),
        updateMany: jest.fn().mockResolvedValueOnce({ count: 1 }),
      },
      congViec: { count: jest.fn() },
    };

    const ok = await consumeJobPostingQuota(
      tx as unknown as Prisma.TransactionClient,
      'ct-1',
      now,
    );
    expect(ok).toEqual({
      priorityLevel: 3,
      promotionBadge: 'SUPER_HOT',
      maMua: 'mua-1',
      defaultDurationDays: 45,
    });
    expect(tx.muaQuangCao.updateMany).toHaveBeenCalledWith({
      where: { maMua: 'mua-1', soLuotConLai: { gt: 0 } },
      data: { soLuotConLai: { decrement: 1 } },
    });

    tx.muaQuangCao.updateMany.mockResolvedValueOnce({ count: 0 });
    await expect(
      consumeJobPostingQuota(
        tx as unknown as Prisma.TransactionClient,
        'ct-1',
        now,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('consumeJobPostingQuota cho phép dùng lượt miễn phí trong hạn mức và chặn khi đủ 2 tin/tháng', async () => {
    const now = new Date('2026-05-10T05:00:00.000Z');
    const tx = {
      muaQuangCao: { findFirst: jest.fn().mockResolvedValue(null) },
      congViec: {
        count: jest
          .fn()
          .mockResolvedValueOnce(1)
          .mockResolvedValueOnce(FREE_MONTHLY_JOB_LIMIT),
      },
    };

    const freeQuota = await consumeJobPostingQuota(
      tx as unknown as Prisma.TransactionClient,
      'ct-1',
      now,
    );
    expect(freeQuota.priorityLevel).toBe(0);
    expect(freeQuota.maMua).toBeNull();

    await expect(
      consumeJobPostingQuota(
        tx as unknown as Prisma.TransactionClient,
        'ct-1',
        now,
      ),
    ).rejects.toThrow(BadRequestException);
  });
});
