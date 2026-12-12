import { BadRequestException, ForbiddenException } from '@nestjs/common';
import type { MailerService } from '@nestjs-modules/mailer';
import { Logger } from '@nestjs/common';
import type { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock } from 'src/test/prisma-mock.util';
import {
  createTeamInviteHelper,
  revokeTeamInviteHelper,
} from './recruiter-team-invites.helper';
import {
  deactivateTeamMemberHelper,
  updateTeamMemberRoleHelper,
} from './recruiter-team-members.helper';

describe('recruiter team management helpers', () => {
  const logger = new Logger('TestTeamManagement');

  it('chặn mời thêm HR khi đã đạt giới hạn gói hiện tại', async () => {
    const prisma = createPrismaMock();
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'hr-owner',
      maTaiKhoan: 'tk-owner',
      maCongTy: 'ct-1',
      hoTen: 'Owner',
      vaiTroTrongCongTy: 'OWNER',
    });
    prisma.taiKhoan.findUnique.mockResolvedValue(null);
    prisma.teamInvite.findFirst.mockResolvedValue(null);
    prisma.muaQuangCao.findMany.mockResolvedValue([]);
    prisma.nhaTuyenDung.count.mockResolvedValue(1);
    prisma.teamInvite.count.mockResolvedValue(0);

    await expect(
      createTeamInviteHelper(
        prisma as unknown as PrismaService,
        undefined,
        undefined,
        logger,
        'tk-owner',
        { email: 'hr2@acme.vn' },
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('tạo TeamInvite hạn ~24h và gửi email mời khi còn slot', async () => {
    const prisma = createPrismaMock();
    const sendMail = jest.fn().mockResolvedValue(undefined);
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'hr-owner',
      maTaiKhoan: 'tk-owner',
      maCongTy: 'ct-1',
      hoTen: 'Owner',
      vaiTroTrongCongTy: 'OWNER',
    });
    prisma.taiKhoan.findUnique.mockResolvedValue(null);
    prisma.teamInvite.findFirst.mockResolvedValue(null);
    prisma.muaQuangCao.findMany.mockResolvedValue([
      { goiQuangCao: { capDoUuTien: 2 } },
    ]);
    prisma.nhaTuyenDung.count.mockResolvedValue(1);
    prisma.teamInvite.count.mockResolvedValue(0);

    const now = Date.now();
    prisma.teamInvite.create.mockImplementation(async ({ data }) => ({
      maLoiMoi: 'inv-1',
      email: data.email,
      vaiTro: 'RECRUITER',
      trangThai: 'PENDING',
      expiresAt: data.expiresAt,
      createdAt: new Date(now),
      congTy: { tenCongTy: 'Acme VN' },
      nguoiMoi: { hoTen: 'Owner', taiKhoan: { email: 'owner@acme.vn' } },
    }));

    const invite = await createTeamInviteHelper(
      prisma as unknown as PrismaService,
      { sendMail } as unknown as MailerService,
      undefined,
      logger,
      'tk-owner',
      { email: 'hr2@acme.vn' },
    );

    expect(invite.email).toBe('hr2@acme.vn');
    const diffHours =
      (new Date(invite.expiresAt).getTime() -
        new Date(invite.createdAt).getTime()) /
      (60 * 60 * 1000);
    expect(diffHours).toBeGreaterThanOrEqual(23.9);
    expect(diffHours).toBeLessThanOrEqual(24.1);
    expect(sendMail).toHaveBeenCalledTimes(1);
  });

  it('bắt buộc chọn handoverToNtdId khi vô hiệu hóa HR đang giữ tin tuyển dụng và chuyển giao trong transaction', async () => {
    const prisma = createPrismaMock();
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'hr-owner',
      maTaiKhoan: 'tk-owner',
      maCongTy: 'ct-1',
      hoTen: 'Owner',
      vaiTroTrongCongTy: 'OWNER',
    });
    prisma.nhaTuyenDung.findFirst
      .mockResolvedValueOnce({
        maNTD: 'hr-2',
        maTaiKhoan: 'tk-hr-2',
        hoTen: 'HR Nghỉ Việc',
        vaiTroTrongCongTy: 'RECRUITER',
        taiKhoan: { email: 'hr2@acme.vn', trangThai: 'HOATDONG' },
      })
      .mockResolvedValueOnce({
        maNTD: 'hr-2',
        maTaiKhoan: 'tk-hr-2',
        hoTen: 'HR Nghỉ Việc',
        vaiTroTrongCongTy: 'RECRUITER',
        taiKhoan: { email: 'hr2@acme.vn', trangThai: 'HOATDONG' },
      })
      .mockResolvedValueOnce({
        maNTD: 'hr-owner',
        maTaiKhoan: 'tk-owner',
        hoTen: 'Owner',
      });
    prisma.congViec.count.mockResolvedValue(3);

    await expect(
      deactivateTeamMemberHelper(
        prisma as unknown as PrismaService,
        undefined,
        'tk-owner',
        'hr-2',
        {},
      ),
    ).rejects.toThrow(BadRequestException);

    prisma.congViec.updateMany.mockResolvedValue({ count: 3 });
    const res = await deactivateTeamMemberHelper(
      prisma as unknown as PrismaService,
      undefined,
      'tk-owner',
      'hr-2',
      { handoverToNtdId: 'hr-owner' },
    );

    expect(res.transferredJobsCount).toBe(3);
    expect(prisma.congViec.updateMany).toHaveBeenCalledWith({
      where: { maNTD: 'hr-2', deletedAt: null },
      data: { maNTD: 'hr-owner' },
    });
    expect(prisma.taiKhoan.update).toHaveBeenCalledWith({
      where: { maTaiKhoan: 'tk-hr-2' },
      data: { trangThai: 'KHOA' },
    });
  });

  it('chặn RECRUITER đổi vai trò hoặc mời thành viên', async () => {
    const prisma = createPrismaMock();
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'hr-2',
      maTaiKhoan: 'tk-hr-2',
      maCongTy: 'ct-1',
      hoTen: 'HR 2',
      vaiTroTrongCongTy: 'RECRUITER',
    });

    await expect(
      updateTeamMemberRoleHelper(
        prisma as unknown as PrismaService,
        undefined,
        'tk-hr-2',
        'hr-owner',
        { vaiTroTrongCongTy: 'RECRUITER' },
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('chuyển quyền OWNER tự động hạ các OWNER cũ xuống RECRUITER (duy nhất 1 Owner)', async () => {
    const prisma = createPrismaMock();
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'hr-owner',
      maTaiKhoan: 'tk-owner',
      maCongTy: 'ct-1',
      hoTen: 'Quang Ý',
      vaiTroTrongCongTy: 'OWNER',
    });
    prisma.nhaTuyenDung.findFirst.mockResolvedValue({
      maNTD: 'hr-2',
      maTaiKhoan: 'tk-hr-2',
      hoTen: 'Cuong Le',
      vaiTroTrongCongTy: 'RECRUITER',
      taiKhoan: { email: 'cuong@acme.vn', trangThai: 'HOATDONG' },
    });
    prisma.nhaTuyenDung.updateMany.mockResolvedValue({ count: 1 });
    prisma.nhaTuyenDung.update.mockResolvedValue({ maNTD: 'hr-2' });

    const res = await updateTeamMemberRoleHelper(
      prisma as unknown as PrismaService,
      undefined,
      'tk-owner',
      'hr-2',
      { vaiTroTrongCongTy: 'OWNER' },
    );

    expect(prisma.nhaTuyenDung.updateMany).toHaveBeenCalledWith({
      where: {
        maCongTy: 'ct-1',
        vaiTroTrongCongTy: 'OWNER',
        maNTD: { not: 'hr-2' },
      },
      data: { vaiTroTrongCongTy: 'RECRUITER' },
    });
    expect(prisma.nhaTuyenDung.update).toHaveBeenCalledWith({
      where: { maNTD: 'hr-2' },
      data: { vaiTroTrongCongTy: 'OWNER' },
    });
    expect(res.message).toContain('Cuong Le');
  });

  it('revokeTeamInviteHelper kiểm tra nguyên tử trạng thái PENDING qua updateMany', async () => {
    const prisma = createPrismaMock();
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'hr-owner',
      maTaiKhoan: 'tk-owner',
      maCongTy: 'ct-1',
      hoTen: 'Owner',
      vaiTroTrongCongTy: 'OWNER',
    });
    prisma.teamInvite.findFirst.mockResolvedValue({
      maLoiMoi: 'inv-1',
      email: 'hr@acme.vn',
      trangThai: 'PENDING',
    });
    prisma.teamInvite.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      revokeTeamInviteHelper(
        prisma as unknown as PrismaService,
        undefined,
        'tk-owner',
        'inv-1',
      ),
    ).rejects.toThrow(BadRequestException);
  });
});
