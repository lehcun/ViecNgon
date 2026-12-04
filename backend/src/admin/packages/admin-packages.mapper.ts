import { Prisma } from '@prisma/client';
import type {
  AdminPackageBadgeType,
  AdminPackageItem,
  AdminPackageStatus,
  AdminTransactionItem,
  AdminTransactionStatus,
} from '@viecngon/types';

export const SUCCESS_TX_STATUSES = [
  'Thành công',
  'THANH_CONG',
  'SUCCESS',
  'PAID',
];
export const PENDING_TX_STATUSES = [
  'Chờ thanh toán',
  'CHO_THANH_TOAN',
  'PENDING',
  'Đang chờ',
];
export const FAILED_TX_STATUSES = [
  'Thất bại',
  'THAT_BAI',
  'FAILED',
  'Đã hủy',
  'HUY',
];

export const PACKAGE_SELECT = {
  maGoi: true,
  tieuDe: true,
  loaiQuangCao: true,
  gia: true,
  thoiGianHieuLuc: true,
  soLuotDangTin: true,
  capDoUuTien: true,
  loaiHuyHieu: true,
  moTaNgan: true,
  quyenLoiJson: true,
  trangThai: true,
  ngayTao: true,
  muaQuangCaos: {
    select: { giaTaiThoiDiemMua: true, trangThai: true, ngayKetThuc: true },
  },
} satisfies Prisma.GoiQuangCaoSelect;

export interface PackageRow {
  maGoi: string;
  tieuDe: string;
  loaiQuangCao: string | null;
  gia: Prisma.Decimal | number;
  thoiGianHieuLuc: number | null;
  soLuotDangTin: number | null;
  capDoUuTien: number;
  loaiHuyHieu: string | null;
  moTaNgan: string | null;
  quyenLoiJson: string | null;
  trangThai: string;
  ngayTao: Date;
  muaQuangCaos: Array<{
    giaTaiThoiDiemMua: Prisma.Decimal | number;
    trangThai?: string | null;
    ngayKetThuc?: Date | null;
  }>;
}

export const TRANSACTION_SELECT = {
  maThanhToan: true,
  maGiaoDichDoiTac: true,
  ngayThanhToan: true,
  soTienThanhToan: true,
  phuongThucTT: true,
  trangThaiTT: true,
  ghiChu: true,
  muaQuangCao: {
    select: {
      maMua: true,
      tieuDe: true,
      trangThai: true,
      soLuotConLai: true,
      ngayBatDau: true,
      ngayKetThuc: true,
      goiQuangCao: { select: { maGoi: true, tieuDe: true, loaiHuyHieu: true } },
      congTy: {
        select: { maCongTy: true, tenCongTy: true, slug: true, logoUrl: true },
      },
      nhaTuyenDung: {
        select: {
          congTy: {
            select: {
              maCongTy: true,
              tenCongTy: true,
              slug: true,
              logoUrl: true,
            },
          },
          taiKhoan: {
            select: { maTaiKhoan: true, tenNguoiDung: true, email: true },
          },
        },
      },
    },
  },
} satisfies Prisma.ThanhToanSelect;

export type TransactionRow = Prisma.ThanhToanGetPayload<{
  select: typeof TRANSACTION_SELECT;
}>;

