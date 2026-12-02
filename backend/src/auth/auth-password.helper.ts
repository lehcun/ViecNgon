import { BadRequestException, Logger, NotFoundException } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { fieldBadRequest } from '../common/exceptions/field-validation.exception';
import { PrismaService } from '../prisma/prisma.service';
import {
  buildGoogleReminderEmailHtml,
  buildResetPasswordEmailHtml,
  getFrontendBaseUrl,
  hashResetToken,
} from './auth.helper';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

export async function changeAccountPassword(
  prisma: PrismaService,
  maTaiKhoan: string,
  dto: ChangePasswordDto,
) {
  const user = await prisma.taiKhoan.findUnique({ where: { maTaiKhoan } });
  if (!user) {
    throw new NotFoundException('Tài khoản không tồn tại trên hệ thống!');
  }
  if (user.provider === 'GOOGLE' || !user.matKhau) {
    throw new BadRequestException(
      'Tài khoản Google không hỗ trợ tính năng đổi mật khẩu!',
    );
  }

  const isPasswordValid = await bcrypt.compare(dto.matKhauCu, user.matKhau);
  if (!isPasswordValid) {
    throw fieldBadRequest({ matKhauCu: 'Mật khẩu hiện tại không chính xác!' });
  }

  const hashedNewPassword = await bcrypt.hash(dto.matKhauMoi, 10);
  await prisma.taiKhoan.update({
    where: { maTaiKhoan },
    data: { matKhau: hashedNewPassword },
  });
  return { message: 'Đổi mật khẩu thành công!' };
}

export async function requestPasswordReset(
  prisma: PrismaService,
  mailerService: MailerService,
  logger: Logger,
  dto: ForgotPasswordDto,
) {
  const genericResponse = {
    message:
      'Nếu email tồn tại trên hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi tới hộp thư của bạn.',
  };

  const emailNormalized = dto.email.trim().toLowerCase();
  const account = await prisma.taiKhoan.findUnique({
    where: { email: emailNormalized },
    select: {
      maTaiKhoan: true,
      email: true,
      tenNguoiDung: true,
      matKhau: true,
      provider: true,
      vaiTro: true,
      trangThai: true,
      deletedAt: true,
    },
  });

  const canReset =
    account !== null &&
    !account.deletedAt &&
    account.trangThai !== 'KHOA' &&
    account.trangThai !== 'CHUAKICHHOAT' &&
    account.vaiTro !== 'ADMIN';

  if (canReset) {
    const frontendUrl = getFrontendBaseUrl();
    const isEmployer =
      account.vaiTro === 'NHATUYENDUNG' || dto.portal === 'employer';
    const displayName = account.tenNguoiDung || account.email;

    if (account.provider === 'GOOGLE' && !account.matKhau) {
      const loginUrl = `${frontendUrl}${account.vaiTro === 'NHATUYENDUNG' ? '/employer/login' : '/login'}`;
      try {
        await mailerService.sendMail({
          to: account.email,
          subject: '[ViecNgon] Hướng dẫn đăng nhập tài khoản Google',
          html: buildGoogleReminderEmailHtml({ displayName, loginUrl }),
        });
      } catch (error) {
        logger.error('Không thể gửi email nhắc đăng nhập Google', error);
      }
    } else {
      const rawToken = randomBytes(32).toString('hex');
      const tokenHash = hashResetToken(rawToken);
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

      await prisma.$transaction(async (tx) => {
        await tx.passwordResetToken.updateMany({
          where: { maTaiKhoan: account.maTaiKhoan, usedAt: null },
          data: { usedAt: new Date() },
        });
        await tx.passwordResetToken.create({
          data: { tokenHash, expiresAt, maTaiKhoan: account.maTaiKhoan },
        });
      });

      const resetPath =
        account.vaiTro === 'NHATUYENDUNG'
          ? '/employer/reset-password'
          : '/reset-password';
      const resetUrl = `${frontendUrl}${resetPath}?token=${encodeURIComponent(rawToken)}`;

      try {
        await mailerService.sendMail({
          to: account.email,
          subject: '[ViecNgon] Đặt lại mật khẩu tài khoản',
          html: buildResetPasswordEmailHtml({
            displayName,
            resetUrl,
            isEmployer,
          }),
        });
      } catch (error) {
        logger.error('Không thể gửi email đặt lại mật khẩu', error);
      }
    }
  }

  return genericResponse;
}

export async function confirmPasswordReset(
  prisma: PrismaService,
  dto: ResetPasswordDto,
) {
  const tokenHash = hashResetToken(dto.token.trim());
  const resetRecord = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: {
      taiKhoan: {
        select: {
          maTaiKhoan: true,
          vaiTro: true,
          trangThai: true,
          deletedAt: true,
        },
      },
    },
  });

  if (
    !resetRecord ||
    resetRecord.usedAt ||
    resetRecord.expiresAt < new Date() ||
    !resetRecord.taiKhoan ||
    resetRecord.taiKhoan.deletedAt ||
    resetRecord.taiKhoan.trangThai === 'KHOA' ||
    resetRecord.taiKhoan.trangThai === 'CHUAKICHHOAT'
  ) {
    throw new BadRequestException(
      'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng gửi lại yêu cầu mới.',
    );
  }

  const hashedPassword = await bcrypt.hash(dto.newPassword, 10);

  await prisma.$transaction(async (tx) => {
    const claimed = await tx.passwordResetToken.updateMany({
      where: { maToken: resetRecord.maToken, usedAt: null },
      data: { usedAt: new Date() },
    });
    if (claimed.count !== 1) {
      throw new BadRequestException(
        'Liên kết đặt lại mật khẩu đã được sử dụng.',
      );
    }
    await tx.taiKhoan.update({
      where: { maTaiKhoan: resetRecord.maTaiKhoan },
      data: {
        matKhau: hashedPassword,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });
  });

  return {
    message:
      'Đặt lại mật khẩu thành công! Bạn có thể đăng nhập bằng mật khẩu mới.',
    role: resetRecord.taiKhoan.vaiTro,
  };
}
