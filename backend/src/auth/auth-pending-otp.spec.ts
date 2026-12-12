import { BadRequestException, HttpException } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { promises as dns } from 'dns';
import {
  assertEmailDomainHasMx,
  clearEmailMxCacheForTest,
  toCanonicalEmail,
} from '../common/utils/email-canonical.util';
import { PrismaService } from '../prisma/prisma.service';
import { createPrismaMock } from '../test/prisma-mock.util';
import { hashOtp, OTP_MAX_ATTEMPTS } from './auth-pending-otp.helper';
import { AuthService } from './auth.service';

describe('Anti-Clone Email Canonicalization, MX Check & OTP Registration', () => {
  let service: AuthService;
  let prisma: ReturnType<typeof createPrismaMock>;
  let mailerService: { sendMail: jest.Mock };
  let jwtService: { signAsync: jest.Mock; verifyAsync: jest.Mock };

  beforeEach(async () => {
    prisma = createPrismaMock();
    mailerService = { sendMail: jest.fn().mockResolvedValue(undefined) };
    jwtService = {
      signAsync: jest.fn().mockResolvedValue('signed-token'),
      verifyAsync: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwtService },
        { provide: MailerService, useValue: mailerService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    clearEmailMxCacheForTest();
  });

  afterEach(() => {
    delete process.env.ALLOW_EMAIL_ALIAS_IN_DEV;
    jest.restoreAllMocks();
  });

  describe('toCanonicalEmail', () => {
    it('chuẩn hóa Gmail (bỏ dấu chấm, bỏ +alias, map googlemail.com -> gmail.com)', () => {
      expect(toCanonicalEmail('Nguyen.Van.A+clone1@gmail.com')).toBe(
        'nguyenvana@gmail.com',
      );
      expect(toCanonicalEmail('a.b.c+test@googlemail.com')).toBe(
        'abc@gmail.com',
      );
    });

    it('bỏ +alias cho domain không phải Gmail nhưng giữ dấu chấm', () => {
      expect(toCanonicalEmail('first.last+hr@company.vn')).toBe(
        'first.last@company.vn',
      );
    });

    it('hỗ trợ cờ ALLOW_EMAIL_ALIAS_IN_DEV trên môi trường dev', () => {
      process.env.ALLOW_EMAIL_ALIAS_IN_DEV = 'true';
      expect(toCanonicalEmail('a.b+1@gmail.com')).toBe('a.b+1@gmail.com');
    });
  });

  describe('assertEmailDomainHasMx', () => {
    const origEnv = process.env.NODE_ENV;
    beforeEach(() => {
      process.env.NODE_ENV = 'development';
    });
    afterEach(() => {
      process.env.NODE_ENV = origEnv;
    });

    it('chặn domain không tồn tại (ENOTFOUND)', async () => {
      const notFoundErr = Object.assign(new Error('ENOTFOUND'), {
        code: 'ENOTFOUND',
      });
      jest.spyOn(dns, 'resolveMx').mockRejectedValue(notFoundErr);
      jest.spyOn(dns, 'resolve4').mockRejectedValue(notFoundErr);
      jest.spyOn(dns, 'resolve6').mockRejectedValue(notFoundErr);

      await expect(
        assertEmailDomainHasMx('user@nonexistent-domain-xyz123.vn'),
      ).rejects.toThrow(BadRequestException);
    });

    it('cho qua khi domain có MX record hợp lệ', async () => {
      jest
        .spyOn(dns, 'resolveMx')
        .mockResolvedValue([{ exchange: 'mx.gmail.com', priority: 10 }]);

      await expect(
        assertEmailDomainHasMx('realuser@gmail.com'),
      ).resolves.toBeUndefined();
    });

    it('fail-open khi DNS bị timeout tạm thời', async () => {
      const timeoutErr = Object.assign(new Error('ETIMEOUT'), {
        code: 'ETIMEOUT',
      });
      jest.spyOn(dns, 'resolveMx').mockRejectedValue(timeoutErr);

      await expect(
        assertEmailDomainHasMx('user@slow-dns-domain.com'),
      ).resolves.toBeUndefined();
    });
  });

  describe('Candidate OTP flow', () => {
    it('chặn Gmail alias clone khi canonicalEmail đã tồn tại trong TaiKhoan', async () => {
      prisma.taiKhoan.findFirst.mockResolvedValue({
        maTaiKhoan: 'tk-1',
        email: 'nguyenvana@gmail.com',
        canonicalEmail: 'nguyenvana@gmail.com',
        vaiTro: 'UNGVIEN',
        trangThai: 'HOATDONG',
      });

      await expect(
        service.registerCandidate({
          name: 'Clone',
          email: 'nguyen.van.a+spam@gmail.com',
          password: 'Password123!',
        }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.pendingRegistration.upsert).not.toHaveBeenCalled();
    });

    it('verifyCandidateOtp tạo TaiKhoan HOATDONG + UngVien + xóa pending + trả JWT', async () => {
      const canonical = 'nguyenvana@gmail.com';
      const otp = '654321';
      prisma.pendingRegistration.findUnique.mockResolvedValue({
        maPending: 'pend-1',
        email: 'nguyen.van.a+1@gmail.com',
        canonicalEmail: canonical,
        vaiTro: 'UNGVIEN',
        otpHash: hashOtp(canonical, 'UNGVIEN', otp),
        payloadJson: JSON.stringify({
          name: 'Nguyễn Văn A',
          passwordHash: 'hashed-pw',
          acceptedPrivacyPolicy: true,
        }),
        attempts: 0,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      });
      prisma.taiKhoan.findFirst.mockResolvedValue(null);
      prisma.taiKhoan.create.mockResolvedValue({
        maTaiKhoan: 'tk-new',
        email: 'nguyen.van.a+1@gmail.com',
        canonicalEmail: canonical,
        tenNguoiDung: 'Nguyễn Văn A',
        vaiTro: 'UNGVIEN',
        trangThai: 'HOATDONG',
      });
      prisma.ungVien.create.mockResolvedValue({ maUngVien: 'uv-1' });
      prisma.pendingRegistration.deleteMany.mockResolvedValue({ count: 1 });

      const res = await service.verifyCandidateOtp({
        email: 'nguyen.van.a+1@gmail.com',
        otp,
      });

      expect(res.access_token).toBe('signed-token');
      expect(res.user.email).toBe('nguyen.van.a+1@gmail.com');
      expect(prisma.taiKhoan.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            canonicalEmail: canonical,
            trangThai: 'HOATDONG',
          }),
        }),
      );
      expect(prisma.pendingRegistration.deleteMany).toHaveBeenCalledWith({
        where: { maPending: 'pend-1' },
      });
    });

    it('verifyCandidateOtp tăng attempts khi nhập sai và hủy OTP ở lần sai thứ 5', async () => {
      const canonical = 'user@gmail.com';
      prisma.pendingRegistration.findUnique.mockResolvedValue({
        maPending: 'pend-2',
        email: canonical,
        canonicalEmail: canonical,
        vaiTro: 'UNGVIEN',
        otpHash: hashOtp(canonical, 'UNGVIEN', '111111'),
        payloadJson: '{}',
        attempts: OTP_MAX_ATTEMPTS - 1,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      });
      prisma.pendingRegistration.update
        .mockResolvedValueOnce({ attempts: OTP_MAX_ATTEMPTS })
        .mockResolvedValueOnce({});

      await expect(
        service.verifyCandidateOtp({ email: canonical, otp: '999999' }),
      ).rejects.toThrow(BadRequestException);

      expect(prisma.pendingRegistration.update).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          where: { maPending: 'pend-2' },
          data: { attempts: { increment: 1 } },
        }),
      );
      expect(prisma.pendingRegistration.update).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          where: { maPending: 'pend-2' },
          data: expect.objectContaining({
            expiresAt: expect.any(Date),
          }),
        }),
      );
    });

    it('resendRegistrationOtp chặn trong cooldown 60 giây và khi đạt giới hạn 5 lần/24h', async () => {
      prisma.pendingRegistration.findUnique.mockResolvedValue({
        maPending: 'pend-3',
        email: 'user@gmail.com',
        canonicalEmail: 'user@gmail.com',
        vaiTro: 'UNGVIEN',
        payloadJson: JSON.stringify({ name: 'User' }),
        lastSentAt: new Date(Date.now() - 10 * 1000),
        windowStartAt: new Date(Date.now() - 60 * 1000),
        sentCount24h: 1,
      });

      await expect(
        service.resendRegistrationOtp({
          email: 'user@gmail.com',
          role: 'UNGVIEN',
        }),
      ).rejects.toThrow(HttpException);

      prisma.pendingRegistration.findUnique.mockResolvedValue({
        maPending: 'pend-3',
        email: 'user@gmail.com',
        canonicalEmail: 'user@gmail.com',
        vaiTro: 'UNGVIEN',
        payloadJson: JSON.stringify({ name: 'User' }),
        lastSentAt: new Date(Date.now() - 120 * 1000),
        windowStartAt: new Date(Date.now() - 60 * 60 * 1000),
        sentCount24h: 5,
      });

      await expect(
        service.resendRegistrationOtp({
          email: 'user@gmail.com',
          role: 'UNGVIEN',
        }),
      ).rejects.toThrow(HttpException);
    });
  });

  describe('Employer OTP & verifiedEmailToken guard', () => {
    it('requestEmployerOtp + verifyEmployerOtp cấp verifiedEmailToken và chặn email không khớp', async () => {
      prisma.taiKhoan.findFirst.mockResolvedValue(null);
      prisma.pendingRegistration.findUnique.mockResolvedValue(null);
      prisma.pendingRegistration.upsert.mockResolvedValue({
        maPending: 'pend-emp',
      });

      const reqRes = await service.requestEmployerOtp({
        email: 'hr.team+1@gmail.com',
        employerName: 'Minh Quân',
      });
      expect(reqRes.cooldownSeconds).toBe(60);

      const sentHtml = mailerService.sendMail.mock.calls[0][0].html as string;
      const otpMatch = sentHtml.match(/>(\d{6})</);
      expect(otpMatch?.[1]).toBeTruthy();

      const canonical = 'hrteam@gmail.com';
      prisma.pendingRegistration.findUnique.mockResolvedValue({
        maPending: 'pend-emp',
        email: 'hr.team+1@gmail.com',
        canonicalEmail: canonical,
        vaiTro: 'NHATUYENDUNG',
        otpHash: hashOtp(canonical, 'NHATUYENDUNG', otpMatch![1]),
        payloadJson: JSON.stringify({ employerName: 'Minh Quân' }),
        attempts: 0,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      });
      prisma.pendingRegistration.update.mockResolvedValue({});

      const verifyRes = await service.verifyEmployerOtp({
        email: 'hr.team+1@gmail.com',
        otp: otpMatch![1],
      });
      expect(verifyRes.verifiedEmailToken).toBe('signed-token');

      jwtService.verifyAsync.mockResolvedValue({
        purpose: 'EMPLOYER_REGISTER',
        email: 'hr.team+1@gmail.com',
        canonicalEmail: canonical,
      });

      await expect(
        service.assertVerifiedEmployerEmailToken(
          'signed-token',
          'other@gmail.com',
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        service.assertVerifiedEmployerEmailToken(
          'signed-token',
          'hr.team+99@gmail.com',
        ),
      ).resolves.toMatchObject({ canonicalEmail: canonical });
    });
  });
});
