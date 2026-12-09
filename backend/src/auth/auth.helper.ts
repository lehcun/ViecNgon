import { Logger, UnauthorizedException } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { createHash, randomInt } from 'crypto';
import type express from 'express';
import { BRAND_CONSTANTS } from '../common/constants/brand.constants';

export function getBaseAuthCookieOptions(): express.CookieOptions {
  const isProd = process.env.NODE_ENV === 'production';
  const rawSameSite = process.env.COOKIE_SAME_SITE?.trim().toLowerCase();
  const sameSite: 'lax' | 'strict' | 'none' =
    rawSameSite === 'lax' || rawSameSite === 'strict' || rawSameSite === 'none'
      ? rawSameSite
      : isProd
        ? 'none'
        : 'lax';
  const domain = process.env.COOKIE_DOMAIN?.trim() || undefined;

  return {
    httpOnly: true,
    secure: isProd || sameSite === 'none',
    sameSite,
    path: '/',
    ...(domain ? { domain } : {}),
  };
}

export function getAuthCookieOptions(): express.CookieOptions {
  return {
    ...getBaseAuthCookieOptions(),
    maxAge: 1000 * 60 * 60 * 24 * 7, // 7 ngày
  };
}

export interface GoogleJwtPayload {
  sub: string;
  email: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function normalizeAccountStatus(
  status: string,
): 'HOATDONG' | 'KHOA' | 'CHUAKICHHOAT' {
  if (status === 'HOATDONG' || status === 'KHOA') return status;
  return 'CHUAKICHHOAT';
}

export function truncateAuthText(value: string, maxLength: number): string {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, Math.max(0, maxLength - 1))}…`;
}

export function normalizeWebsiteUrl(raw?: string): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  return withProtocol.slice(0, 100);
}

export function buildCompanySlug(companyName: string): string {
  const base = companyName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  const suffix = `${Date.now().toString().slice(-4)}${randomInt(10, 99)}`;
  return `${(base || 'cong-ty').slice(0, 185)}-${suffix}`;
}

export function hashResetToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

export function getFrontendBaseUrl(): string {
  let url = process.env.FRONTEND_URL || 'http://localhost:3000';
  while (url.endsWith('/')) {
    url = url.slice(0, -1);
  }
  return url;
}

export async function fetchGoogleUserInfo(
  accessToken: string,
): Promise<GoogleJwtPayload> {
  try {
    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      throw new UnauthorizedException(
        'Access Token Google không hợp lệ hoặc đã hết hạn!',
      );
    }
    const payload = (await res.json()) as GoogleJwtPayload;
    if (!payload?.sub || !payload?.email || payload.email_verified === false) {
      throw new UnauthorizedException(
        'Không lấy được thông tin email đã xác thực từ tài khoản Google!',
      );
    }
    return payload;
  } catch (err) {
    if (err instanceof UnauthorizedException) {
      throw err;
    }
    throw new UnauthorizedException('Xác thực Google Token thất bại!');
  }
}

export async function sendEmployerPendingEmailHelper(
  mailerService: MailerService,
  logger: Logger,
  email: string,
  employerName: string,
  companyName: string,
): Promise<void> {
  const frontendUrl =
    process.env.FRONTEND_URL?.trim() || 'http://localhost:3000';
  const safeEmployerName = escapeHtml(employerName);
  const safeCompanyName = escapeHtml(companyName);
  try {
    await mailerService.sendMail({
      to: email,
      subject: `[ViecNgon] Đã tiếp nhận hồ sơ doanh nghiệp ${companyName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b;">
          <h2 style="color: #0f172a;">Xin chào ${safeEmployerName},</h2>
          <p>Cảm ơn bạn đã đăng ký tài khoản Nhà tuyển dụng cho doanh nghiệp <strong>${safeCompanyName}</strong> trên <strong>ViecNgon</strong>.</p>
          <p>Hồ sơ doanh nghiệp của bạn đã được chuyển tới Quản trị viên để xác thực thông tin (dự kiến trong vòng 24 giờ làm việc).</p>
          <p>Ngay khi tài khoản được kích hoạt, chúng tôi sẽ gửi email thông báo để bạn có thể đăng nhập tại <a href="${frontendUrl}/employer/login" style="color: #2563eb; font-weight: 600;">Cổng Nhà tuyển dụng ViecNgon</a>.</p>
          <p style="margin-top: 24px; font-size: 13px; color: #64748b;">Cần hỗ trợ nhanh? Liên hệ ${BRAND_CONSTANTS.SUPPORT_EMAIL} hoặc hotline ${BRAND_CONSTANTS.HOTLINE}.</p>
        </div>
      `,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown SMTP error';
    logger.warn(
      `Không thể gửi email xác nhận đăng ký NTD tới ${email}: ${msg}`,
    );
  }
}

export function buildResetPasswordEmailHtml(params: {
  displayName: string;
  resetUrl: string;
  isEmployer: boolean;
}): string {
  const portalLabel = params.isEmployer
    ? 'Nhà tuyển dụng ViecNgon'
    : 'Ứng viên ViecNgon';
  const safeName = escapeHtml(params.displayName);
  return `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; color: #0f172a;">
      <div style="margin-bottom: 20px;">
        <span style="display: inline-block; padding: 6px 12px; border-radius: 8px; background: #eff6ff; color: #2563eb; font-weight: 700; font-size: 14px;">ViecNgon • ${portalLabel}</span>
      </div>
      <h2 style="margin: 0 0 12px; font-size: 20px; color: #0f172a;">Đặt lại mật khẩu tài khoản</h2>
      <p style="margin: 0 0 12px; font-size: 14px; line-height: 1.6; color: #334155;">Xin chào <strong>${safeName}</strong>,</p>
      <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #334155;">
        Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Vui lòng nhấn nút bên dưới để tạo mật khẩu mới (liên kết có hiệu lực trong <strong>15 phút</strong> và chỉ sử dụng được một lần):
      </p>
      <div style="margin: 24px 0; text-align: center;">
        <a href="${params.resetUrl}" style="display: inline-block; padding: 12px 24px; background: #2563eb; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 14px; border-radius: 8px;">Đặt lại mật khẩu</a>
      </div>
      <p style="margin: 0 0 8px; font-size: 12px; color: #64748b;">Nếu nút không hoạt động, hãy sao chép đường dẫn sau vào trình duyệt:</p>
      <p style="margin: 0 0 20px; font-size: 12px; color: #2563eb; word-break: break-all;">${params.resetUrl}</p>
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
      <p style="margin: 0; font-size: 12px; color: #64748b; line-height: 1.5;">Nếu bạn không gửi yêu cầu này, hãy bỏ qua email và không chia sẻ liên kết này với bất kỳ ai.</p>
    </div>
  `;
}

export function buildGoogleReminderEmailHtml(params: {
  displayName: string;
  loginUrl: string;
}): string {
  const safeName = escapeHtml(params.displayName);
  return `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; color: #0f172a;">
      <div style="margin-bottom: 20px;">
        <span style="display: inline-block; padding: 6px 12px; border-radius: 8px; background: #eff6ff; color: #2563eb; font-weight: 700; font-size: 14px;">ViecNgon</span>
      </div>
      <h2 style="margin: 0 0 12px; font-size: 20px; color: #0f172a;">Tài khoản liên kết với Google</h2>
      <p style="margin: 0 0 12px; font-size: 14px; line-height: 1.6; color: #334155;">Xin chào <strong>${safeName}</strong>,</p>
      <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #334155;">
        Tài khoản ViecNgon của bạn được đăng ký thông qua Google nên không sử dụng mật khẩu riêng. Vui lòng quay lại trang đăng nhập và chọn nút <strong>Đăng nhập với Google</strong>.
      </p>
      <div style="margin: 24px 0; text-align: center;">
        <a href="${params.loginUrl}" style="display: inline-block; padding: 12px 24px; background: #2563eb; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 14px; border-radius: 8px;">Quay lại đăng nhập</a>
      </div>
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
      <p style="margin: 0; font-size: 12px; color: #64748b;">Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email.</p>
    </div>
  `;
}
