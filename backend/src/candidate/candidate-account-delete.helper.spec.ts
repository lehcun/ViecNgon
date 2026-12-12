import {
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import type { AuditLogService } from 'src/audit/audit-log.service';
import type { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock } from 'src/test/prisma-mock.util';
import { deleteCandidateAccountHelper } from './candidate-account-delete.helper';

describe('deleteCandidateAccountHelper', () => {
  it('ném NotFoundException nếu tài khoản không phải ứng viên hoặc đã xóa', async () => {
    const prisma = createPrismaMock();
    prisma.taiKhoan.findFirst.mockResolvedValue(null);

    await expect(
      deleteCandidateAccountHelper(
        prisma as unknown as PrismaService,
        undefined,
        'tk-missing',
        { password: 'Password123!' },
      ),
    ).rejects.toThrow(NotFoundException);
  });

  it('chặn tài khoản LOCAL nếu sai mật khẩu xác nhận', async () => {
    const prisma = createPrismaMock();
    const hashed = await bcrypt.hash('CorrectPass1!', 4);
    prisma.taiKhoan.findFirst.mockResolvedValue({
      maTaiKhoan: 'tk-1',
      email: 'uv@gmail.com',
      matKhau: hashed,
      provider: 'LOCAL',
      ungVien: { maUngVien: 'uv-1' },
    });

    await expect(
      deleteCandidateAccountHelper(
        prisma as unknown as PrismaService,
        undefined,
        'tk-1',
        { password: 'WrongPass1!' },
      ),
    ).rejects.toThrow(UnauthorizedException);
    expect(prisma.taiKhoan.update).not.toHaveBeenCalled();
  });

  it('ẩn danh hóa PII và xóa sạch dữ liệu ứng viên LOCAL khi nhập đúng mật khẩu', async () => {
    const prisma = createPrismaMock();
    const auditLog = { record: jest.fn() } as unknown as AuditLogService;
    const hashed = await bcrypt.hash('CorrectPass1!', 4);
    prisma.taiKhoan.findFirst.mockResolvedValue({
      maTaiKhoan: 'tk-1',
      email: 'uv@gmail.com',
      matKhau: hashed,
      provider: 'LOCAL',
      ungVien: { maUngVien: 'uv-1' },
    });

    const result = await deleteCandidateAccountHelper(
      prisma as unknown as PrismaService,
      auditLog,
      'tk-1',
      { password: 'CorrectPass1!', reason: 'Không còn nhu cầu tìm việc' },
    );

    expect(prisma.fileCv.deleteMany).toHaveBeenCalledWith({
      where: { maUngVien: 'uv-1' },
    });
    expect(prisma.donXinViec.updateMany).toHaveBeenCalledWith({
      where: { maUngVien: 'uv-1' },
      data: {
        fileCvUrl: null,
        maFileCv: null,
        cvSnapshotJson: null,
        identityCheckJson: null,
        chiTiet: null,
      },
    });
    expect(
      prisma.donXinViec.updateMany.mock.invocationCallOrder[0],
    ).toBeLessThan(prisma.fileCv.deleteMany.mock.invocationCallOrder[0]);
    expect(prisma.taiKhoan.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { maTaiKhoan: 'tk-1' },
        data: expect.objectContaining({
          email: 'deleted+tk-1@deleted.viecngo.id.vn',
          canonicalEmail: null,
          tenNguoiDung: 'Tài khoản đã xóa',
          trangThai: 'KHOA',
          matKhau: null,
        }),
      }),
    );
    expect(result.deletedAt).toBeTruthy();
  });

  it('yêu cầu cụm từ "XOA TAI KHOAN" đối với tài khoản GOOGLE', async () => {
    const prisma = createPrismaMock();
    prisma.taiKhoan.findFirst.mockResolvedValue({
      maTaiKhoan: 'tk-google',
      email: 'gg@gmail.com',
      matKhau: null,
      provider: 'GOOGLE',
      ungVien: { maUngVien: 'uv-gg' },
    });

    await expect(
      deleteCandidateAccountHelper(
        prisma as unknown as PrismaService,
        undefined,
        'tk-google',
        { confirmPhrase: 'sai cum tu' },
      ),
    ).rejects.toThrow(BadRequestException);

    const res = await deleteCandidateAccountHelper(
      prisma as unknown as PrismaService,
      undefined,
      'tk-google',
      { confirmPhrase: 'XOA TAI KHOAN' },
    );
    expect(res.message).toContain('xóa thành công');
  });
});
