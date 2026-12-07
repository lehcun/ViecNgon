const FREE_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.com.vn',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'icloud.com',
  'me.com',
  'proton.me',
  'protonmail.com',
  'zoho.com',
  'gmx.com',
  'yandex.com',
]);

/**
 * Xác định email có thuộc tên miền doanh nghiệp riêng hay không
 * (loại trừ các nhà cung cấp email cá nhân phổ biến).
 */
export function isCorporateEmail(email?: string | null): boolean {
  if (!email) return false;
  const trimmed = email.trim().toLowerCase();
  const atIndex = trimmed.lastIndexOf('@');
  if (atIndex <= 0 || atIndex === trimmed.length - 1) return false;
  const domain = trimmed.slice(atIndex + 1);
  return domain.includes('.') && !FREE_EMAIL_DOMAINS.has(domain);
}
