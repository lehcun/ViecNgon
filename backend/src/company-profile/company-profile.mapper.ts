import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type {
  CompanyBranchItem,
  CompanyInfo,
  CompanyProfileCompletion,
  CompanyProfileCompletionField,
  CompanyProfilePostItem,
  CompanySectionImages,
  HrProfileInfo,
} from '@viecngon/types';
import {
  sanitizeRichText,
  stripHtml,
} from '../common/utils/sanitize-html.util';
import { COMPANY_PROFILE_CONSTANTS } from './company-profile.constants';
import { UpdateCompanyInfoDto } from './dto/update-company-profile.dto';
import { UpdateHrProfileDto } from './dto/update-hr-profile.dto';

export const RECRUITER_PROFILE_INCLUDE = {
  taiKhoan: { select: { email: true, tenNguoiDung: true } },
  congTy: {
    include: {
      chiNhanhs: { orderBy: { thanhPho: 'asc' } },
      baiViets: { orderBy: { ngayDang: 'desc' }, take: 30 },
      _count: { select: { nguoiTheoDois: true, baiViets: true } },
    },
  },
} satisfies Prisma.NhaTuyenDungInclude;

export type RecruiterProfileResult = Prisma.NhaTuyenDungGetPayload<{
  include: typeof RECRUITER_PROFILE_INCLUDE;
}>;

export type CompanyWithBranches = RecruiterProfileResult['congTy'];

export function truncateProfileText(
  value: string | null | undefined,
  maxLength: number,
): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed.slice(0, maxLength);
}

function sanitizeImageArray(urls?: unknown): string[] {
  if (!Array.isArray(urls)) return [];
  return urls
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, 500))
    .filter((item) => item.startsWith('http://') || item.startsWith('https://'))
    .slice(0, 8);
}

export function parseCompanySectionImages(
  raw?: string | null,
): CompanySectionImages {
  if (!raw) return { introImages: [], cultureImages: [] };
  try {
    const parsed = JSON.parse(raw) as Partial<CompanySectionImages>;
    return {
      introImages: sanitizeImageArray(parsed.introImages),
      cultureImages: sanitizeImageArray(parsed.cultureImages),
    };
  } catch {
    return { introImages: [], cultureImages: [] };
  }
}

function serializeSectors(sectors: string[]): string | null {
  const seen = new Set<string>();
  const unique = sectors
    .map((s) => (stripHtml(s) || '').trim())
    .filter((s) => {
      const key = s.toLowerCase();
      if (s === '' || seen.has(key)) return false;
      seen.add(key);
      return true;
    });

  if (unique.length === 0) return null;
  const result = unique.join(COMPANY_PROFILE_CONSTANTS.SECTOR_SEPARATOR);
  if (result.length > COMPANY_PROFILE_CONSTANTS.MAX_SECTORS_SERIALIZED_LENGTH) {
    throw new BadRequestException(
      `Tổng độ dài các lĩnh vực vượt quá giới hạn cho phép (${COMPANY_PROFILE_CONSTANTS.MAX_SECTORS_SERIALIZED_LENGTH} ký tự).`,
    );
  }
  return result;
}