export function truncateAdminPackageText(
  value: string,
  maxLength: number,
): string {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, Math.max(0, maxLength - 1))}…`;
}

function normalizeBadge(raw: string | null): AdminPackageBadgeType | null {
  if (
    raw === 'BASIC' ||
    raw === 'HOT' ||
    raw === 'SUPER_HOT' ||
    raw === 'DIAMOND'
  ) {
    return raw;
  }
  return null;
}

function normalizePackageStatus(raw: string): AdminPackageStatus {
  return raw === 'DA_AN' ? 'DA_AN' : 'HOATDONG';
}

export function normalizeAdminTxStatus(
  raw: string | null,
): AdminTransactionStatus {
  const val = (raw || '').trim();
  if (SUCCESS_TX_STATUSES.includes(val)) return 'THANH_CONG';
  if (FAILED_TX_STATUSES.includes(val)) return 'THAT_BAI';
  return 'CHO_THANH_TOAN';
}

function parseFeatures(quyenLoiJson: string | null): string[] {
  if (!quyenLoiJson) return [];
  try {
    const parsed: unknown = JSON.parse(quyenLoiJson);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim())
        .filter(Boolean);
    }
  } catch {
    return [];
  }
  return [];
}

export function serializePackageFeatures(quyenLoi?: string[]): string | null {
  if (!quyenLoi) return null;
  const cleaned = quyenLoi.map((item) => item.trim()).filter(Boolean);
  return cleaned.length > 0 ? JSON.stringify(cleaned) : null;
}

const ACTIVE_CAMPAIGN_STATUSES = [
  'Đang chạy',
  'DANG_CHAY',
  'ACTIVE',
  'HOATDONG',
];

export function mapAdminPackage(row: PackageRow): AdminPackageItem {
  const now = new Date();
  const totalRevenue = row.muaQuangCaos.reduce(
    (sum, item) => sum + Number(item.giaTaiThoiDiemMua || 0),
    0,
  );
  const activeCampaignsCount = row.muaQuangCaos.filter((item) => {
    const status = (item.trangThai || '').trim();
    const isRunning = ACTIVE_CAMPAIGN_STATUSES.includes(status);
    const notExpired = !item.ngayKetThuc || item.ngayKetThuc >= now;
    return isRunning && notExpired;
  }).length;
  return {
    maGoi: row.maGoi,
    tieuDe: row.tieuDe,
    loaiQuangCao: row.loaiQuangCao,
    gia: Number(row.gia),
    thoiGianHieuLuc: row.thoiGianHieuLuc ?? 30,
    soLuotDangTin: row.soLuotDangTin ?? 1,
    capDoUuTien: row.capDoUuTien,
    loaiHuyHieu: normalizeBadge(row.loaiHuyHieu),
    moTaNgan: row.moTaNgan,
    quyenLoi: parseFeatures(row.quyenLoiJson),
    trangThai: normalizePackageStatus(row.trangThai),
    ngayTao: row.ngayTao.toISOString(),
    purchasesCount: row.muaQuangCaos.length,
    activeCampaignsCount,
    totalRevenue,
  };
}

export function mapAdminTransaction(row: TransactionRow): AdminTransactionItem {
  const company =
    row.muaQuangCao.congTy ?? row.muaQuangCao.nhaTuyenDung.congTy ?? null;
  return {
    maThanhToan: row.maThanhToan,
    maGiaoDichDoiTac: row.maGiaoDichDoiTac,
    ngayThanhToan: row.ngayThanhToan.toISOString(),
    soTienThanhToan: Number(row.soTienThanhToan),
    phuongThucTT: row.phuongThucTT,
    trangThaiTT: normalizeAdminTxStatus(row.trangThaiTT),
    rawTrangThaiTT: row.trangThaiTT,
    ghiChu: row.ghiChu,
    campaign: {
      maMua: row.muaQuangCao.maMua,
      tieuDe: row.muaQuangCao.tieuDe,
      trangThai: row.muaQuangCao.trangThai,
      soLuotConLai: row.muaQuangCao.soLuotConLai,
      ngayBatDau: row.muaQuangCao.ngayBatDau.toISOString(),
      ngayKetThuc: row.muaQuangCao.ngayKetThuc.toISOString(),
    },
    package: {
      maGoi: row.muaQuangCao.goiQuangCao.maGoi,
      tieuDe: row.muaQuangCao.goiQuangCao.tieuDe,
      loaiHuyHieu: row.muaQuangCao.goiQuangCao.loaiHuyHieu,
    },
    company: company
      ? {
          maCongTy: company.maCongTy,
          tenCongTy: company.tenCongTy,
          slug: company.slug,
          logoUrl: company.logoUrl,
        }
      : null,
    recruiter: {
      maTaiKhoan: row.muaQuangCao.nhaTuyenDung.taiKhoan.maTaiKhoan,
      tenNguoiDung: row.muaQuangCao.nhaTuyenDung.taiKhoan.tenNguoiDung,
      email: row.muaQuangCao.nhaTuyenDung.taiKhoan.email,
    },
  };
}

export function buildAdminTxStatusFilter(
  status: AdminTransactionStatus,
): Prisma.ThanhToanWhereInput {
  switch (status) {
    case 'THANH_CONG':
      return { trangThaiTT: { in: SUCCESS_TX_STATUSES } };
    case 'THAT_BAI':
      return { trangThaiTT: { in: FAILED_TX_STATUSES } };
    case 'CHO_THANH_TOAN':
      return { trangThaiTT: { in: PENDING_TX_STATUSES } };
  }
}
