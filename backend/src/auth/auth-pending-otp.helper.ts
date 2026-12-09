import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { createHash, randomInt, timingSafeEqual } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { getJwtSecret } from './jwt-secret.util';

export const OTP_TTL_MS = 15 * 60 * 1000;
export const OTP_EXPIRES_IN_SECONDS = 15 * 60;
export const OTP_COOLDOWN_SECONDS = 60;
export const OTP_DAILY_LIMIT = 5;
export const OTP_MAX_ATTEMPTS = 5;
export const EMPLOYER_VERIFIED_TOKEN_TTL_SECONDS = 30 * 60;

export type PendingRole = 'UNGVIEN' | 'NHATUYENDUNG';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function generateNumericOtp(): string {
  return randomInt(100000, 1000000).toString();
}

export function hashOtp(
  canonicalEmail: string,
  role: PendingRole,
  otp: string,
): string {
  return createHash('sha256')
    .update(`${getJwtSecret()}:${role}:${canonicalEmail}:${otp}`)
    .digest('hex');
}

export function verifyOtpHash(
  expectedHash: string,
  canonicalEmail: string,
  role: PendingRole,
  otp: string,
): boolean {
  const actualHash = hashOtp(canonicalEmail, role, otp);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  const actualBuf = Buffer.from(actualHash, 'hex');
  if (expectedBuf.length !== actualBuf.length) return false;
  return timingSafeEqual(expectedBuf, actualBuf);
}

export function buildRegistrationOtpEmailHtml(params: {
  displayName: string;
  otp: string;
  isEmployer?: boolean;
  expiresMinutes: number;
}): string {
  const safeName = escapeHtml(params.displayName);
  const safeOtp = escapeHtml(params.otp);
  const roleLabel = params.isEmployer ? 'Nhà tuyển dụng' : 'Ứng viên';
  return `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a; line-height: 1.6;">
      <div style="background: #0f172a; padding: 18px 24px; border-radius: 12px 12px 0 0;">
        <span style="color: #ffffff; font-size: 20px; font-weight: 800;">ViecNgon</span>
      </div>
      <div style="border: 1px solid #e2e8f0; border-top: none; padding: 24px; border-radius: 0 0 12px 12px; background: #ffffff;">
        <h2 style="margin: 0 0 12px; font-size: 20px; color: #0f172a;">Mã xác thực đăng ký tài khoản</h2>
        <p style="margin: 0 0 12px; color: #334155;">Xin chào <strong>${safeName}</strong>,</p>
        <p style="margin: 0 0 18px; color: #334155;">
          Vui lòng nhập mã OTP 6 chữ số bên dưới để xác thực email đăng ký tài khoản ${roleLabel} trên <strong>ViecNgon</strong>:
        </p>
        <div style="margin: 20px 0; text-align: center; padding: 16px; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 10px;">
          <span style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #2563eb; font-family: monospace;">${safeOtp}</span>
        </div>
        <p style="margin: 0 0 8px; font-size: 13px; color: #64748b;">
          Mã có hiệu lực trong vòng <strong>${params.expiresMinutes} phút</strong> và cho phép nhập tối đa <strong>${OTP_MAX_ATTEMPTS} lần</strong>.
        </p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 18px 0;" />
        <p style="margin: 0; font-size: 12px; color: #94a3b8;">
          Nếu bạn không yêu cầu đăng ký tài khoản ViecNgon, vui lòng bỏ qua email này và không chia sẻ mã cho bất kỳ ai.
        </p>
      </div>
    </div>
  `;
}

