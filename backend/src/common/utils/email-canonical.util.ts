import { promises as dns } from 'dns';
import { fieldBadRequest } from '../exceptions/field-validation.exception';

const MX_CACHE_TTL_MS = 10 * 60 * 1000;
const MX_CACHE_MAX_SIZE = 500;
const MX_LOOKUP_TIMEOUT_MS = 2500;

interface MxCacheEntry {
  valid: boolean;
  expiresAt: number;
}

const mxDomainCache = new Map<string, MxCacheEntry>();

function isGoogleGmailDomain(domain: string): boolean {
  return domain === 'gmail.com' || domain === 'googlemail.com';
}

/**
 * Chuẩn hóa email về dạng canonical để chống tạo nhiều tài khoản clone
 * từ một hộp thư (vd: a.b+1@gmail.com -> ab@gmail.com).
 */
export function toCanonicalEmail(rawEmail: string): string {
  const normalized = rawEmail.trim().toLowerCase().slice(0, 100);
  if (
    process.env.ALLOW_EMAIL_ALIAS_IN_DEV === 'true' &&
    process.env.NODE_ENV !== 'production'
  ) {
    return normalized;
  }

  const atIndex = normalized.lastIndexOf('@');
  if (atIndex <= 0 || atIndex === normalized.length - 1) {
    return normalized;
  }

  const localPart = normalized.slice(0, atIndex);
  const rawDomain = normalized.slice(atIndex + 1);
  const domain = isGoogleGmailDomain(rawDomain) ? 'gmail.com' : rawDomain;

  const plusIndex = localPart.indexOf('+');
  const withoutPlus = plusIndex === -1 ? localPart : localPart.slice(0, plusIndex);
  const canonicalLocal =
    domain === 'gmail.com' ? withoutPlus.replace(/\./g, '') : withoutPlus;

  if (!canonicalLocal) {
    return normalized;
  }
  return `${canonicalLocal}@${domain}`.slice(0, 100);
}

function writeMxCache(domain: string, valid: boolean): void {
  if (mxDomainCache.size >= MX_CACHE_MAX_SIZE) {
    const firstKey = mxDomainCache.keys().next().value;
    if (firstKey) mxDomainCache.delete(firstKey);
  }
  mxDomainCache.set(domain, { valid, expiresAt: Date.now() + MX_CACHE_TTL_MS });
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          const err = new Error('DNS_TIMEOUT') as Error & { code?: string };
          err.code = 'ETIMEOUT';
          reject(err);
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function isDefinitiveMissingDomainError(err: unknown): boolean {
  const code = (err as { code?: string } | null)?.code;
  return code === 'ENOTFOUND' || code === 'ENODATA' || code === 'ENOTIMP';
}

async function hasFallbackAddressRecords(domain: string): Promise<boolean> {
  try {
    const v4 = await withTimeout(dns.resolve4(domain), MX_LOOKUP_TIMEOUT_MS);
    if (v4.length > 0) return true;
  } catch (err) {
    if (!isDefinitiveMissingDomainError(err)) throw err;
  }
  try {
    const v6 = await withTimeout(dns.resolve6(domain), MX_LOOKUP_TIMEOUT_MS);
    return v6.length > 0;
  } catch (err) {
    if (!isDefinitiveMissingDomainError(err)) throw err;
    return false;
  }
}

/**
 * Kiểm tra tên miền email có DNS MX (hoặc A/AAAA theo RFC 5321) để chặn
 * email gõ sai domain hoặc domain không tồn tại trước khi gửi OTP.
 */
export async function assertEmailDomainHasMx(
  email: string,
  options?: { skipDnsCheck?: boolean; logger?: { warn: (msg: string) => void } },
): Promise<void> {
  if (
    options?.skipDnsCheck ||
    process.env.NODE_ENV === 'test' ||
    process.env.SKIP_EMAIL_MX_CHECK === 'true'
  ) {
    return;
  }

  const atIndex = email.lastIndexOf('@');
  if (atIndex === -1) return;
  const domain = email.slice(atIndex + 1).trim().toLowerCase();
  if (!domain || !domain.includes('.')) {
    throw fieldBadRequest({
      email: 'Tên miền email không hợp lệ. Vui lòng kiểm tra lại địa chỉ email.',
    });
  }

  const cached = mxDomainCache.get(domain);
  if (cached && cached.expiresAt > Date.now()) {
    if (!cached.valid) {
      throw fieldBadRequest({
        email:
          'Tên miền email không tồn tại hoặc không thể nhận thư. Vui lòng kiểm tra lại địa chỉ email.',
      });
    }
    return;
  }

  try {
    const mxRecords = await withTimeout(
      dns.resolveMx(domain),
      MX_LOOKUP_TIMEOUT_MS,
    );
    if (mxRecords.length > 0) {
      writeMxCache(domain, true);
      return;
    }
    const fallbackOk = await hasFallbackAddressRecords(domain);
    writeMxCache(domain, fallbackOk);
    if (!fallbackOk) {
      throw fieldBadRequest({
        email:
          'Tên miền email không tồn tại hoặc không thể nhận thư. Vui lòng kiểm tra lại địa chỉ email.',
      });
    }
  } catch (err) {
    if (err instanceof Error && err.name === 'BadRequestException') {
      throw err;
    }
    if (isDefinitiveMissingDomainError(err)) {
      const fallbackOk = await hasFallbackAddressRecords(domain).catch(() => false);
      if (fallbackOk) {
        writeMxCache(domain, true);
        return;
      }
      writeMxCache(domain, false);
      throw fieldBadRequest({
        email:
          'Tên miền email không tồn tại hoặc không thể nhận thư. Vui lòng kiểm tra lại địa chỉ email.',
      });
    }
    // Lỗi DNS tạm thời (ETIMEOUT/ESERVFAIL): fail-open để không chặn người dùng thật
    const code = (err as { code?: string } | null)?.code ?? 'UNKNOWN';
    options?.logger?.warn(
      `Bỏ qua kiểm tra MX cho domain "${domain}" do lỗi DNS tạm thời (${code}).`,
    );
  }
}

export function clearEmailMxCacheForTest(): void {
  mxDomainCache.clear();
}
