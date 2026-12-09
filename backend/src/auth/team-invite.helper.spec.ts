import { BadRequestException } from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import type { PrismaService } from '../prisma/prisma.service';
import { acceptTeamInviteHelper } from './team-invite.helper';

jest.mock('../recruiter/recruiter-seat-limit.helper', () => ({
  computeCompanySeatQuota: jest.fn(),
}));

import { computeCompanySeatQuota } from '../recruiter/recruiter-seat-limit.helper';

describe('acceptTeamInviteHelper', () => {
  const baseDto = {
    token: 'raw-invite-token',
    fullName: 'HR Mới',
    password: 'Password123!',
  };

  const createTxMocks = () => {
    const tx = {
      teamInvite: {
        findUnique: jest.fn(),
        updateMany: jest.fn(),
      },
      taiKhoan: {
        findFirst: jest.fn(),
        create: jest.fn(),
      },
      nhaTuyenDung: {
        create: jest.fn(),
      },
    };
    const prisma = {
      $transaction: jest.fn(
        async (cb: (client: typeof tx) => Promise<unknown>) => cb(tx),
      ),
    } as unknown as PrismaService;
    const jwtService = {
      signAsync: jest.fn().mockResolvedValue('invite-jwt'),
    } as unknown as JwtService;
    return { tx, prisma, jwtService };
  };

  it('từ chối lời mời hết hạn hoặc vượt hạn mức ghế của doanh nghiệp', async () => {
    const { tx, prisma, jwtService } = createTxMocks();

    tx.teamInvite.findUnique.mockResolvedValueOnce({
      maLoiMoi: 'inv-1',
      maCongTy: 'ct-1',
      email: 'hr.new@gmail.com',
      trangThai: 'PENDING',
      expiresAt: new Date(Date.now() - 60_000),
      congTy: {
        maCongTy: 'ct-1',
        tenCongTy: 'ACME',
        slug: 'acme',
        deletedAt: null,
      },
    });
    await expect(
      acceptTeamInviteHelper(prisma, jwtService, undefined, baseDto),
    ).rejects.toThrow(BadRequestException);

    tx.teamInvite.findUnique.mockResolvedValueOnce({
      maLoiMoi: 'inv-2',
      maCongTy: 'ct-1',
      email: 'hr.new@gmail.com',
      trangThai: 'PENDING',
      expiresAt: new Date(Date.now() + 60_000),
      congTy: {
        maCongTy: 'ct-1',
        tenCongTy: 'ACME',
        slug: 'acme',
        deletedAt: null,
      },
    });
    tx.taiKhoan.findFirst.mockResolvedValueOnce(null);
    (computeCompanySeatQuota as jest.Mock).mockResolvedValueOnce({
      canInviteMore: false,
      maxSeats: 2,
      tierName: 'Tiêu Chuẩn',
    });

    await expect(
      acceptTeamInviteHelper(prisma, jwtService, undefined, baseDto),
    ).rejects.toThrow(BadRequestException);
  });

  it('kiểm tra trùng canonicalEmail và lưu canonicalEmail khi chấp nhận lời mời', async () => {
    const { tx, prisma, jwtService } = createTxMocks();

    tx.teamInvite.findUnique.mockResolvedValue({
      maLoiMoi: 'inv-3',
      maCongTy: 'ct-1',
      email: 'hr.new+1@gmail.com',
      trangThai: 'PENDING',
      expiresAt: new Date(Date.now() + 60_000),
      congTy: {
        maCongTy: 'ct-1',
        tenCongTy: 'ACME',
        slug: 'acme',
        deletedAt: null,
      },
    });
    tx.taiKhoan.findFirst.mockResolvedValue(null);
    (computeCompanySeatQuota as jest.Mock).mockResolvedValue({
      canInviteMore: true,
      maxSeats: 5,
      tierName: 'VIP',
    });
    tx.teamInvite.updateMany.mockResolvedValue({ count: 1 });
    tx.taiKhoan.create.mockResolvedValue({
      maTaiKhoan: 'tk-hr-1',
      email: 'hr.new+1@gmail.com',
      tenNguoiDung: 'HR Mới',
      vaiTro: 'NHATUYENDUNG',
    });
    tx.nhaTuyenDung.create.mockResolvedValue({ maNTD: 'ntd-1' });

    const res = await acceptTeamInviteHelper(
      prisma,
      jwtService,
      undefined,
      baseDto,
    );

    expect(res.access_token).toBe('invite-jwt');
    expect(tx.taiKhoan.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: 'hr.new+1@gmail.com',
          canonicalEmail: 'hrnew@gmail.com',
        }),
      }),
    );
  });
});