export async function upsertAndSendRegistrationOtp(params: {
  prisma: PrismaService;
  mailerService: MailerService;
  logger: Logger;
  email: string;
  canonicalEmail: string;
  role: PendingRole;
  displayName: string;
  payloadJson: string;
  enforceCooldown?: boolean;
}): Promise<{
  cooldownSeconds: number;
  expiresInSeconds: number;
  mailSent: boolean;
}> {
  const {
    prisma,
    mailerService,
    logger,
    email,
    canonicalEmail,
    role,
    displayName,
    payloadJson,
    enforceCooldown = true,
  } = params;

  const now = new Date();
  const existing = await prisma.pendingRegistration.findUnique({
    where: { canonicalEmail_vaiTro: { canonicalEmail, vaiTro: role } },
  });

  let nextSentCount24h = 1;
  let nextWindowStartAt = now;

  if (existing) {
    const elapsedSeconds = Math.floor(
      (now.getTime() - existing.lastSentAt.getTime()) / 1000,
    );
    if (enforceCooldown && elapsedSeconds < OTP_COOLDOWN_SECONDS) {
      const retryAfterSeconds = OTP_COOLDOWN_SECONDS - elapsedSeconds;
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          code: 'OTP_COOLDOWN',
          retryAfterSeconds,
          message: `Vui lòng đợi ${retryAfterSeconds} giây trước khi gửi lại mã OTP.`,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const within24h =
      now.getTime() - existing.windowStartAt.getTime() < 24 * 60 * 60 * 1000;
    if (within24h) {
      if (existing.sentCount24h >= OTP_DAILY_LIMIT) {
        throw new HttpException(
          {
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            code: 'OTP_DAILY_LIMIT',
            message:
              'Bạn đã đạt giới hạn gửi mã OTP trong 24 giờ cho email này. Vui lòng thử lại sau.',
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      nextSentCount24h = existing.sentCount24h + 1;
      nextWindowStartAt = existing.windowStartAt;
    }
  }

  const rawOtp = generateNumericOtp();
  const otpHash = hashOtp(canonicalEmail, role, rawOtp);
  const expiresAt = new Date(now.getTime() + OTP_TTL_MS);

  await prisma.pendingRegistration.upsert({
    where: { canonicalEmail_vaiTro: { canonicalEmail, vaiTro: role } },
    create: {
      email,
      canonicalEmail,
      vaiTro: role,
      otpHash,
      payloadJson,
      attempts: 0,
      sentCount24h: nextSentCount24h,
      windowStartAt: nextWindowStartAt,
      lastSentAt: now,
      expiresAt,
      verifiedAt: null,
    },
    update: {
      email,
      otpHash,
      payloadJson,
      attempts: 0,
      sentCount24h: nextSentCount24h,
      windowStartAt: nextWindowStartAt,
      lastSentAt: now,
      expiresAt,
      verifiedAt: null,
    },
  });

  let mailSent = false;
  try {
    await mailerService.sendMail({
      to: email,
      subject: `[ViecNgon] Mã xác thực OTP đăng ký (${rawOtp})`,
      html: buildRegistrationOtpEmailHtml({
        displayName,
        otp: rawOtp,
        isEmployer: role === 'NHATUYENDUNG',
        expiresMinutes: Math.round(OTP_EXPIRES_IN_SECONDS / 60),
      }),
    });
    mailSent = true;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown SMTP error';
    logger.warn(`Không thể gửi email OTP tới ${email}: ${msg}`);
  }

  return {
    cooldownSeconds: OTP_COOLDOWN_SECONDS,
    expiresInSeconds: OTP_EXPIRES_IN_SECONDS,
    mailSent,
  };
}

export async function verifyPendingRegistrationOtp(params: {
  prisma: PrismaService;
  canonicalEmail: string;
  role: PendingRole;
  otp: string;
}) {
  const { prisma, canonicalEmail, role, otp } = params;
  const pending = await prisma.pendingRegistration.findUnique({
    where: { canonicalEmail_vaiTro: { canonicalEmail, vaiTro: role } },
  });

  if (!pending) {
    throw new BadRequestException(
      'Phiên xác thực email không tồn tại hoặc đã hết hạn. Vui lòng đăng ký lại.',
    );
  }

  const now = new Date();
  if (pending.expiresAt <= now) {
    throw new BadRequestException(
      'Mã OTP đã hết hạn. Vui lòng bấm "Gửi lại mã" để nhận mã mới.',
    );
  }

  if (pending.attempts >= OTP_MAX_ATTEMPTS) {
    throw new BadRequestException(
      'Bạn đã nhập sai OTP quá 5 lần. Vui lòng bấm "Gửi lại mã" để nhận mã mới.',
    );
  }

  const isMatch = verifyOtpHash(pending.otpHash, canonicalEmail, role, otp.trim());
  if (!isMatch) {
    const nextAttempts = pending.attempts + 1;
    const exhausted = nextAttempts >= OTP_MAX_ATTEMPTS;
    await prisma.pendingRegistration.update({
      where: { maPending: pending.maPending },
      data: {
        attempts: nextAttempts,
        ...(exhausted ? { expiresAt: now } : {}),
      },
    });
    if (exhausted) {
      throw new BadRequestException(
        'Bạn đã nhập sai OTP quá 5 lần. Mã hiện tại đã bị hủy, vui lòng bấm "Gửi lại mã".',
      );
    }
    const remaining = OTP_MAX_ATTEMPTS - nextAttempts;
    throw new BadRequestException(
      `Mã OTP không chính xác. Bạn còn ${remaining} lần thử.`,
    );
  }

  return pending;
}
