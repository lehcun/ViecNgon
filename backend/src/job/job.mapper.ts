import slugify from 'slugify';
import { Prisma } from '@prisma/client';
import type {
  CompanyApplicationLock,
  CongViecKyNangData,
  EmployerJobDetailResponse,
  EmployerJobListItem,
  JobDetailResponse,
  JobWithRelations,
} from '@viecngon/types';
import { formatSalaryDisplay } from 'src/common/utils/format-salary';
import {
  extractJobHighlights,
  normalizePromotionBadge,
} from 'src/common/utils/package-tiers.util';

export type EmployerJobListPayload = Prisma.CongViecGetPayload<{
  include: {
    chiNhanh: true;
    congViecKyNangs: { include: { kyNang: true } };
    _count: { select: { donXinViecs: true } };
  };
}> & {
  nhaTuyenDung?: {
    maNTD: string;
    hoTen: string | null;
    taiKhoan?: { email: string } | null;
  };
};

export function buildUniqueJobSlug(title: string): string {
  const baseSlug =
    slugify(title.trim(), { lower: true, locale: 'vi' }) || 'viec-lam';
  return `${baseSlug.slice(0, 185)}-${Date.now()}`;
}

export function formatJobData(
  job: JobWithRelations,
  applicationInfo?: {
    isApplied: boolean;
    status?: string | null;
    applicationId?: string | null;
    canReapply?: boolean;
    reapplyEligibleAt?: string | null;
    companyApplicationLock?: CompanyApplicationLock | null;
  },
): JobDetailResponse {
  const min = job.mucLuongToiThieu ? Number(job.mucLuongToiThieu) : 0;
  const max = job.mucLuongToiDa ? Number(job.mucLuongToiDa) : 0;
  const company = job.nhaTuyenDung?.congTy;

  if (!company) {
    throw new Error(
      `Data Integrity Error: Job ${job.maCongViec} is missing Company info`,
    );
  }

  return {
    id: job.maCongViec,
    title: job.tenCongViec,
    slug: job.slug,
    description: job.moTa,
    requirements: job.yeuCauCongViec,
    benefits: job.phucLoi || '',
    salaryMin: min || null,
    salaryMax: max || null,
    salaryDisplay: formatSalaryDisplay(min || null, max || null),
    experience: job.yeuCauKinhNghiem,
    level: job.capBac,
    location: job.thanhPho,
    type: job.loaiHinh,
    workModel: job.hinhThucLamViec || 'Linh hoạt',
    postedAt: job.ngayDang,
    deadline: job.ngayHetHan,
    updatedAt: job.ngayCapNhat,
    views: job.luotXem,
    status: job.trangThai,
    skills:
      job.congViecKyNangs
        ?.map((ck: CongViecKyNangData) => ck.kyNang?.tenKyNang)
        .filter(Boolean) || [],
    branch: job.chiNhanh
      ? {
          id: job.chiNhanh.maChiNhanh,
          city: job.chiNhanh.thanhPho,
          address: job.chiNhanh.diaChi,
          mapUrl: job.chiNhanh.mapUrl,
        }
      : null,
    isApplied: applicationInfo?.isApplied ?? false,
    applicationStatus: applicationInfo?.status ?? null,
    applicationId: applicationInfo?.applicationId ?? null,
    canReapply: applicationInfo?.canReapply ?? false,
    reapplyEligibleAt: applicationInfo?.reapplyEligibleAt ?? null,
    companyApplicationLock: applicationInfo?.companyApplicationLock ?? null,
    priorityLevel: job.doUuTien ?? 0,
    promotionBadge: normalizePromotionBadge(job.nhanQuangCao, job.doUuTien),
    highlights:
      (job.doUuTien ?? 0) >= 3 ? extractJobHighlights(job.phucLoi, 3) : [],
    company: {
      id: company.maCongTy,
      name: company.tenCongTy,
      logo: company.logoUrl,
      slug: company.slug,
      companyModel: company.moHinhCongTy,
      industry: company.linhVuc,
      size: company.quyMo,
      address: company.diaChi,
      country: company.quocGia,
      workingTime: company.thoiGianLamViec,
      otPolicy: company.chinhSachOT,
      website: company.website,
      isVerified: company.trangThaiXacThuc === 'DA_XAC_THUC',
    },
  };
}

