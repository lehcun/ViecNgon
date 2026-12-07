import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { getFrontendBaseUrl, hashResetToken } from './auth.helper';

export const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000; // 24 giờ
export const EMAIL_VERIFICATION_COOLDOWN_SECONDS = 60;
export const EMAIL_VERIFICATION_DAILY_LIMIT = 5;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildVerifyEmailHtml(params: {
  displayName: string;
  verifyUrl: string;
  isEmployer?: boolean;
}): string {
  const safeName = escapeHtml(params.displayName);
  const accountTypeLabel = params.isEmployer ? 'Nhà tuyển dụng' : 'Ứng viên';
  const actionNote = params.isEmployer
    ? 'Vui lòng bấm vào nút bên dưới để xác nhận địa chỉ email công việc của bạn trong lúc chờ Quản trị viên duyệt hồ sơ KYB:'
    : 'Vui lòng bấm vào nút bên dưới để xác nhận địa chỉ email và kích hoạt tài khoản của bạn:';
  return `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a; line-height: 1.6;">
      <div style="background: #0f172a; padding: 20px 28px; border-radius: 12px 12px 0 0;">
        <span style="color: #ffffff; font-size: 20px; font-weight: 800; letter-spacing: -0.3px;">ViecNgon</span>
      </div>
      <div style="border: 1px solid #e2e8f0; border-top: none; padding: 28px; border-radius: 0 0 12px 12px; background: #ffffff;">
        <h2 style="margin: 0 0 12px; font-size: 20px; color: #0f172a;">Xác nhận địa chỉ email của bạn</h2>
        <p style="margin: 0 0 14px; color: #334155;">Xin chào <strong>${safeName}</strong>,</p>
        <p style="margin: 0 0 20px; color: #334155;">
          Cảm ơn bạn đã đăng ký tài khoản ${accountTypeLabel} trên <strong>ViecNgon</strong>.
          ${actionNote}
        </p>
        <div style="margin: 24px 0;">
          <a href="${params.verifyUrl}"
             style="display: inline-block; background: #2563eb; color: #ffffff; text-decoration: none; font-weight: 700; padding: 12px 24px; border-radius: 8px; font-size: 14px;">
            Xác nhận email ngay
          </a>
        </div>
        <p style="margin: 0 0 8px; font-size: 13px; color: #64748b;">
          Liên kết này có hiệu lực trong vòng <strong>24 giờ</strong> và chỉ sử dụng được một lần.
        </p>
        <p style="margin: 0 0 16px; font-size: 12px; color: #64748b; word-break: break-all;">
          Nếu nút trên không hoạt động, hãy sao chép đường dẫn sau vào trình duyệt:<br/>
          <a href="${params.verifyUrl}" style="color: #2563eb;">${params.verifyUrl}</a>
        </p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="margin: 0; font-size: 12px; color: #94a3b8;">
          Nếu bạn không thực hiện đăng ký tài khoản ViecNgon, vui lòng bỏ qua email này.
        </p>
      </div>
    </div>
  `;
}

