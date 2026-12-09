import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { AuditLogService } from '../audit/audit-log.service';
import {
  fieldBadRequest,
  fieldUnauthorized,
} from '../common/exceptions/field-validation.exception';
import { BRAND_CONSTANTS } from '../common/constants/brand.constants';
import { PrismaService } from '../prisma/prisma.service';
import {
  changeAccountPassword,
  confirmPasswordReset,
  requestPasswordReset,
} from './auth-password.helper';
import {
  assertAccountNotLocked,
  assertRegistrationEmailAllowed,
  assertRegistrationNotSpam,
  LOGIN_LOCKOUT_DURATION_MS,
  MAX_FAILED_LOGIN_ATTEMPTS,
  normalizeRegistrationEmail,
  WARN_REMAINING_THRESHOLD,
} from './auth-anti-spam.helper';
import { toCanonicalEmail } from '../common/utils/email-canonical.util';
import {
  EMPLOYER_VERIFIED_TOKEN_TTL_SECONDS,
  OTP_EXPIRES_IN_SECONDS,
  type PendingRole,
  upsertAndSendRegistrationOtp,
  verifyPendingRegistrationOtp,
} from './auth-pending-otp.helper';
import {
  confirmCandidateEmailVerification,
  EMAIL_VERIFICATION_COOLDOWN_SECONDS,
  issueAndSendVerificationEmail,
} from './auth-verification.helper';
import {
  buildCompanySlug,
  fetchGoogleUserInfo,
  normalizeAccountStatus,
  normalizeWebsiteUrl,
  sendEmployerPendingEmailHelper,
  truncateAuthText,
} from './auth.helper';
import type { AcceptTeamInviteDto } from './dto/accept-team-invite.dto';
import {
  acceptTeamInviteHelper,
  previewTeamInviteHelper,
} from './team-invite.helper';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { GoogleAuthDto } from './dto/google-auth.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterCandidateDto } from './dto/register-candidate.dto';
import { RegisterEmployerDto } from './dto/register-employer.dto';
import type {
  RequestEmployerOtpDto,
  ResendRegistrationOtpDto,
  VerifyCandidateOtpDto,
  VerifyEmployerOtpDto,
} from './dto/register-otp.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ResendVerificationDto, VerifyEmailDto } from './dto/verify-email.dto';