export function formatEmployerJobListItem(
  job: EmployerJobListPayload,
  now: Date,
  currentMaNTD?: string,
): EmployerJobListItem {
  const isExpired = job.ngayHetHan ? new Date(job.ngayHetHan) < now : false;
  const min = job.mucLuongToiThieu ? Number(job.mucLuongToiThieu) : null;
  const max = job.mucLuongToiDa ? Number(job.mucLuongToiDa) : null;

  let mappedStatus = job.trangThai;
  if (isExpired) {
    mappedStatus = 'HET_HAN';
  } else if (job.trangThai === 'Đang tuyển' || job.trangThai === 'DANG_TUYEN') {
    mappedStatus = 'DA_DUYET';
  } else if (job.trangThai === 'Chờ duyệt') {
    mappedStatus = 'CHO_DUYET';
  } else if (job.trangThai === 'Từ chối' || job.trangThai === 'TU_CHUOI') {
    mappedStatus = 'TU_CHOI';
  } else if (job.trangThai === 'Đã đóng' || job.trangThai === 'Đã ẩn') {
    mappedStatus = 'DA_AN';
  }

  return {
    id: job.maCongViec,
    title: job.tenCongViec,
    slug: job.slug,
    salaryDisplay: formatSalaryDisplay(
      job.mucLuongToiThieu ? Number(job.mucLuongToiThieu) : null,
      job.mucLuongToiDa ? Number(job.mucLuongToiDa) : null,
    ),
    minSalary: min,
    maxSalary: max,
    experienceYears: job.yeuCauKinhNghiem,
    level: job.capBac,
    city: job.thanhPho,
    jobType: job.loaiHinh,
    workModel: job.hinhThucLamViec,
    status: mappedStatus,
    postedAt: job.ngayDang.toISOString(),
    deadline: job.ngayHetHan ? job.ngayHetHan.toISOString() : null,
    updatedAt: job.ngayCapNhat.toISOString(),
    views: job.luotXem,
    applicationsCount: job._count.donXinViecs,
    skills: job.congViecKyNangs.map((ck) => ({
      id: ck.kyNang.maKyNang,
      name: ck.kyNang.tenKyNang,
    })),
    branch: job.chiNhanh
      ? {
          id: job.chiNhanh.maChiNhanh,
          city: job.chiNhanh.thanhPho,
          address: job.chiNhanh.diaChi,
        }
      : null,
    isExpired,
    hiddenByAdmin: Boolean(job.anBoiAdmin),
    ownerHrId: job.maNTD,
    ownerHrName:
      job.nhaTuyenDung?.hoTen?.trim() ||
      job.nhaTuyenDung?.taiKhoan?.email ||
      undefined,
    isOwnedByCurrentHr: currentMaNTD ? job.maNTD === currentMaNTD : undefined,
  };
}

export function formatEmployerJobDetail(
  job: EmployerJobListPayload,
  currentMaNTD?: string,
): EmployerJobDetailResponse {
  const isExpired = job.ngayHetHan
    ? new Date(job.ngayHetHan) < new Date()
    : false;

  return {
    maCongViec: job.maCongViec,
    tenCongViec: job.tenCongViec,
    slug: job.slug,
    moTa: job.moTa,
    yeuCauCongViec: job.yeuCauCongViec,
    phucLoi: job.phucLoi,
    mucLuongToiThieu: job.mucLuongToiThieu
      ? Number(job.mucLuongToiThieu)
      : null,
    mucLuongToiDa: job.mucLuongToiDa ? Number(job.mucLuongToiDa) : null,
    yeuCauKinhNghiem: job.yeuCauKinhNghiem,
    capBac: job.capBac,
    thanhPho: job.thanhPho,
    loaiHinh: job.loaiHinh,
    hinhThucLamViec: job.hinhThucLamViec,
    ngayDang: job.ngayDang.toISOString(),
    ngayHetHan: job.ngayHetHan ? job.ngayHetHan.toISOString() : null,
    ngayCapNhat: job.ngayCapNhat.toISOString(),
    luotXem: job.luotXem,
    trangThai: job.trangThai,
    maChiNhanh: job.maChiNhanh,
    kyNangs: job.congViecKyNangs.map((ck) => ck.maKyNang),
    skills: job.congViecKyNangs.map((ck) => ({
      id: ck.kyNang.maKyNang,
      name: ck.kyNang.tenKyNang,
    })),
    branch: job.chiNhanh
      ? {
          id: job.chiNhanh.maChiNhanh,
          city: job.chiNhanh.thanhPho,
          address: job.chiNhanh.diaChi,
        }
      : null,
    applicationsCount: job._count.donXinViecs,
    isExpired,
    hiddenByAdmin: Boolean(job.anBoiAdmin),
    ownerHrId: job.maNTD,
    ownerHrName:
      job.nhaTuyenDung?.hoTen?.trim() ||
      job.nhaTuyenDung?.taiKhoan?.email ||
      undefined,
    isOwnedByCurrentHr: currentMaNTD ? job.maNTD === currentMaNTD : undefined,
  };
}
