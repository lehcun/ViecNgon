import { BadRequestException, HttpException, HttpStatus } from '@nestjs/common';
import { fieldBadRequest } from '../common/exceptions/field-validation.exception';
import { assertEmailDomainHasMx } from '../common/utils/email-canonical.util';

export const MAX_FAILED_LOGIN_ATTEMPTS = 5;
export const LOGIN_LOCKOUT_DURATION_MS = 3 * 60 * 1000;
export const WARN_REMAINING_THRESHOLD = 2;

export function assertAccountNotLocked(lockedUntil?: Date | null): void {
  if (!lockedUntil) return;
  const remainingMs = lockedUntil.getTime() - Date.now();
  if (remainingMs <= 0) return;

  const retryAfterSeconds = Math.max(1, Math.ceil(remainingMs / 1000));
  const waitMinutes = Math.ceil(retryAfterSeconds / 60);
  throw new HttpException(
    {
      statusCode: HttpStatus.TOO_MANY_REQUESTS,
      code: 'ACCOUNT_LOCKED',
      retryAfterSeconds,
      message: `Tài khoản đang bị tạm khóa do nhập sai mật khẩu quá nhiều lần. Vui lòng thử lại sau khoảng ${waitMinutes} phút hoặc bấm Quên mật khẩu.`,
    },
    HttpStatus.TOO_MANY_REQUESTS,
  );
}

/**
 * Danh sách các domain email rác / dùng một lần phổ biến cần chặn khi đăng ký.
 */
const DISPOSABLE_EMAIL_DOMAINS = new Set<string>([
  '10minutemail.com',
  '10minutemail.net',
  '20minutemail.com',
  'dispostable.com',
  'dropmail.me',
  'emailondeck.com',
  'fakeinbox.com',
  'getairmail.com',
  'getnada.com',
  'guerrillamail.biz',
  'guerrillamail.com',
  'guerrillamail.de',
  'guerrillamail.info',
  'guerrillamail.net',
  'guerrillamail.org',
  'harakirimail.com',
  'inboxbear.com',
  'mailcatch.com',
  'maildrop.cc',
  'mailinator.com',
  'mailnesia.com',
  'mintemail.com',
  'moakt.com',
  'mohmal.com',
  'mytemp.email',
  'sharklasers.com',
  'spam4.me',
  'temp-mail.io',
  'temp-mail.org',
  'tempail.com',
  'tempmail.com',
  'tempmail.dev',
  'tempmail.net',
  'tempmailo.com',
  'throwawaymail.com',
  'trashmail.com',
  'trashmail.net',
  'yopmail.com',
  'yopmail.fr',
  'yopmail.net',
]);

export function normalizeRegistrationEmail(rawEmail: string): string {
  return rawEmail.trim().toLowerCase().slice(0, 100);
}

export function isDisposableEmailDomain(email: string): boolean {
  const atIndex = email.lastIndexOf('@');
  if (atIndex === -1) return false;
  const domain = email
    .slice(atIndex + 1)
    .trim()
    .toLowerCase();
  return DISPOSABLE_EMAIL_DOMAINS.has(domain);
}

/**
 * Kiểm tra đa tầng chống spam trước khi tạo tài khoản:
 * 1. Honeypot field ẩn (bot tự động điền sẽ bị chặn ngay).
 * 2. Chặn domain email rác / dùng một lần.
 */
export function assertRegistrationNotSpam(params: {
  email: string;
  websiteTrap?: string;
}): void {
  if (params.websiteTrap && params.websiteTrap.trim().length > 0) {
    throw new BadRequestException(
      'Yêu cầu đăng ký không hợp lệ. Vui lòng thử lại.',
    );
  }

  const normalized = normalizeRegistrationEmail(params.email);
  if (isDisposableEmailDomain(normalized)) {
    throw fieldBadRequest({
      email:
        'Không hỗ trợ đăng ký bằng địa chỉ email tạm thời. Vui lòng sử dụng email cá nhân hoặc công ty hợp lệ.',
    });
  }
}

export async function assertRegistrationEmailAllowed(params: {
  email: string;
  websiteTrap?: string;
  skipDnsCheck?: boolean;
  logger?: { warn: (msg: string) => void };
}): Promise<void> {
  assertRegistrationNotSpam(params);
  const normalized = normalizeRegistrationEmail(params.email);
  await assertEmailDomainHasMx(normalized, {
    skipDnsCheck: params.skipDnsCheck,
    logger: params.logger,
  });
}
