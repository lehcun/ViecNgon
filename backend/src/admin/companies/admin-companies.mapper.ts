import { Prisma } from '@prisma/client';
import type {
  AdminCompanyDetailResponse,
  AdminCompanyItem,
  AdminCompanyPostItem,
  CompanyKybStatus,
  CompanyPostStatus,
} from '@viecngon/types';

export const ADMIN_COMPANY_LIST_SELECT = {
  maCongTy: true,
  tenCongTy: true,
  tenPhapLy: true,
  slug: true,
  logoUrl: true,
  maSoThue: true,
  giayPhepKdUrl: true,
  trangThaiXacThuc: true,
  lyDoTuChoiKyb: true,
  lyDoDinhChi: true,
  ngayXacThuc: true,
  ngayDinhChi: true,
  ngayTao: true,
  nhaTuyenDungs: {
    select: {
      vaiTroTrongCongTy: true,
      hoTen: true,
      taiKhoan: { select: { maTaiKhoan: true, email: true, deletedAt: true } },
    },
  },
  _count: {
    select: {
      baiViets: true,
    },
  },
} satisfies Prisma.CongTySelect;

export type AdminCompanyRow = Prisma.CongTyGetPayload<{
  select: typeof ADMIN_COMPANY_LIST_SELECT;
}>;

export function clipCompanyText(
  value: string | null | undefined,
  maxLen: number,
): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLen) : null;
}

export function normalizeKybStatus(raw?: string | null): CompanyKybStatus {
  const upper = (raw ?? 'CHO_XAC_THUC').trim().toUpperCase();
  if (
    upper === 'DA_XAC_THUC' ||
    upper === 'TU_CHOI' ||
    upper === 'BI_DINH_CHI'
  ) {
    return upper;
  }
  return 'CHO_XAC_THUC';
}

export function mapAdminCompanyItem(
  row: AdminCompanyRow,
  activeJobsCount: number,
): AdminCompanyItem {
  const activeHrs = row.nhaTuyenDungs.filter(
    (hr) => hr.taiKhoan && hr.taiKhoan.deletedAt === null,
  );
  const owner =
    activeHrs.find((hr) => hr.vaiTroTrongCongTy === 'OWNER') ?? activeHrs[0];

  return {
    maCongTy: row.maCongTy,
    tenCongTy: row.tenCongTy,
    tenPhapLy: row.tenPhapLy ?? null,
    slug: row.slug,
    logoUrl: row.logoUrl ?? null,
    maSoThue: row.maSoThue ?? null,
    giayPhepKdUrl: row.giayPhepKdUrl ?? null,
    trangThaiXacThuc: normalizeKybStatus(row.trangThaiXacThuc),
    lyDoTuChoiKyb: row.lyDoTuChoiKyb ?? null,
    lyDoDinhChi: row.lyDoDinhChi ?? null,
    ngayXacThuc: row.ngayXacThuc ? row.ngayXacThuc.toISOString() : null,
    ngayDinhChi: row.ngayDinhChi ? row.ngayDinhChi.toISOString() : null,
    ngayTao: row.ngayTao.toISOString(),
    ownerEmail: owner?.taiKhoan?.email ?? null,
    ownerName: owner?.hoTen ?? null,
    hrCount: activeHrs.length,
    activeJobsCount,
    postsCount: row._count.baiViets,
  };
}

export function mapAdminCompanyPost(post: {
  maBaiViet: string;
  tieuDe: string;
  anhBiaUrl: string | null;
  noiDung: string;
  ngayDang: Date;
  trangThai: string;
  lyDoAn: string | null;
}): AdminCompanyPostItem {
  const status: CompanyPostStatus =
    post.trangThai === 'DA_AN' ? 'DA_AN' : 'HIEN_THI';
  return {
    maBaiViet: post.maBaiViet,
    tieuDe: post.tieuDe,
    anhBiaUrl: post.anhBiaUrl ?? null,
    noiDung: post.noiDung,
    ngayDang: post.ngayDang.toISOString(),
    trangThai: status,
    lyDoAn: post.lyDoAn ?? null,
  };
}

export function mapAdminCompanyDetail(
  row: AdminCompanyRow & {
    website: string | null;
    thanhPho: string | null;
    diaChi: string | null;
    moHinhCongTy: string | null;
    quyMo: string | null;
    baiViets: Array<{
      maBaiViet: string;
      tieuDe: string;
      anhBiaUrl: string | null;
      noiDung: string;
      ngayDang: Date;
      trangThai: string;
      lyDoAn: string | null;
    }>;
  },
  activeJobsCount: number,
): AdminCompanyDetailResponse {
  return {
    ...mapAdminCompanyItem(row, activeJobsCount),
    website: row.website ?? null,
    thanhPho: row.thanhPho ?? null,
    diaChi: row.diaChi ?? null,
    moHinhCongTy: row.moHinhCongTy ?? null,
    quyMo: row.quyMo ?? null,
    baiViets: row.baiViets.map(mapAdminCompanyPost),
  };
}