function isUniqueConstraintError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    (err as { code?: string }).code === 'P2002'
  );
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  constructor(
    private readonly prisma: PrismaService,
    private jwtService: JwtService,
    private readonly mailerService: MailerService,
    @Optional() private readonly auditLog?: AuditLogService,
  ) {}

  private async findExistingAccountByEmailOrCanonical(
    email: string,
    canonicalEmail: string,
    client: PrismaService | Prisma.TransactionClient = this.prisma,
  ) {
    const orClauses: Array<{ email?: string; canonicalEmail?: string }> = [
      { email },
      { canonicalEmail },
    ];
    if (canonicalEmail !== email) {
      orClauses.push({ email: canonicalEmail });
    }
    return client.taiKhoan.findFirst({
      where: { OR: orClauses },
    });
  }

  async googleRegister(dto: GoogleAuthDto) {
    const googlePayload = await fetchGoogleUserInfo(dto.accessToken);
    const email = normalizeRegistrationEmail(googlePayload.email);
    const canonicalEmail = toCanonicalEmail(email);
    const name = googlePayload.name || 'Ứng viên Google';
    const picture = googlePayload.picture || null;
    const googleId = googlePayload.sub;

    let newUser;
    try {
      newUser = await this.prisma.$transaction(
        async (tx) => {
          const existingUser = await this.findExistingAccountByEmailOrCanonical(
            email,
            canonicalEmail,
            tx,
          );
          if (existingUser) {
            throw new BadRequestException(
              'Email này đã được đăng ký trên hệ thống. Vui lòng bấm Đăng nhập!',
            );
          }

          const account = await tx.taiKhoan.create({
            data: {
              email,
              canonicalEmail,
              tenNguoiDung: name,
              matKhau: '',
              googleId,
              provider: 'GOOGLE',
              vaiTro: 'UNGVIEN',
              trangThai: 'HOATDONG',
              emailVerifiedAt: new Date(),
            },
          });
          await tx.ungVien.create({
            data: {
              maTaiKhoan: account.maTaiKhoan,
              tenUngVien: name,
              avatarUrl: picture,
              chuyenMon: 'Chưa cập nhật',
              cvUrl: '',
            },
          });
          return account;
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        throw new BadRequestException(
          'Email này đã được đăng ký trên hệ thống. Vui lòng bấm Đăng nhập!',
        );
      }
      throw err;
    }

    const payload = {
      sub: newUser.maTaiKhoan,
      role: newUser.vaiTro,
      status: normalizeAccountStatus(newUser.trangThai),
      name: newUser.tenNguoiDung,
      email,
    };

    void this.auditLog?.record({
      action: 'REGISTER_CANDIDATE',
      module: 'AUTH',
      entityType: 'ACCOUNT',
      entityId: newUser.maTaiKhoan,
      actorId: newUser.maTaiKhoan,
      actorEmail: email,
      actorRole: newUser.vaiTro,
      summary: `Ứng viên đăng ký tài khoản Google: ${email}.`,
    });

    return {
      access_token: await this.jwtService.signAsync(payload),
      user: {
        id: newUser.maTaiKhoan,
        sub: newUser.maTaiKhoan,
        email,
        name: newUser.tenNguoiDung,
        role: newUser.vaiTro,
        status: newUser.trangThai,
      },
    };
  }

  async googleLogin(dto: GoogleAuthDto) {
    const googlePayload = await fetchGoogleUserInfo(dto.accessToken);
    const email = normalizeRegistrationEmail(googlePayload.email);
    const googleId = googlePayload.sub;

    let user = await this.prisma.taiKhoan.findUnique({ where: { email } });
    if (!user) {
      throw new UnauthorizedException(
        'Tài khoản Google này chưa đăng ký. Vui lòng bấm Đăng ký trước!',
      );
    }

    if (user.deletedAt || user.trangThai === 'KHOA') {
      throw new UnauthorizedException('Tài khoản của bạn đã bị khóa!');
    }
    if (user.vaiTro !== 'UNGVIEN') {
      throw new UnauthorizedException(
        'Đăng nhập bằng Google chỉ dành cho tài khoản Ứng viên. Vui lòng sử dụng cổng đăng nhập đúng vai trò!',
      );
    }

    if (!user.googleId) {
      user = await this.prisma.taiKhoan.update({
        where: { maTaiKhoan: user.maTaiKhoan },
        data: user.matKhau ? { googleId } : { googleId, provider: 'GOOGLE' },
      });
    }
    if (user.trangThai === 'CHUAKICHHOAT') {
      user = await this.prisma.taiKhoan.update({
        where: { maTaiKhoan: user.maTaiKhoan },
        data: { trangThai: 'HOATDONG', emailVerifiedAt: new Date() },
      });
    }

    const payload = {
      sub: user.maTaiKhoan,
      role: user.vaiTro,
      status: normalizeAccountStatus(user.trangThai),
      name: user.tenNguoiDung,
      email,
    };

    void this.auditLog?.record({
      action: 'LOGIN_SUCCESS',
      module: 'AUTH',
      entityType: 'ACCOUNT',
      entityId: user.maTaiKhoan,
      actorId: user.maTaiKhoan,
      actorEmail: email,
      actorRole: user.vaiTro,
      summary: `Ứng viên đăng nhập Google thành công: ${email}.`,
    });

    return {
      access_token: await this.jwtService.signAsync(payload),
      user: {
        id: user.maTaiKhoan,
        sub: user.maTaiKhoan,
        email,
        name: user.tenNguoiDung,
        role: user.vaiTro,
        status: user.trangThai,
      },
    };
  }

  async login(loginDto: LoginDto) {
    const normalizedEmail = loginDto.email.trim().slice(0, 100);
    const user = await this.prisma.taiKhoan.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      throw fieldUnauthorized({
        email: 'Email chưa tồn tại. Vui lòng đăng ký tài khoản!',
      });
    }
    if (!user.matKhau) {
      throw fieldBadRequest({
        email: 'Mail này đã được dùng để đăng ký bằng google',
      });
    }

    assertAccountNotLocked(user.lockedUntil);

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.matKhau,
    );
    if (!isPasswordValid) {
      const lockoutExpired = Boolean(
        user.lockedUntil && user.lockedUntil.getTime() <= Date.now(),
      );
      const updatedAttempts = await this.prisma.taiKhoan.update({
        where: { maTaiKhoan: user.maTaiKhoan },
        data: lockoutExpired
          ? { failedLoginAttempts: 1, lockedUntil: null }
          : { failedLoginAttempts: { increment: 1 } },
        select: { failedLoginAttempts: true },
      });
      const nextAttempts = updatedAttempts.failedLoginAttempts;

      if (nextAttempts >= MAX_FAILED_LOGIN_ATTEMPTS) {
        const lockedUntil = new Date(Date.now() + LOGIN_LOCKOUT_DURATION_MS);
        await this.prisma.taiKhoan.update({
          where: { maTaiKhoan: user.maTaiKhoan },
          data: { lockedUntil },
        });
        void this.auditLog?.record({
          action: 'ACCOUNT_LOCKED',
          module: 'AUTH',
          entityType: 'ACCOUNT',
          entityId: user.maTaiKhoan,
          actorId: user.maTaiKhoan,
          actorEmail: user.email,
          actorRole: user.vaiTro,
          status: 'FAILED',
          severity: 'CRITICAL',
          summary: `Khóa tạm thời 3 phút tài khoản ${user.email} do nhập sai mật khẩu ${nextAttempts} lần.`,
        });
        const retryAfterSeconds = Math.ceil(LOGIN_LOCKOUT_DURATION_MS / 1000);
        throw new HttpException(
          {
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            code: 'ACCOUNT_LOCKED',
            retryAfterSeconds,
            message:
              'Bạn đã nhập sai mật khẩu quá 5 lần. Tài khoản tạm khóa đăng nhập trong 3 phút. Vui lòng thử lại sau hoặc dùng Quên mật khẩu.',
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      void this.auditLog?.record({
        action: 'LOGIN_FAILED',
        module: 'AUTH',
        entityType: 'ACCOUNT',
        entityId: user.maTaiKhoan,
        actorId: user.maTaiKhoan,
        actorEmail: user.email,
        actorRole: user.vaiTro,
        status: 'FAILED',
        severity: 'WARN',
        summary: `Đăng nhập thất bại cho ${user.email} (sai mật khẩu lần ${nextAttempts}).`,
      });

      const remaining = MAX_FAILED_LOGIN_ATTEMPTS - nextAttempts;
      if (remaining <= WARN_REMAINING_THRESHOLD) {
        throw fieldUnauthorized({
          password: `Mật khẩu không chính xác! Bạn còn ${remaining} lần thử trước khi tài khoản bị tạm khóa 3 phút.`,
        });
      }
      throw fieldUnauthorized({ password: 'Mật khẩu không chính xác!' });
    }

    if (loginDto.expectedRole && user.vaiTro !== loginDto.expectedRole) {
      const roleMessages: Record<'UNGVIEN' | 'NHATUYENDUNG' | 'ADMIN', string> =
        {
          UNGVIEN:
            'Tài khoản này không phải Ứng viên. Vui lòng đăng nhập tại cổng Nhà tuyển dụng hoặc Quản trị viên!',
          NHATUYENDUNG:
            'Tài khoản này không có quyền truy cập cổng Nhà tuyển dụng!',
          ADMIN:
            'Tài khoản này không có quyền truy cập cổng Quản trị viên (ADMIN)!',
        };
      throw new UnauthorizedException(roleMessages[loginDto.expectedRole]);
    }

    const normalizedStatus = normalizeAccountStatus(user.trangThai);
    if (user.deletedAt || normalizedStatus === 'KHOA') {
      throw new UnauthorizedException(
        'Tài khoản của bạn đã bị khóa do vi phạm chính sách hệ thống.',
      );
    }
    if (normalizedStatus === 'CHUAKICHHOAT' && user.vaiTro === 'UNGVIEN') {
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'EMAIL_NOT_VERIFIED',
        email: user.email,
        message:
          'Tài khoản của bạn chưa xác nhận email. Vui lòng kiểm tra hộp thư hoặc bấm gửi lại email xác nhận.',
      });
    }
    if (normalizedStatus === 'CHUAKICHHOAT' && user.vaiTro !== 'NHATUYENDUNG') {
      throw new UnauthorizedException(
        'Tài khoản của bạn chưa được kích hoạt. Vui lòng liên hệ quản trị viên!',
      );
    }

    if ((user.failedLoginAttempts ?? 0) > 0 || user.lockedUntil) {
      await this.prisma.taiKhoan.update({
        where: { maTaiKhoan: user.maTaiKhoan },
        data: { failedLoginAttempts: 0, lockedUntil: null },
      });
    }

    const payload = {
      sub: user.maTaiKhoan,
      role: user.vaiTro,
      status: normalizedStatus,
      name: user.tenNguoiDung,
      email: user.email,
    };

    void this.auditLog?.record({
      action: 'LOGIN_SUCCESS',
      module: 'AUTH',
      entityType: 'ACCOUNT',
      entityId: user.maTaiKhoan,
      actorId: user.maTaiKhoan,
      actorEmail: user.email,
      actorRole: user.vaiTro,
      summary: `Tài khoản ${user.email} (${user.vaiTro}) đăng nhập thành công.`,
    });

    return {
      access_token: await this.jwtService.signAsync(payload),
      user: {
        id: user.maTaiKhoan,
        sub: user.maTaiKhoan,
        email: user.email,
        name: user.tenNguoiDung,
        role: user.vaiTro,
        status: normalizedStatus,
      },
    };
  }

  async registerCandidate(signupDto: RegisterCandidateDto) {
    await assertRegistrationEmailAllowed({
      email: signupDto.email,
      websiteTrap: signupDto.websiteTrap,
      logger: this.logger,
    });

    const email = normalizeRegistrationEmail(signupDto.email);
    const canonicalEmail = toCanonicalEmail(email);
    const name = (signupDto.name || signupDto.hoTen || '').trim().slice(0, 100);

    const existingUser = await this.findExistingAccountByEmailOrCanonical(
      email,
      canonicalEmail,
    );
    if (existingUser) {
      if (
        existingUser.vaiTro === 'UNGVIEN' &&
        !existingUser.deletedAt &&
        normalizeAccountStatus(existingUser.trangThai) === 'CHUAKICHHOAT'
      ) {
        throw new BadRequestException({
          statusCode: 400,
          code: 'EMAIL_NOT_VERIFIED',
          email: existingUser.email,
          message:
            'Email này đã được đăng ký nhưng chưa xác nhận. Vui lòng kiểm tra hộp thư hoặc bấm gửi lại email xác nhận bên dưới.',
        });
      }
      throw fieldBadRequest({
        email: 'Email này (hoặc bí danh Gmail tương ứng) đã được sử dụng!',
      });
    }

    const passwordHash = await bcrypt.hash(signupDto.password, 10);
    const payloadJson = JSON.stringify({
      name,
      passwordHash,
      acceptedPrivacyPolicy: signupDto.acceptedPrivacyPolicy !== false,
    });

    const { cooldownSeconds, expiresInSeconds, mailSent } =
      await upsertAndSendRegistrationOtp({
        prisma: this.prisma,
        mailerService: this.mailerService,
        logger: this.logger,
        email,
        canonicalEmail,
        role: 'UNGVIEN',
        displayName: name || email,
        payloadJson,
        enforceCooldown: false,
      });

    return {
      requiresEmailVerification: true,
      otpMode: true,
      email,
      cooldownSeconds,
      expiresInSeconds,
      message: mailSent
        ? 'Mã xác thực OTP 6 chữ số đã được gửi tới email của bạn. Vui lòng nhập mã để hoàn tất đăng ký.'
        : 'Hệ thống tạm thời chưa gửi được email OTP, vui lòng bấm "Gửi lại mã" sau ít giây.',
    };
  }

  async verifyCandidateOtp(dto: VerifyCandidateOtpDto) {
    const email = normalizeRegistrationEmail(dto.email);
    const canonicalEmail = toCanonicalEmail(email);
    const pending = await verifyPendingRegistrationOtp({
      prisma: this.prisma,
      canonicalEmail,
      role: 'UNGVIEN',
      otp: dto.otp,
    });

    let parsedPayload: {
      name?: string;
      passwordHash?: string;
      acceptedPrivacyPolicy?: boolean;
    };
    try {
      parsedPayload = JSON.parse(pending.payloadJson) as {
        name?: string;
        passwordHash?: string;
        acceptedPrivacyPolicy?: boolean;
      };
    } catch {
      throw new BadRequestException(
        'Dữ liệu đăng ký tạm không hợp lệ. Vui lòng đăng ký lại.',
      );
    }

    if (!parsedPayload.passwordHash) {
      throw new BadRequestException(
        'Dữ liệu đăng ký tạm không hợp lệ. Vui lòng đăng ký lại.',
      );
    }

    const now = new Date();
    const displayName = (parsedPayload.name || pending.email)
      .trim()
      .slice(0, 100);

    let newUser;
    try {
      newUser = await this.prisma.$transaction(
        async (tx) => {
          const duplicate = await this.findExistingAccountByEmailOrCanonical(
            pending.email,
            canonicalEmail,
            tx,
          );
          if (duplicate) {
            throw fieldBadRequest({
              email: 'Email này (hoặc bí danh Gmail tương ứng) đã được sử dụng!',
            });
          }

          const account = await tx.taiKhoan.create({
            data: {
              email: pending.email,
              canonicalEmail,
              matKhau: parsedPayload.passwordHash,
              tenNguoiDung: displayName,
              vaiTro: 'UNGVIEN',
              trangThai: 'HOATDONG',
              emailVerifiedAt: now,
              privacyConsentAt:
                parsedPayload.acceptedPrivacyPolicy === false ? null : now,
            },
          });
          await tx.ungVien.create({
            data: {
              maTaiKhoan: account.maTaiKhoan,
              tenUngVien: displayName,
              chuyenMon: 'Chưa cập nhật',
              cvUrl: '',
            },
          });
          await tx.pendingRegistration.deleteMany({
            where: { maPending: pending.maPending },
          });
          return account;
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        throw fieldBadRequest({
          email: 'Email này (hoặc bí danh Gmail tương ứng) đã được sử dụng!',
        });
      }
      throw err;
    }

    const payload = {
      sub: newUser.maTaiKhoan,
      role: newUser.vaiTro,
      status: normalizeAccountStatus(newUser.trangThai),
      name: newUser.tenNguoiDung,
      email: newUser.email,
    };

    void this.auditLog?.record({
      action: 'REGISTER_CANDIDATE',
      module: 'AUTH',
      entityType: 'ACCOUNT',
      entityId: newUser.maTaiKhoan,
      actorId: newUser.maTaiKhoan,
      actorEmail: newUser.email,
      actorRole: 'UNGVIEN',
      summary: `Ứng viên mới đăng ký & xác thực OTP thành công: ${newUser.email}.`,
    });

    return {
      access_token: await this.jwtService.signAsync(payload),
      user: {
        id: newUser.maTaiKhoan,
        sub: newUser.maTaiKhoan,
        email: newUser.email,
        name: newUser.tenNguoiDung,
        role: newUser.vaiTro,
        status: normalizeAccountStatus(newUser.trangThai),
      },
    };
  }

  async resendRegistrationOtp(dto: ResendRegistrationOtpDto) {
    const email = normalizeRegistrationEmail(dto.email);
    const canonicalEmail = toCanonicalEmail(email);
    const role = dto.role as PendingRole;

    const pending = await this.prisma.pendingRegistration.findUnique({
      where: { canonicalEmail_vaiTro: { canonicalEmail, vaiTro: role } },
    });

    if (!pending) {
      throw new BadRequestException(
        'Phiên xác thực đã hết hạn hoặc không tồn tại. Vui lòng điền lại thông tin đăng ký.',
      );
    }

    let displayName = pending.email;
    try {
      const parsed = JSON.parse(pending.payloadJson) as {
        name?: string;
        employerName?: string;
      };
      displayName =
        parsed.name?.trim() || parsed.employerName?.trim() || pending.email;
    } catch {
      displayName = pending.email;
    }

    const { cooldownSeconds, expiresInSeconds, mailSent } =
      await upsertAndSendRegistrationOtp({
        prisma: this.prisma,
        mailerService: this.mailerService,
        logger: this.logger,
        email: pending.email,
        canonicalEmail,
        role,
        displayName,
        payloadJson: pending.payloadJson,
        enforceCooldown: true,
      });

    return {
      message: mailSent
        ? 'Đã gửi lại mã OTP mới! Vui lòng kiểm tra hộp thư đến (hoặc mục Spam).'
        : 'Hệ thống tạm thời chưa gửi được email OTP, vui lòng thử lại.',
      cooldownSeconds,
      expiresInSeconds: expiresInSeconds ?? OTP_EXPIRES_IN_SECONDS,
    };
  }

  async requestEmployerOtp(dto: RequestEmployerOtpDto) {
    await assertRegistrationEmailAllowed({
      email: dto.email,
      websiteTrap: dto.websiteTrap,
      logger: this.logger,
    });

    const email = normalizeRegistrationEmail(dto.email);
    const canonicalEmail = toCanonicalEmail(email);
    const existingUser = await this.findExistingAccountByEmailOrCanonical(
      email,
      canonicalEmail,
    );
    if (existingUser) {
      throw fieldBadRequest({
        email:
          'Email này (hoặc bí danh Gmail tương ứng) đã được sử dụng trên hệ thống!',
      });
    }

    const employerName = dto.employerName.trim().slice(0, 100);
    const { cooldownSeconds, expiresInSeconds, mailSent } =
      await upsertAndSendRegistrationOtp({
        prisma: this.prisma,
        mailerService: this.mailerService,
        logger: this.logger,
        email,
        canonicalEmail,
        role: 'NHATUYENDUNG',
        displayName: employerName || email,
        payloadJson: JSON.stringify({ employerName }),
        enforceCooldown: false,
      });

    return {
      message: mailSent
        ? 'Mã xác thực OTP 6 chữ số đã được gửi tới email của bạn.'
        : 'Hệ thống tạm thời chưa gửi được email OTP, vui lòng bấm "Gửi lại mã".',
      email,
      cooldownSeconds,
      expiresInSeconds,
    };
  }

  async verifyEmployerOtp(dto: VerifyEmployerOtpDto) {
    const email = normalizeRegistrationEmail(dto.email);
    const canonicalEmail = toCanonicalEmail(email);
    const pending = await verifyPendingRegistrationOtp({
      prisma: this.prisma,
      canonicalEmail,
      role: 'NHATUYENDUNG',
      otp: dto.otp,
    });

    await this.prisma.pendingRegistration.update({
      where: { maPending: pending.maPending },
      data: { verifiedAt: new Date() },
    });

    const verifiedEmailToken = await this.jwtService.signAsync(
      {
        purpose: 'EMPLOYER_REGISTER',
        email: pending.email,
        canonicalEmail,
      },
      { expiresIn: EMPLOYER_VERIFIED_TOKEN_TTL_SECONDS },
    );

    return {
      message:
        'Xác thực email thành công! Vui lòng tiếp tục hoàn tất hồ sơ doanh nghiệp.',
      email: pending.email,
      verifiedEmailToken,
      expiresInSeconds: EMPLOYER_VERIFIED_TOKEN_TTL_SECONDS,
    };
  }

  async assertVerifiedEmployerEmailToken(
    token?: string,
    expectedEmail?: string,
  ): Promise<{ email: string; canonicalEmail: string }> {
    const trimmed = token?.trim();
    if (!trimmed) {
      throw new BadRequestException(
        'Vui lòng xác thực email bằng mã OTP trước khi tiếp tục.',
      );
    }

    let payload: {
      purpose?: string;
      email?: string;
      canonicalEmail?: string;
    };
    try {
      payload = await this.jwtService.verifyAsync<{
        purpose?: string;
        email?: string;
        canonicalEmail?: string;
      }>(trimmed);
    } catch {
      throw new BadRequestException(
        'Phiên xác thực email đã hết hạn hoặc không hợp lệ. Vui lòng xác thực lại mã OTP.',
      );
    }

    if (
      payload?.purpose !== 'EMPLOYER_REGISTER' ||
      !payload.email ||
      !payload.canonicalEmail
    ) {
      throw new BadRequestException(
        'Mã xác thực email không hợp lệ. Vui lòng xác thực lại mã OTP.',
      );
    }

    if (expectedEmail) {
      const expectedCanonical = toCanonicalEmail(
        normalizeRegistrationEmail(expectedEmail),
      );
      if (expectedCanonical !== payload.canonicalEmail) {
        throw fieldBadRequest({
          email:
            'Email đăng ký không khớp với email đã xác thực OTP. Vui lòng xác thực lại.',
        });
      }
    }

    return { email: payload.email, canonicalEmail: payload.canonicalEmail };
  }

  async verifyEmail(dto: VerifyEmailDto) {
    return confirmCandidateEmailVerification(this.prisma, dto.token);
  }

  async resendVerificationEmail(dto: ResendVerificationDto) {
    const email = normalizeRegistrationEmail(dto.email);
    const account = await this.prisma.taiKhoan.findUnique({
      where: { email },
      select: {
        maTaiKhoan: true,
        email: true,
        tenNguoiDung: true,
        vaiTro: true,
        trangThai: true,
        emailVerifiedAt: true,
        deletedAt: true,
      },
    });

    const isEligibleCandidate =
      account?.vaiTro === 'UNGVIEN' &&
      normalizeAccountStatus(account.trangThai) === 'CHUAKICHHOAT';
    const isEligibleEmployer =
      account?.vaiTro === 'NHATUYENDUNG' &&
      !account.emailVerifiedAt &&
      normalizeAccountStatus(account.trangThai) !== 'KHOA';

    if (!account || account.deletedAt || (!isEligibleCandidate && !isEligibleEmployer)) {
      return {
        message:
          'Nếu email này đang chờ xác nhận trên hệ thống, liên kết xác nhận mới đã được gửi tới hộp thư của bạn.',
        cooldownSeconds: EMAIL_VERIFICATION_COOLDOWN_SECONDS,
      };
    }

    const { cooldownSeconds } = await issueAndSendVerificationEmail({
      prisma: this.prisma,
      mailerService: this.mailerService,
      logger: this.logger,
      maTaiKhoan: account.maTaiKhoan,
      email: account.email,
      displayName: account.tenNguoiDung || account.email,
      enforceCooldown: true,
      isEmployer: account.vaiTro === 'NHATUYENDUNG',
    });

    return {
      message:
        'Đã gửi lại email xác nhận! Vui lòng kiểm tra hộp thư đến (hoặc mục Spam).',
      cooldownSeconds,
    };
  }

  async registerEmployer(signupDto: RegisterEmployerDto) {
    assertRegistrationNotSpam({
      email: signupDto.email,
      websiteTrap: signupDto.websiteTrap,
    });
    const email = normalizeRegistrationEmail(signupDto.email);
    const canonicalEmail = toCanonicalEmail(email);
    await this.assertVerifiedEmployerEmailToken(
      signupDto.verifiedEmailToken,
      email,
    );

    const name = signupDto.employerName.trim().slice(0, 100);
    const phone = signupDto.phone?.trim().slice(0, 20) || null;
    const title = signupDto.title?.trim().slice(0, 100) || null;
    const companyName = signupDto.companyName
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 150);
    const location = signupDto.location?.trim().slice(0, 100) || null;
    const address = signupDto.address?.trim().slice(0, 255) || null;
    const website = normalizeWebsiteUrl(signupDto.website);
    const companyModel = signupDto.companyModel?.trim().slice(0, 100) || null;
    const companySize = signupDto.companySize?.trim().slice(0, 100) || null;
    const taxCode = signupDto.taxCode.trim().slice(0, 20);
    const businessLicenseUrl = signupDto.businessLicenseUrl.trim().slice(0, 255);

    if (!companyName) {
      throw fieldBadRequest({
        companyName: 'Vui lòng nhập tên công ty của bạn!',
      });
    }

    const hashedPassword = await bcrypt.hash(signupDto.password, 10);
    const now = new Date();
    let created;
    try {
      created = await this.prisma.$transaction(
        async (tx) => {
          const existingUser = await this.findExistingAccountByEmailOrCanonical(
            email,
            canonicalEmail,
            tx,
          );
          if (existingUser) {
            throw fieldBadRequest({
              email:
                'Email này (hoặc bí danh Gmail tương ứng) đã được sử dụng trên hệ thống!',
            });
          }

          const existingCompany = await tx.congTy.findFirst({
            where: {
              deletedAt: null,
              OR: [{ tenCongTy: companyName }, { maSoThue: taxCode }],
            },
            select: { maCongTy: true, maSoThue: true },
          });
          if (existingCompany) {
            throw fieldBadRequest(
              existingCompany.maSoThue === taxCode
                ? {
                    taxCode:
                      'Mã số thuế này đã được đăng ký bởi một doanh nghiệp trên ViecNgon.',
                  }
                : {
                    companyName: `Doanh nghiệp này đã có tài khoản trên ViecNgon. Để cấp thêm tài khoản HR cho công ty, vui lòng liên hệ quản trị viên ViecNgon (${BRAND_CONSTANTS.SUPPORT_EMAIL}).`,
                  },
            );
          }

          const account = await tx.taiKhoan.create({
            data: {
              email,
              canonicalEmail,
              matKhau: hashedPassword,
              tenNguoiDung: name,
              sdt: phone,
              vaiTro: 'NHATUYENDUNG',
              trangThai: 'CHUAKICHHOAT',
              emailVerifiedAt: now,
              privacyConsentAt:
                signupDto.acceptedPrivacyPolicy === false ? null : now,
            },
          });

          let slug = buildCompanySlug(companyName);
          const slugCollision = await tx.congTy.findUnique({
            where: { slug },
            select: { maCongTy: true },
          });
          if (slugCollision) {
            slug = `${slug.slice(0, 188)}-${randomBytes(3).toString('hex')}`;
          }
          const newCompany = await tx.congTy.create({
            data: {
              tenCongTy: companyName,
              slug,
              thanhPho: location,
              diaChi: address,
              website,
              moHinhCongTy: companyModel,
              quyMo: companySize,
              maSoThue: taxCode,
              giayPhepKdUrl: businessLicenseUrl,
              trangThaiXacThuc: 'CHO_XAC_THUC',
            },
          });
          const targetCompanyId = newCompany.maCongTy;
          const resolvedCompanyName = newCompany.tenCongTy;
          const resolvedCompanySlug = newCompany.slug;
          if (location) {
            await tx.chiNhanh.create({
              data: {
                maCongTy: targetCompanyId,
                thanhPho: location,
                diaChi: address || location,
              },
            });
          }

          await tx.nhaTuyenDung.create({
            data: {
              maTaiKhoan: account.maTaiKhoan,
              maCongTy: targetCompanyId,
              hoTen: name,
              chucVu: title,
              soDienThoai: phone,
              vaiTroTrongCongTy: 'OWNER',
            },
          });

          const activeAdmins = await tx.taiKhoan.findMany({
            where: { vaiTro: 'ADMIN', trangThai: 'HOATDONG', deletedAt: null },
            select: { maTaiKhoan: true },
          });
          if (activeAdmins.length > 0) {
            const companyLabel = resolvedCompanyName || 'Doanh nghiệp mới';
            const tieuDe = truncateAuthText(
              `Nhà tuyển dụng mới chờ duyệt KYB: ${companyLabel}`,
              255,
            );
            const detailParts = [
              `MST: ${taxCode}`,
              `Người đại diện: ${name}${title ? ` (${title})` : ''}`,
              `Email: ${email}`,
              phone ? `SĐT: ${phone}` : null,
              location ? `Địa điểm: ${location}` : null,
            ]
              .filter(Boolean)
              .join(' • ');
            const noiDung = `Doanh nghiệp ${companyLabel} vừa đăng ký tài khoản Nhà tuyển dụng (${detailParts}) và đã đính kèm GPKD chờ Quản trị viên xác thực tại trang Quản lý người dùng.`;

            await tx.thongBao.createMany({
              data: activeAdmins.map((admin) => ({
                maTaiKhoan: admin.maTaiKhoan,
                tieuDe,
                noiDung,
                trangThai: 'CHUA_DOC',
              })),
            });
          }

          await tx.pendingRegistration.deleteMany({
            where: { canonicalEmail, vaiTro: 'NHATUYENDUNG' },
          });

          return {
            account,
            companyName: resolvedCompanyName,
            companySlug: resolvedCompanySlug,
          };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        throw fieldBadRequest({
          email:
            'Email này (hoặc bí danh Gmail tương ứng) đã được sử dụng trên hệ thống!',
        });
      }
      throw err;
    }

    await sendEmployerPendingEmailHelper(
      this.mailerService,
      this.logger,
      created.account.email,
      created.account.tenNguoiDung,
      created.companyName,
    );

    const normalizedStatus = normalizeAccountStatus(created.account.trangThai);
    const payload = {
      sub: created.account.maTaiKhoan,
      role: created.account.vaiTro,
      status: normalizedStatus,
      name: created.account.tenNguoiDung,
      email: created.account.email,
    };

    void this.auditLog?.record({
      action: 'REGISTER_EMPLOYER',
      module: 'AUTH',
      entityType: 'ACCOUNT',
      entityId: created.account.maTaiKhoan,
      actorId: created.account.maTaiKhoan,
      actorEmail: created.account.email,
      actorRole: 'NHATUYENDUNG',
      summary: `Nhà tuyển dụng mới đăng ký (${created.account.email}) cho công ty "${created.companyName}".`,
    });

    return {
      access_token: await this.jwtService.signAsync(payload),
      pendingApproval: normalizedStatus === 'CHUAKICHHOAT',
      user: {
        id: created.account.maTaiKhoan,
        sub: created.account.maTaiKhoan,
        email: created.account.email,
        name: created.account.tenNguoiDung,
        role: created.account.vaiTro,
        status: normalizedStatus,
        companyName: created.companyName,
        companySlug: created.companySlug,
      },
    };
  }

  async changePassword(maTaiKhoan: string, dto: ChangePasswordDto) {
    const res = await changeAccountPassword(this.prisma, maTaiKhoan, dto);
    void this.auditLog?.record({
      action: 'CHANGE_PASSWORD',
      module: 'AUTH',
      entityType: 'ACCOUNT',
      entityId: maTaiKhoan,
      actorId: maTaiKhoan,
      summary: 'Người dùng đổi mật khẩu tài khoản.',
    });
    return res;
  }

  async getMeProfile(maTaiKhoan: string) {
    const account = await this.prisma.taiKhoan.findUnique({
      where: { maTaiKhoan },
      select: {
        maTaiKhoan: true,
        email: true,
        tenNguoiDung: true,
        vaiTro: true,
        trangThai: true,
        deletedAt: true,
        ungVien: { select: { avatarUrl: true, tenUngVien: true } },
        nhaTuyenDung: {
          select: {
            hoTen: true,
            vaiTroTrongCongTy: true,
            congTy: { select: { logoUrl: true } },
          },
        },
      },
    });

    if (!account || account.deletedAt) {
      throw new UnauthorizedException(
        'Tài khoản không tồn tại hoặc phiên đăng nhập đã hết hiệu lực.',
      );
    }

    const normalizedStatus = normalizeAccountStatus(account.trangThai);
    if (
      normalizedStatus === 'KHOA' ||
      (normalizedStatus === 'CHUAKICHHOAT' && account.vaiTro !== 'NHATUYENDUNG')
    ) {
      throw new UnauthorizedException(
        'Tài khoản không tồn tại hoặc phiên đăng nhập đã hết hiệu lực.',
      );
    }

    return {
      id: account.maTaiKhoan,
      sub: account.maTaiKhoan,
      email: account.email,
      name:
        account.ungVien?.tenUngVien ||
        account.nhaTuyenDung?.hoTen ||
        account.tenNguoiDung,
      role: account.vaiTro,
      status: normalizedStatus,
      ...(account.nhaTuyenDung
        ? {
            companyRole:
              (account.nhaTuyenDung.vaiTroTrongCongTy ?? '')
                .trim()
                .toUpperCase() === 'OWNER'
                ? 'OWNER'
                : 'RECRUITER',
          }
        : {}),
      avatarUrl:
        account.ungVien?.avatarUrl ??
        account.nhaTuyenDung?.congTy?.logoUrl ??
        undefined,
    };
  }

  async previewEmployerInvite(token: string) {
    return previewTeamInviteHelper(this.prisma, token);
  }

  async acceptEmployerInvite(dto: AcceptTeamInviteDto) {
    return acceptTeamInviteHelper(
      this.prisma,
      this.jwtService,
      this.auditLog,
      dto,
    );
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    return requestPasswordReset(
      this.prisma,
      this.mailerService,
      this.logger,
      dto,
    );
  }

  async assertActiveEmployerAccount(maTaiKhoan: string): Promise<void> {
    const account = await this.prisma.taiKhoan.findUnique({
      where: { maTaiKhoan },
      select: { vaiTro: true, trangThai: true, deletedAt: true },
    });
    if (
      !account ||
      account.deletedAt ||
      account.vaiTro !== 'NHATUYENDUNG' ||
      normalizeAccountStatus(account.trangThai) === 'KHOA'
    ) {
      throw new UnauthorizedException(
        'Tài khoản đã bị khóa hoặc không có quyền thực hiện thao tác này.',
      );
    }
  }

  async resetPassword(dto: ResetPasswordDto) {
    const res = await confirmPasswordReset(this.prisma, dto);
    void this.auditLog?.record({
      action: 'RESET_PASSWORD',
      module: 'AUTH',
      entityType: 'ACCOUNT',
      summary: 'Người dùng đặt lại mật khẩu qua email khôi phục.',
    });
    return res;
  }
}