export async function issueAndSendVerificationEmail(params: {
  prisma: PrismaService;
  mailerService: MailerService;
  logger: Logger;
  maTaiKhoan: string;
  email: string;
  displayName: string;
  enforceCooldown?: boolean;
  isEmployer?: boolean;
}): Promise<{ cooldownSeconds: number; mailSent: boolean }> {
  const {
    prisma,
    mailerService,
    logger,
    maTaiKhoan,
    email,
    displayName,
    enforceCooldown = true,
    isEmployer = false,
  } = params;

  const now = new Date();
  if (enforceCooldown) {
    const latestToken = await prisma.emailVerificationToken.findFirst({
      where: { maTaiKhoan },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });

    if (latestToken) {
      const elapsedSeconds = Math.floor(
        (now.getTime() - latestToken.createdAt.getTime()) / 1000,
      );
      if (elapsedSeconds < EMAIL_VERIFICATION_COOLDOWN_SECONDS) {
        const retryAfterSeconds =
          EMAIL_VERIFICATION_COOLDOWN_SECONDS - elapsedSeconds;
        throw new HttpException(
          {
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            code: 'VERIFICATION_COOLDOWN',
            retryAfterSeconds,
            message: `Vui lòng đợi ${retryAfterSeconds} giây trước khi gửi lại email xác nhận.`,
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }

    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const sentCount24h = await prisma.emailVerificationToken.count({
      where: { maTaiKhoan, createdAt: { gte: last24h } },
    });
    if (sentCount24h >= EMAIL_VERIFICATION_DAILY_LIMIT) {
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          code: 'VERIFICATION_DAILY_LIMIT',
          message:
            'Bạn đã đạt giới hạn gửi email xác nhận trong 24 giờ. Vui lòng thử lại sau hoặc kiểm tra thư mục Spam.',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  const rawToken = randomBytes(32).toString('hex');
  const tokenHash = hashResetToken(rawToken);
  const expiresAt = new Date(now.getTime() + EMAIL_VERIFICATION_TTL_MS);

  await prisma.$transaction(async (tx) => {
    await tx.emailVerificationToken.updateMany({
      where: { maTaiKhoan, usedAt: null },
      data: { usedAt: now },
    });
    await tx.emailVerificationToken.create({
      data: {
        tokenHash,
        expiresAt,
        maTaiKhoan,
      },
    });
  });

  const verifyUrl = `${getFrontendBaseUrl()}/verify-email?token=${encodeURIComponent(rawToken)}`;
  let mailSent = false;

  try {
    await mailerService.sendMail({
      to: email,
      subject: '[ViecNgon] Xác nhận địa chỉ email tài khoản của bạn',
      html: buildVerifyEmailHtml({ displayName, verifyUrl, isEmployer }),
    });
    mailSent = true;
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown SMTP error';
    logger.warn(`Không thể gửi email xác nhận tới ${email}: ${msg}`);
  }

  return {
    cooldownSeconds: EMAIL_VERIFICATION_COOLDOWN_SECONDS,
    mailSent,
  };
}

export async function confirmCandidateEmailVerification(
  prisma: PrismaService,
  rawToken: string,
): Promise<{ message: string; email: string }> {
  const trimmed = rawToken.trim();
  if (!trimmed) {
    throw new BadRequestException('Liên kết xác nhận email không hợp lệ.');
  }

  const tokenHash = hashResetToken(trimmed);
  const record = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash },
    include: {
      taiKhoan: {
        select: {
          maTaiKhoan: true,
          email: true,
          vaiTro: true,
          trangThai: true,
          emailVerifiedAt: true,
          deletedAt: true,
        },
      },
    },
  });

  if (
    !record ||
    !record.taiKhoan ||
    record.taiKhoan.deletedAt ||
    record.taiKhoan.trangThai === 'KHOA'
  ) {
    throw new BadRequestException(
      'Liên kết xác nhận email không hợp lệ. Vui lòng yêu cầu gửi lại email mới.',
    );
  }

  const isEmployer = record.taiKhoan.vaiTro === 'NHATUYENDUNG';

  if (
    record.taiKhoan.emailVerifiedAt ||
    (!isEmployer && record.taiKhoan.trangThai === 'HOATDONG')
  ) {
    return {
      message: isEmployer
        ? 'Email doanh nghiệp của bạn đã được xác nhận trước đó.'
        : 'Email của bạn đã được xác nhận trước đó. Bạn có thể đăng nhập ngay.',
      email: record.taiKhoan.email,
    };
  }

  if (record.usedAt || record.expiresAt < new Date()) {
    throw new BadRequestException(
      'Liên kết xác nhận email đã hết hạn hoặc đã được sử dụng. Vui lòng yêu cầu gửi lại email mới.',
    );
  }

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    const claimed = await tx.emailVerificationToken.updateMany({
      where: { maToken: record.maToken, usedAt: null },
      data: { usedAt: now },
    });
    if (claimed.count !== 1) {
      throw new BadRequestException('Liên kết xác nhận email đã được sử dụng.');
    }
    await tx.taiKhoan.update({
      where: { maTaiKhoan: record.maTaiKhoan },
      data: {
        // NTD vẫn giữ CHUAKICHHOAT cho đến khi Admin duyệt KYB xong
        ...(isEmployer ? {} : { trangThai: 'HOATDONG' }),
        emailVerifiedAt: now,
      },
    });
  });

  return {
    message: isEmployer
      ? 'Xác nhận email thành công! Hồ sơ doanh nghiệp của bạn đang chờ Quản trị viên duyệt KYB.'
      : 'Xác nhận email thành công! Bạn có thể đăng nhập vào ViecNgon ngay bây giờ.',
    email: record.taiKhoan.email,
  };
}
