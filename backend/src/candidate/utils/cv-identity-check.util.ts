import type {
  CvIdentityCheckResult,
  CvIdentityMismatchField,
} from '@viecngon/types';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdfParseModule = require('pdf-parse');

export interface ExtractedCvIdentity {
  readable: boolean;
  emails: string[];
  phones: string[];
  headerText: string;
  headerPreview: string | null;
}

const MIN_READABLE_CHARS = 50;
const EMPTY_EXTRACTED: ExtractedCvIdentity = {
  readable: false,
  emails: [],
  phones: [],
  headerText: '',
  headerPreview: null,
};

export function normalizeVietnameseText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeVnPhone(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('84') && digits.length >= 10) {
    return `0${digits.slice(2)}`;
  }
  return digits;
}

export function extractIdentityFromText(rawText: string): ExtractedCvIdentity {
  const trimmed = (rawText ?? '').trim();
  if (trimmed.replace(/\s+/g, '').length < MIN_READABLE_CHARS) {
    return { ...EMPTY_EXTRACTED };
  }

  const emailMatches =
    trimmed.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) ?? [];
  const emails = Array.from(
    new Set(emailMatches.map((item) => item.trim().toLowerCase())),
  ).slice(0, 5);

  const phoneMatches =
    trimmed.match(/(?:\+?84|0)(?:[\s.\-()]?\d){8,10}/g) ?? [];
  const phones = Array.from(
    new Set(
      phoneMatches
        .map((item) => normalizeVnPhone(item))
        .filter((p) => /^0\d{8,10}$/.test(p)),
    ),
  ).slice(0, 5);

  const lines = trimmed
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const headerText = lines.slice(0, 20).join('\n').slice(0, 800);
  const previewRaw = lines.slice(0, 2).join(' — ').slice(0, 140).trim();

  return {
    readable: true,
    emails,
    phones,
    headerText,
    headerPreview: previewRaw || null,
  };
}

export async function extractIdentityFromPdfBuffer(
  buffer?: Buffer,
): Promise<ExtractedCvIdentity> {
  if (!buffer || buffer.length < 4) return { ...EMPTY_EXTRACTED };
  if (buffer.subarray(0, 4).toString('utf8') !== '%PDF') {
    return { ...EMPTY_EXTRACTED };
  }

  try {
    let rawText = '';
    if (typeof pdfParseModule === 'function') {
      const result = await pdfParseModule(buffer);
      rawText = result?.text ?? '';
    } else if (typeof pdfParseModule?.PDFParse === 'function') {
      const parser = new pdfParseModule.PDFParse({ data: buffer });
      const result = await parser.getText();
      rawText = result?.text ?? '';
    } else {
      return { ...EMPTY_EXTRACTED };
    }
    return extractIdentityFromText(rawText);
  } catch {
    return { ...EMPTY_EXTRACTED };
  }
}

export function isTrustedCloudinaryUrl(fileUrl?: string | null): boolean {
  if (!fileUrl) return false;
  try {
    const parsed = new URL(fileUrl.trim());
    return (
      parsed.protocol === 'https:' && parsed.hostname === 'res.cloudinary.com'
    );
  } catch {
    return false;
  }
}

export async function extractIdentityFromPdfUrl(
  fileUrl?: string | null,
): Promise<ExtractedCvIdentity> {
  if (!isTrustedCloudinaryUrl(fileUrl) || process.env.JEST_WORKER_ID) {
    return { ...EMPTY_EXTRACTED };
  }
  try {
    const res = await fetch(fileUrl!, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return { ...EMPTY_EXTRACTED };
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 6 * 1024 * 1024) return { ...EMPTY_EXTRACTED };
    return await extractIdentityFromPdfBuffer(buf);
  } catch {
    return { ...EMPTY_EXTRACTED };
  }
}

export function evaluateCvIdentity(
  extracted: ExtractedCvIdentity | null | undefined,
  profile: {
    fullName?: string | null;
    email?: string | null;
    phone?: string | null;
  },
  source?: string | null,
): CvIdentityCheckResult {
  if (source === 'GENERATED') {
    return { status: 'MATCH', mismatches: [] };
  }
  if (!extracted || !extracted.readable) {
    return { status: 'UNVERIFIED', mismatches: [] };
  }

  const mismatches: CvIdentityMismatchField[] = [];
  const checkedAt = new Date().toISOString();
  const extractedSummary = {
    email: extracted.emails[0] ?? null,
    phone: extracted.phones[0] ?? null,
    headerPreview: extracted.headerPreview,
  };

  const profileEmail = profile.email?.trim().toLowerCase() ?? '';
  if (
    profileEmail &&
    extracted.emails.length > 0 &&
    !extracted.emails.includes(profileEmail)
  ) {
    mismatches.push({
      field: 'email',
      label: 'Email',
      profileValue: profile.email!.trim(),
      cvValue: extracted.emails[0] ?? null,
    });
  }

  const profilePhone = normalizeVnPhone(profile.phone ?? '');
  if (
    /^0\d{8,10}$/.test(profilePhone) &&
    extracted.phones.length > 0 &&
    !extracted.phones.includes(profilePhone)
  ) {
    mismatches.push({
      field: 'phone',
      label: 'Số điện thoại',
      profileValue: profile.phone!.trim(),
      cvValue: extracted.phones[0] ?? null,
    });
  }

  const rawName = profile.fullName?.trim() ?? '';
  const nameTokens = normalizeVietnameseText(rawName)
    .split(' ')
    .filter((token) => token.length >= 2);
  if (nameTokens.length > 0) {
    const headerTokens = new Set(
      normalizeVietnameseText(extracted.headerText).split(' ').filter(Boolean),
    );
    const matchedCount = nameTokens.filter((token) =>
      headerTokens.has(token),
    ).length;
    const requiredMatches = nameTokens.length >= 2 ? 2 : 1;
    if (matchedCount < requiredMatches) {
      mismatches.push({
        field: 'fullName',
        label: 'Họ và tên',
        profileValue: rawName,
        cvValue: extracted.headerPreview,
      });
    }
  }

  const hasNameMismatch = mismatches.some((m) => m.field === 'fullName');
  const hasContactMismatch = mismatches.some(
    (m) => m.field === 'email' || m.field === 'phone',
  );
  const isSuspiciousMismatch =
    mismatches.length >= 2 || (hasNameMismatch && hasContactMismatch);

  if (!isSuspiciousMismatch) {
    return {
      status: 'MATCH',
      mismatches: [],
      extracted: extractedSummary,
      checkedAt,
    };
  }

  return {
    status: 'MISMATCH',
    mismatches,
    extracted: extractedSummary,
    checkedAt,
  };
}

export function parseStoredJson<T>(raw?: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}