export function parseSectors(raw?: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(/[,;|]/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function buildCompanyUpdatePayload(
  dto: UpdateCompanyInfoDto,
): Prisma.CongTyUpdateInput {
  const data: Prisma.CongTyUpdateInput = {};

  if (dto.tenCongTy !== undefined) {
    const truncatedName = truncateProfileText(dto.tenCongTy, 150);
    if (truncatedName) data.tenCongTy = truncatedName;
  }
  if (dto.tenPhapLy !== undefined) {
    data.tenPhapLy = truncateProfileText(dto.tenPhapLy, 255);
  }
  if (dto.aboutMe !== undefined) data.aboutMe = sanitizeRichText(dto.aboutMe);
  if (dto.logoUrl !== undefined) {
    data.logoUrl = truncateProfileText(dto.logoUrl, 255);
  }
  if (dto.moTa !== undefined) data.moTa = sanitizeRichText(dto.moTa);
  if (dto.phucLoi !== undefined) data.phucLoi = sanitizeRichText(dto.phucLoi);
  if (dto.chuyenMon !== undefined) {
    data.chuyenMon = sanitizeRichText(dto.chuyenMon);
  }
  if (dto.linhVuc !== undefined) {
    data.linhVuc = serializeSectors(dto.linhVuc);
  }
  if (dto.website !== undefined) {
    data.website = truncateProfileText(dto.website, 100);
  }
  if (dto.thanhPho !== undefined) {
    data.thanhPho = truncateProfileText(dto.thanhPho, 100);
  }
  if (dto.diaChi !== undefined) {
    data.diaChi = truncateProfileText(dto.diaChi, 255);
  }
  if (dto.moHinhCongTy !== undefined) {
    data.moHinhCongTy = truncateProfileText(dto.moHinhCongTy, 100);
  }
  if (dto.quyMo !== undefined) {
    data.quyMo = truncateProfileText(dto.quyMo, 100);
  }
  if (dto.quocGia !== undefined) {
    data.quocGia = truncateProfileText(dto.quocGia, 100);
  }
  if (dto.thoiGianLamViec !== undefined) {
    data.thoiGianLamViec = truncateProfileText(dto.thoiGianLamViec, 100);
  }
  if (dto.chinhSachOT !== undefined) {
    data.chinhSachOT = truncateProfileText(dto.chinhSachOT, 150);
  }
  if (dto.giaiThuong !== undefined) {
    data.giaiThuong = truncateProfileText(dto.giaiThuong, 255);
  }
  if (dto.sectionImages !== undefined) {
    data.hinhAnhCongTyJson = JSON.stringify({
      introImages: sanitizeImageArray(dto.sectionImages.introImages),
      cultureImages: sanitizeImageArray(dto.sectionImages.cultureImages),
    } satisfies CompanySectionImages);
  }

  return data;
}

export function buildHrUpdatePayload(
  dto: UpdateHrProfileDto,
): Prisma.NhaTuyenDungUpdateInput {
  const data: Prisma.NhaTuyenDungUpdateInput = {};
  if (dto.hoTen !== undefined) data.hoTen = truncateProfileText(dto.hoTen, 100);
  if (dto.chucVu !== undefined) {
    data.chucVu = truncateProfileText(dto.chucVu, 100);
  }
  if (dto.soDienThoai !== undefined) {
    data.soDienThoai = truncateProfileText(dto.soDienThoai, 20);
  }
  return data;
}

export function mapCompanyInfo(congTy: CompanyWithBranches): CompanyInfo {
  return {
    maCongTy: congTy.maCongTy,
    tenCongTy: congTy.tenCongTy,
    tenPhapLy: congTy.tenPhapLy ?? null,
    slug: congTy.slug,
    moTa: congTy.moTa ?? null,
    phucLoi: congTy.phucLoi ?? null,
    chuyenMon: congTy.chuyenMon ?? null,
    aboutMe: congTy.aboutMe ?? null,
    logoUrl: congTy.logoUrl ?? null,
    website: congTy.website ?? null,
    thanhPho: congTy.thanhPho ?? null,
    diaChi: congTy.diaChi ?? null,
    moHinhCongTy: congTy.moHinhCongTy ?? null,
    linhVuc: parseSectors(congTy.linhVuc),
    quyMo: congTy.quyMo ?? null,
    quocGia: congTy.quocGia ?? null,
    thoiGianLamViec: congTy.thoiGianLamViec ?? null,
    chinhSachOT: congTy.chinhSachOT ?? null,
    giaiThuong: congTy.giaiThuong ?? null,
    sectionImages: parseCompanySectionImages(congTy.hinhAnhCongTyJson),
    trangThaiXacThuc: congTy.trangThaiXacThuc,
    lyDoDinhChi: congTy.lyDoDinhChi ?? null,
  };
}

export function mapHrInfo(recruiter: RecruiterProfileResult): HrProfileInfo {
  return {
    maNTD: recruiter.maNTD,
    hoTen: recruiter.hoTen ?? null,
    chucVu: recruiter.chucVu ?? null,
    soDienThoai: recruiter.soDienThoai ?? null,
    email: recruiter.taiKhoan?.email ?? '',
  };
}

export function mapCompanyBranches(
  congTy: CompanyWithBranches,
): CompanyBranchItem[] {
  const mainAddress = congTy.diaChi?.trim().toLowerCase() ?? '';
  return congTy.chiNhanhs
    .map(
      (branch): CompanyBranchItem => ({
        maChiNhanh: branch.maChiNhanh,
        thanhPho: branch.thanhPho,
        diaChi: branch.diaChi,
        mapUrl: branch.mapUrl ?? null,
        viDo: branch.viDo ?? null,
        kinhDo: branch.kinhDo ?? null,
        laTruSoChinh:
          mainAddress !== '' &&
          branch.diaChi.trim().toLowerCase() === mainAddress,
      }),
    )
    .sort((a, b) => Number(b.laTruSoChinh) - Number(a.laTruSoChinh));
}

export function calculateCompanyCompletion(
  congTy: CompanyWithBranches,
): CompanyProfileCompletion {
  const checkFields: Record<CompanyProfileCompletionField, boolean> = {
    tenCongTy: Boolean(congTy.tenCongTy?.trim()),
    logoUrl: Boolean(congTy.logoUrl?.trim()),
    aboutMe: Boolean(congTy.aboutMe?.trim()),
    moTa: Boolean(congTy.moTa?.trim()),
    phucLoi: Boolean(congTy.phucLoi?.trim()),
    linhVuc: parseSectors(congTy.linhVuc).length > 0,
    website: Boolean(congTy.website?.trim()),
    thanhPho: Boolean(congTy.thanhPho?.trim()),
    diaChi: Boolean(congTy.diaChi?.trim()),
    quyMo: Boolean(congTy.quyMo?.trim()),
    quocGia: Boolean(congTy.quocGia?.trim()),
    moHinhCongTy: Boolean(congTy.moHinhCongTy?.trim()),
    thoiGianLamViec: Boolean(congTy.thoiGianLamViec?.trim()),
    chiNhanhs: congTy.chiNhanhs.length > 0,
  };
  const allKeys = Object.keys(checkFields) as CompanyProfileCompletionField[];
  const missingFields = allKeys.filter((k) => !checkFields[k]);
  const percent = Math.round(
    ((allKeys.length - missingFields.length) / allKeys.length) * 100,
  );
  return { percent, missingFields };
}

export function mapCompanyPosts(
  congTy: CompanyWithBranches,
): CompanyProfilePostItem[] {
  return (congTy.baiViets ?? []).map((post) => ({
    maBaiViet: post.maBaiViet,
    tieuDe: post.tieuDe,
    anhBiaUrl: post.anhBiaUrl ?? null,
    noiDung: post.noiDung,
    ngayDang: post.ngayDang,
  }));
}
