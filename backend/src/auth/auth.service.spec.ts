import {
  BadRequestException,
  HttpException,
  UnauthorizedException,
} from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock } from 'src/test/prisma-mock.util';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: ReturnType<typeof createPrismaMock>;
  let mailerService: { sendMail: jest.Mock };

  beforeEach(async () => {
    prisma = createPrismaMock();
    mailerService = { sendMail: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn(),
            signAsync: jest.fn().mockResolvedValue('mock-jwt-token'),
            verify: jest.fn(),
          },
        },
        { provide: MailerService, useValue: mailerService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('getMeProfile trả về name và avatarUrl thực tế từ DB cho ứng viên', async () => {
    prisma.taiKhoan.findUnique.mockResolvedValue({
      maTaiKhoan: 'tk-1',
      email: 'uv@viecngon.vn',
      tenNguoiDung: 'Tài khoản A',
      vaiTro: 'UNGVIEN',
      trangThai: 'HOATDONG',
      ungVien: {
        tenUngVien: 'Nguyễn Quang Ý',
        avatarUrl: 'https://res.cloudinary.com/demo/avatar.png',
      },
      nhaTuyenDung: null,
    });

    const result = await service.getMeProfile('tk-1');
    expect(result).toEqual({
      id: 'tk-1',
      sub: 'tk-1',
      email: 'uv@viecngon.vn',
      name: 'Nguyễn Quang Ý',
      role: 'UNGVIEN',
      status: 'HOATDONG',
      avatarUrl: 'https://res.cloudinary.com/demo/avatar.png',
    });
  });

  it('getMeProfile cho phép Nhà tuyển dụng CHUAKICHHOAT giữ phiên và trả status CHUAKICHHOAT', async () => {
    prisma.taiKhoan.findUnique.mockResolvedValue({
      maTaiKhoan: 'tk-hr-pending',
      email: 'pending@company.vn',
      tenNguoiDung: 'HR Pending',
      vaiTro: 'NHATUYENDUNG',
      trangThai: 'CHUAKICHHOAT',
      deletedAt: null,
      ungVien: null,
      nhaTuyenDung: {
        hoTen: 'HR Pending',
        vaiTroTrongCongTy: 'RECRUITER',
        congTy: { logoUrl: null },
      },
    });

    const result = await service.getMeProfile('tk-hr-pending');
    expect(result).toEqual({
      id: 'tk-hr-pending',
      sub: 'tk-hr-pending',
      email: 'pending@company.vn',
      name: 'HR Pending',
      role: 'NHATUYENDUNG',
      status: 'CHUAKICHHOAT',
      companyRole: 'RECRUITER',
      avatarUrl: undefined,
    });
  });

  it('getMeProfile ném UnauthorizedException khi tài khoản không còn trong DB (sau khi re-seed)', async () => {
    prisma.taiKhoan.findUnique.mockResolvedValue(null);
    await expect(service.getMeProfile('old-uuid')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('forgotPassword tạo token hash trong DB và gửi đúng link theo vai trò LOCAL', async () => {
    prisma.taiKhoan.findUnique.mockResolvedValue({
      maTaiKhoan: 'tk-emp-1',
      email: 'hr@company.vn',
      tenNguoiDung: 'HR Tech',
      matKhau: '$2b$10$hash',
      provider: 'LOCAL',
      vaiTro: 'NHATUYENDUNG',
      trangThai: 'HOATDONG',
      deletedAt: null,
    });
    prisma.passwordResetToken.updateMany.mockResolvedValue({ count: 0 });
    prisma.passwordResetToken.create.mockResolvedValue({ maToken: 'rt-1' });

    const res = await service.forgotPassword({
      email: '  HR@company.vn  ',
      portal: 'employer',
    });

    expect(res.message).toContain('Nếu email tồn tại');
    expect(prisma.passwordResetToken.create).toHaveBeenCalledTimes(1);
    const createdData = prisma.passwordResetToken.create.mock.calls[0][0].data;
    expect(createdData.tokenHash).toHaveLength(64);
    expect(mailerService.sendMail).toHaveBeenCalledTimes(1);
    const mailArgs = mailerService.sendMail.mock.calls[0][0];
    expect(mailArgs.to).toBe('hr@company.vn');
    expect(mailArgs.html).toContain('/employer/reset-password?token=');
  });

  it('forgotPassword gửi mail nhắc Google đối với tài khoản GOOGLE và không sinh token', async () => {
    prisma.taiKhoan.findUnique.mockResolvedValue({
      maTaiKhoan: 'tk-gg-1',
      email: 'google.user@gmail.com',
      tenNguoiDung: 'Google User',
      matKhau: null,
      provider: 'GOOGLE',
      vaiTro: 'UNGVIEN',
      trangThai: 'HOATDONG',
      deletedAt: null,
    });

    await service.forgotPassword({ email: 'google.user@gmail.com' });

    expect(prisma.passwordResetToken.create).not.toHaveBeenCalled();
    expect(mailerService.sendMail).toHaveBeenCalledTimes(1);
    expect(mailerService.sendMail.mock.calls[0][0].subject).toContain('Google');
  });

  it('forgotPassword không gửi mail với email không tồn tại hoặc tài khoản ADMIN', async () => {
    prisma.taiKhoan.findUnique.mockResolvedValue(null);
    await service.forgotPassword({ email: 'missing@viecngon.vn' });

    prisma.taiKhoan.findUnique.mockResolvedValue({
      maTaiKhoan: 'tk-admin',
      email: 'admin@viecngon.vn',
      vaiTro: 'ADMIN',
      trangThai: 'HOATDONG',
      deletedAt: null,
    });
    await service.forgotPassword({ email: 'admin@viecngon.vn' });

    expect(mailerService.sendMail).not.toHaveBeenCalled();
  });

  it('resetPassword đổi mật khẩu thành công khi token hợp lệ và chặn khi token hết hạn hoặc đã dùng', async () => {
    prisma.passwordResetToken.findUnique.mockResolvedValue({
      maToken: 'rt-1',
      maTaiKhoan: 'tk-1',
      usedAt: null,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      taiKhoan: {
        maTaiKhoan: 'tk-1',
        vaiTro: 'UNGVIEN',
        trangThai: 'HOATDONG',
        deletedAt: null,
      },
    });
    prisma.passwordResetToken.updateMany.mockResolvedValue({ count: 1 });
    prisma.taiKhoan.update.mockResolvedValue({ maTaiKhoan: 'tk-1' });

    const ok = await service.resetPassword({
      token: 'raw-token-abc',
      newPassword: 'NewPassword123!',
    });
    expect(ok.role).toBe('UNGVIEN');
    expect(prisma.taiKhoan.update).toHaveBeenCalledTimes(1);

    prisma.passwordResetToken.findUnique.mockResolvedValue({
      maToken: 'rt-exp',
      maTaiKhoan: 'tk-1',
      usedAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
      taiKhoan: {
        maTaiKhoan: 'tk-1',
        vaiTro: 'UNGVIEN',
        trangThai: 'HOATDONG',
        deletedAt: null,
      },
    });

    await expect(
      service.resetPassword({
        token: 'raw-token-abc',
        newPassword: 'NewPassword123!',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('registerCandidate chặn honeypot và domain email rác', async () => {
    await expect(
      service.registerCandidate({
        name: 'Bot User',
        email: 'bot@gmail.com',
        password: 'Password123!',
        websiteTrap: 'http://spam.example',
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.registerCandidate({
        name: 'Temp User',
        email: 'abc@10minutemail.com',
        password: 'Password123!',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(prisma.taiKhoan.create).not.toHaveBeenCalled();
  });

  it('registerCandidate lưu phiên tạm PENDING_REGISTRATION và gửi mã OTP 6 chữ số', async () => {
    prisma.taiKhoan.findFirst.mockResolvedValue(null);
    prisma.pendingRegistration.findUnique.mockResolvedValue(null);
    prisma.pendingRegistration.upsert.mockResolvedValue({
      maPending: 'pend-1',
      email: 'candidate@gmail.com',
      canonicalEmail: 'candidate@gmail.com',
    });

    const res = await service.registerCandidate({
      name: 'Nguyễn Văn A',
      email: '  Candidate@gmail.com ',
      password: 'Password123!',
    });

    expect(res.requiresEmailVerification).toBe(true);
    expect(res.otpMode).toBe(true);
    expect(res.email).toBe('candidate@gmail.com');
    expect(res.cooldownSeconds).toBe(60);
    expect(prisma.taiKhoan.create).not.toHaveBeenCalled();
    expect(prisma.pendingRegistration.upsert).toHaveBeenCalledTimes(1);
    expect(mailerService.sendMail).toHaveBeenCalledTimes(1);
    expect(mailerService.sendMail.mock.calls[0][0].html).toContain('Mã xác thực đăng ký tài khoản');
  });

  it('registerCandidate trả code EMAIL_NOT_VERIFIED nếu email đã đăng ký (legacy CHUAKICHHOAT)', async () => {
    prisma.taiKhoan.findFirst.mockResolvedValue({
      maTaiKhoan: 'tk-unverified',
      email: 'unverified@gmail.com',
      vaiTro: 'UNGVIEN',
      trangThai: 'CHUAKICHHOAT',
      deletedAt: null,
    });

    try {
      await service.registerCandidate({
        name: 'Nguyễn Văn A',
        email: 'unverified@gmail.com',
        password: 'Password123!',
      });
      fail('Expected BadRequestException');
    } catch (err) {
      expect(err).toBeInstanceOf(BadRequestException);
      const response = (err as BadRequestException).getResponse() as Record<
        string,
        unknown
      >;
      expect(response.code).toBe('EMAIL_NOT_VERIFIED');
    }
  });

  it('verifyEmail kích hoạt tài khoản hợp lệ và chặn token đã hết hạn', async () => {
    prisma.emailVerificationToken.findUnique.mockResolvedValue({
      maToken: 'vt-ok',
      maTaiKhoan: 'tk-new',
      usedAt: null,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      taiKhoan: {
        maTaiKhoan: 'tk-new',
        email: 'candidate@gmail.com',
        vaiTro: 'UNGVIEN',
        trangThai: 'CHUAKICHHOAT',
        deletedAt: null,
      },
    });
    prisma.emailVerificationToken.updateMany.mockResolvedValue({ count: 1 });
    prisma.taiKhoan.update.mockResolvedValue({ maTaiKhoan: 'tk-new' });

    const ok = await service.verifyEmail({ token: 'valid-raw-token' });
    expect(ok.email).toBe('candidate@gmail.com');
    expect(prisma.taiKhoan.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { maTaiKhoan: 'tk-new' },
        data: expect.objectContaining({ trangThai: 'HOATDONG' }),
      }),
    );

    prisma.emailVerificationToken.findUnique.mockResolvedValue({
      maToken: 'vt-exp',
      maTaiKhoan: 'tk-new',
      usedAt: null,
      expiresAt: new Date(Date.now() - 1000),
      taiKhoan: {
        maTaiKhoan: 'tk-new',
        email: 'candidate@gmail.com',
        vaiTro: 'UNGVIEN',
        trangThai: 'CHUAKICHHOAT',
        deletedAt: null,
      },
    });

    await expect(
      service.verifyEmail({ token: 'expired-token' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('resendVerificationEmail chặn khi đang trong cooldown 60 giây', async () => {
    prisma.taiKhoan.findUnique.mockResolvedValue({
      maTaiKhoan: 'tk-new',
      email: 'candidate@gmail.com',
      tenNguoiDung: 'Nguyễn Văn A',
      vaiTro: 'UNGVIEN',
      trangThai: 'CHUAKICHHOAT',
      deletedAt: null,
    });
    prisma.emailVerificationToken.findFirst.mockResolvedValue({
      createdAt: new Date(Date.now() - 15 * 1000),
    });

    await expect(
      service.resendVerificationEmail({ email: 'candidate@gmail.com' }),
    ).rejects.toThrow(HttpException);
    expect(mailerService.sendMail).not.toHaveBeenCalled();
  });

  it('login cảnh báo số lần thử còn lại ở lần sai thứ 3 và thứ 4', async () => {
    const hashed = await bcrypt.hash('CorrectPass123!', 10);
    prisma.taiKhoan.findUnique.mockResolvedValue({
      maTaiKhoan: 'tk-1',
      email: 'user@viecngon.vn',
      tenNguoiDung: 'User 1',
      matKhau: hashed,
      provider: 'LOCAL',
      vaiTro: 'UNGVIEN',
      trangThai: 'HOATDONG',
      failedLoginAttempts: 2,
      lockedUntil: null,
      deletedAt: null,
    });
    prisma.taiKhoan.update.mockResolvedValue({ failedLoginAttempts: 3 });

    try {
      await service.login({
        email: 'user@viecngon.vn',
        password: 'WrongPassword1!',
      });
      fail('Expected UnauthorizedException');
    } catch (err) {
      expect(err).toBeInstanceOf(UnauthorizedException);
      const res = (err as UnauthorizedException).getResponse() as {
        fieldErrors?: Record<string, string>;
      };
      expect(res.fieldErrors?.password).toContain('còn 2 lần thử');
    }
    expect(prisma.taiKhoan.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { failedLoginAttempts: { increment: 1 } },
      }),
    );
  });

  it('login khóa tạm 3 phút ở lần sai thứ 5 và chặn ngay khi đang bị khóa', async () => {
    const hashed = await bcrypt.hash('CorrectPass123!', 10);
    prisma.taiKhoan.findUnique.mockResolvedValue({
      maTaiKhoan: 'tk-1',
      email: 'user@viecngon.vn',
      tenNguoiDung: 'User 1',
      matKhau: hashed,
      provider: 'LOCAL',
      vaiTro: 'UNGVIEN',
      trangThai: 'HOATDONG',
      failedLoginAttempts: 4,
      lockedUntil: null,
      deletedAt: null,
    });
    prisma.taiKhoan.update
      .mockResolvedValueOnce({ failedLoginAttempts: 5 })
      .mockResolvedValueOnce({ maTaiKhoan: 'tk-1' });

    try {
      await service.login({
        email: 'user@viecngon.vn',
        password: 'WrongPassword1!',
      });
      fail('Expected HttpException 429');
    } catch (err) {
      expect(err).toBeInstanceOf(HttpException);
      const res = (err as HttpException).getResponse() as {
        code?: string;
        retryAfterSeconds?: number;
      };
      expect((err as HttpException).getStatus()).toBe(429);
      expect(res.code).toBe('ACCOUNT_LOCKED');
      expect(res.retryAfterSeconds).toBe(180);
    }

    // Khi đã có lockedUntil > now -> chặn ngay lập tức (không update DB lần nữa)
    prisma.taiKhoan.findUnique.mockResolvedValue({
      maTaiKhoan: 'tk-1',
      email: 'user@viecngon.vn',
      tenNguoiDung: 'User 1',
      matKhau: hashed,
      provider: 'LOCAL',
      vaiTro: 'UNGVIEN',
      trangThai: 'HOATDONG',
      failedLoginAttempts: 5,
      lockedUntil: new Date(Date.now() + 10 * 60 * 1000),
      deletedAt: null,
    });
    await expect(
      service.login({
        email: 'user@viecngon.vn',
        password: 'CorrectPass123!',
      }),
    ).rejects.toThrow(HttpException);
    expect(prisma.taiKhoan.update).toHaveBeenCalledTimes(2);
  });

  it('login đúng sau các lần sai sẽ reset failedLoginAttempts và lockedUntil về 0/null', async () => {
    const hashed = await bcrypt.hash('CorrectPass123!', 10);
    prisma.taiKhoan.findUnique.mockResolvedValue({
      maTaiKhoan: 'tk-1',
      email: 'user@viecngon.vn',
      tenNguoiDung: 'User 1',
      matKhau: hashed,
      provider: 'LOCAL',
      vaiTro: 'UNGVIEN',
      trangThai: 'HOATDONG',
      failedLoginAttempts: 3,
      lockedUntil: null,
      deletedAt: null,
    });
    prisma.taiKhoan.update.mockResolvedValue({ maTaiKhoan: 'tk-1' });

    const res = await service.login({
      email: 'user@viecngon.vn',
      password: 'CorrectPass123!',
    });
    expect(res.access_token).toBe('mock-jwt-token');
    expect(prisma.taiKhoan.update).toHaveBeenCalledWith({
      where: { maTaiKhoan: 'tk-1' },
      data: { failedLoginAttempts: 0, lockedUntil: null },
    });
  });

  it('googleLogin giữ nguyên provider LOCAL khi liên kết Google cho tài khoản đã có mật khẩu', async () => {
    const fetchSpy = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        sub: 'google-sub-1',
        email: 'local@viecngon.vn',
        email_verified: true,
      }),
    } as Response);

    prisma.taiKhoan.findUnique.mockResolvedValue({
      maTaiKhoan: 'tk-local',
      email: 'local@viecngon.vn',
      tenNguoiDung: 'Local User',
      matKhau: 'hashed-pw',
      googleId: null,
      provider: 'LOCAL',
      vaiTro: 'UNGVIEN',
      trangThai: 'HOATDONG',
      deletedAt: null,
    });
    prisma.taiKhoan.update.mockResolvedValue({
      maTaiKhoan: 'tk-local',
      email: 'local@viecngon.vn',
      tenNguoiDung: 'Local User',
      matKhau: 'hashed-pw',
      googleId: 'google-sub-1',
      provider: 'LOCAL',
      vaiTro: 'UNGVIEN',
      trangThai: 'HOATDONG',
      deletedAt: null,
    });

    await service.googleLogin({ accessToken: 'google-access-token' });

    expect(prisma.taiKhoan.update).toHaveBeenCalledWith({
      where: { maTaiKhoan: 'tk-local' },
      data: { googleId: 'google-sub-1' },
    });
    fetchSpy.mockRestore();
  });
});
