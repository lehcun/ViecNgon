import type { Prisma } from '@prisma/client';
import type { CompanySectionImages, JobPromotionBadge } from '@viecngon/types';
import { stripHtmlTags } from 'src/common/utils/html.util';

export interface CompanyDetailBranchRow {
  maChiNhanh: string;
  thanhPho: string;
  diaChi: string;
  mapUrl: string | null;
  viDo: number | null;
  kinhDo: number | null;
}

export interface CompanyDetailPostRow {
  maBaiViet: string;
  tieuDe: string;
  anhBiaUrl: string | null;
  noiDung: string;
  ngayDang: Date;
}

export interface CompanyDetailJobRow {
  maCongViec: string;
  tenCongViec: string;
  slug: string;
  mucLuongToiThieu: Prisma.Decimal | null;
  mucLuongToiDa: Prisma.Decimal | null;
  hinhThucLamViec: string | null;
  phucLoi: string | null;
  thanhPho: string | null;
  ngayDang: Date;
  capBac: string | null;
  doUuTien: number;
  nhanQuangCao: string | null;
  congViecKyNangs: Array<{ kyNang: { tenKyNang: string } }>;
}

export interface CompanyDetailRecord {
  maCongTy: string;
  tenCongTy: string;
  logoUrl: string | null;
  diaChi: string | null;
  website: string | null;
  slug: string;
  moTa: string | null;
  phucLoi: string | null;
  chuyenMon: string | null;
  aboutMe: string | null;
  quocGia: string | null;
  thanhPho: string | null;
  moHinhCongTy: string | null;
  linhVuc: string | null;
  quyMo: string | null;
  thoiGianLamViec: string | null;
  chinhSachOT: string | null;
  giaiThuong: string | null;
  hinhAnhCongTyJson: string | null;
  chiNhanhs: CompanyDetailBranchRow[];
  baiViets: CompanyDetailPostRow[];
  _count?: { nguoiTheoDois: number };
  nhaTuyenDungs: Array<{ congViecs: CompanyDetailJobRow[] }>;
}

export function stripCompanyHtml(value?: string | null): string {
  if (!value) return '';
  const withoutBreaks = value.replace(/<\/(li|p|div|br|h[1-6])>/gi, ' ');
  return stripHtmlTags(withoutBreaks, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function canonicalCityKey(city: string): string {
  const lower = city
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replaceAll('đ', 'd')
    .replace(/[.,]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (
    lower === 'hcm' ||
    lower === 'tp hcm' ||
    lower === 'ho chi minh' ||
    lower === 'tp ho chi minh' ||
    lower === 'thanh pho ho chi minh'
  ) {
    return 'hcm';
  }
  if (
    lower === 'ha noi' ||
    lower === 'tp ha noi' ||
    lower === 'thanh pho ha noi'
  ) {
    return 'hanoi';
  }
  if (
    lower === 'da nang' ||
    lower === 'tp da nang' ||
    lower === 'thanh pho da nang'
  ) {
    return 'danang';
  }
  return lower;
}

export function formatCityLabel(city: string): string {
  const key = canonicalCityKey(city);
  if (key === 'hcm') return 'TP.HCM';
  if (key === 'hanoi') return 'Hà Nội';
  if (key === 'danang') return 'Đà Nẵng';
  return city.trim();
}

export function buildCitiesDisplay(
  branches: Array<{ thanhPho: string }>,
  fallbackCity?: string | null,
): string {
  const seen = new Set<string>();
  const labels: string[] = [];
  const candidates = [
    ...branches.map((b) => b.thanhPho),
    ...(fallbackCity ? [fallbackCity] : []),
  ];

  for (const raw of candidates) {
    const trimmed = raw?.trim();
    if (!trimmed) continue;
    const key = canonicalCityKey(trimmed);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    labels.push(formatCityLabel(trimmed));
  }

  return labels.length > 0 ? labels.join(' - ') : 'Việt Nam';
}

export function parseSectionImages(raw?: string | null): CompanySectionImages {
  if (!raw) return { introImages: [], cultureImages: [] };
  try {
    const parsed = JSON.parse(raw) as Partial<CompanySectionImages>;
    const filterUrls = (arr: unknown): string[] =>
      Array.isArray(arr)
        ? arr
            .filter((item): item is string => typeof item === 'string')
            .map((item) => item.trim())
            .filter(
              (item) =>
                item.startsWith('http://') || item.startsWith('https://'),
            )
            .slice(0, 8)
        : [];
    return {
      introImages: filterUrls(parsed.introImages),
      cultureImages: filterUrls(parsed.cultureImages),
    };
  } catch {
    return { introImages: [], cultureImages: [] };
  }
}

export function parseAwards(raw?: string | null): string[] {
  const defaults = [
    'Công ty IT tốt nhất Việt Nam 2026',
    'Công ty IT tốt nhất Việt Nam 2025',
    'Công ty IT tốt nhất Việt Nam 2023',
  ];
  if (!raw?.trim()) return defaults;
  const items = raw
    .split(/[;\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);
  return items.length > 0 ? items : defaults;
}

export function extractBenefitHighlights(html?: string | null): string[] {
  if (!html) return [];
  const liMatches = html.match(/<li[^>]*>([\s\S]*?)<\/li>/gi);
  if (liMatches && liMatches.length > 0) {
    return liMatches
      .map((li) => stripCompanyHtml(li))
      .filter(Boolean)
      .slice(0, 3);
  }
  const plain = stripCompanyHtml(html);
  if (!plain) return [];
  return plain
    .split(/[;\n•]+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 3);
}

export function resolvePromotionBadge(
  badge?: string | null,
  priorityLevel = 0,
): JobPromotionBadge | null {
  if (
    badge === 'DIAMOND' ||
    badge === 'SUPER_HOT' ||
    badge === 'HOT' ||
    badge === 'BASIC' ||
    badge === 'HEADHUNT'
  ) {
    return badge;
  }
  if (priorityLevel >= 4) return 'DIAMOND';
  if (priorityLevel === 3) return 'SUPER_HOT';
  if (priorityLevel === 2) return 'HOT';
  if (priorityLevel === 1) return 'BASIC';
  return null;
}

export function parsePackageBenefits(raw?: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}
