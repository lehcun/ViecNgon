import { Prisma } from '@prisma/client';
import type { CandidateProfileResponse } from '@viecngon/types';
import { normalizeApplicationStatus } from 'src/applications/application-status.helper';
import { sanitizeCvFileName } from 'src/cloudinary/cloudinary.service';
import { formatSalaryDisplay } from 'src/common/utils/format-salary';
import {
  evaluateCvIdentity,
  parseStoredJson,
  type ExtractedCvIdentity,
} from './utils/cv-identity-check.util';
import { calculateCandidateProfileCompletion } from './utils/profile-completion.util';

export type CandidateProfilePayload = Prisma.UngVienGetPayload<{
  include: {
    taiKhoan: {
      select: {
        email: true;
        sdt: true;
        tenNguoiDung: true;
        provider: true;
        privacyConsentAt: true;
        aiDataConsentAt: true;
      };
    };
    kyNangs: { include: { kyNang: true } };
    kinhNghiems: true;
    hocVans: true;
    chungChis: true;
    ngoaiNgus: true;
    danhSachFileCv: true;
    portfolios: true;
  };
}>;

export type CandidateAppliedJobPayload = Prisma.DonXinViecGetPayload<{
  include: {
    danhGias: {
      select: {
        maDanhGia: true;
        rating: true;
        diemChuyenMon: true;
        diemThaiDo: true;
        diemGiaiQuyetVanDe: true;
        diemPhuHopVanHoa: true;
        ketQuaDanhGia: true;
        tieuDe: true;
        noiDung: true;
        ngayDanhGia: true;
      };
    };
    lichPhongVans: true;
    congViec: {
      include: {
        nhaTuyenDung: {
          include: {
            congTy: {
              select: { tenCongTy: true; logoUrl: true; slug: true };
            };
          };
        };
      };
    };
  };
}>;

export function parseSafeDate(
  dateStr?: string | null,
  fallback?: Date,
): Date | null {
  if (!dateStr || typeof dateStr !== 'string') {
    return fallback ?? null;
  }
  const trimmed = dateStr.trim();
  if (!trimmed) return fallback ?? null;

  let normalized = trimmed;
  const mmYyyyMatch = /^(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (mmYyyyMatch) {
    normalized = `${mmYyyyMatch[2]}-${mmYyyyMatch[1].padStart(2, '0')}-01`;
  } else if (/^\d{4}-\d{1,2}$/.test(trimmed)) {
    const [y, m] = trimmed.split('-');
    normalized = `${y}-${m.padStart(2, '0')}-01`;
  } else if (/^\d{4}$/.test(trimmed)) {
    normalized = `${trimmed}-01-01`;
  }

  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return fallback ?? null;
  }
  const year = parsed.getFullYear();
  if (year < 1950 || year > 2100) {
    return fallback ?? null;
  }
  return parsed;
}

export function truncateText(
  value: string | null | undefined,
  maxLength: number,
): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.length > maxLength ? trimmed.slice(0, maxLength) : trimmed;
}

function formatMonthYear(date: Date | null | undefined): string {
  if (!date) return '';
  return `${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
}

export function formatCandidateProfile(
  profile: CandidateProfilePayload,
): CandidateProfileResponse {
  const defaultFileDb = profile.maFileCvMacDinh
    ? profile.danhSachFileCv.find((f) => f.maFileCv === profile.maFileCvMacDinh)
    : null;

  const defaultCvFile = defaultFileDb
    ? {
        id: defaultFileDb.maFileCv,
        fileName: sanitizeCvFileName(defaultFileDb.tenFile),
        fileUrl: defaultFileDb.fileUrl,
        uploadedAt: defaultFileDb.ngayTaiLen,
      }
    : null;

  return {
    candidateId: profile.maUngVien,
    accountId: profile.maTaiKhoan,
    candidateName: profile.tenUngVien,
    dateOfBirth: profile.ngaySinh,
    gender: profile.gioiTinh,
    yearsOfExperience: profile.soNamKinhNghiem,
    avatarUrl: profile.avatarUrl,
    profession: profile.chuyenMon ?? '',
    cvUrl: profile.cvUrl,
    personalLink: profile.personalLink ?? null,
    openToWork: profile.trangThaiPortfolio === 'ON',
    privacyConsentAt: profile.taiKhoan?.privacyConsentAt
      ? profile.taiKhoan.privacyConsentAt.toISOString()
      : null,
    aiDataConsentAt: profile.taiKhoan?.aiDataConsentAt
      ? profile.taiKhoan.aiDataConsentAt.toISOString()
      : null,
    address: profile.diaChi,
    aboutMe: profile.gioiThieuBanThan,
    defaultCvType: profile.loaiCvMacDinh,
    defaultCvFileId: profile.maFileCvMacDinh,
    defaultCvFile,
    account: {
      email: profile.taiKhoan?.email ?? '',
      userName: profile.taiKhoan?.tenNguoiDung ?? profile.tenUngVien,
      phoneNumber: profile.taiKhoan?.sdt ?? null,
      provider: profile.taiKhoan?.provider ?? 'LOCAL',
    },
    skills: (profile.kyNangs ?? []).map((k) => ({
      skillId: k.maKyNang,
      skillName: k.kyNang?.tenKyNang ?? '',
      level: k.mucDo,
    })),
    experiences: (profile.kinhNghiems ?? []).map((kn) => ({
      id: kn.maKinhNghiem,
      companyName: kn.tenCongTy,
      position: kn.viTri,
      startDate: formatMonthYear(kn.ngayBatDau),
      endDate: formatMonthYear(kn.ngayKetThuc),
      description: kn.moTaChiTiet,
    })),
    educations: (profile.hocVans ?? []).map((hv) => ({
      id: hv.maHocVan,
      schoolName: hv.tenTruong,
      major: hv.nganhHoc,
      startDate: formatMonthYear(hv.ngayBatDau),
      endDate: formatMonthYear(hv.ngayTotNghiep),
      gpa: hv.gpa,
    })),
    certificates: (profile.chungChis ?? []).map((cc) => ({
      id: cc.maChungChi,
      name: cc.tenChungChi,
      organization: cc.toChucCap,
      issueDate: formatMonthYear(cc.ngayCap),
      expirationDate: formatMonthYear(cc.ngayHetHan),
    })),
    languages: (profile.ngoaiNgus ?? []).map((nn) => ({
      id: nn.maNgoaiNgu,
      name: nn.tenNgoaiNgu,
      proficiency: nn.trinhDo,
    })),
    uploadedCvs: (profile.danhSachFileCv ?? []).map((file) => ({
      id: file.maFileCv,
      fileName: sanitizeCvFileName(file.tenFile),
      fileUrl: file.fileUrl,
      uploadedAt: file.ngayTaiLen,
      source: file.loaiFile || 'UPLOAD',
      identityCheck: evaluateCvIdentity(
        parseStoredJson<ExtractedCvIdentity>(file.extractedIdentityJson),
        {
          fullName: profile.tenUngVien || profile.taiKhoan?.tenNguoiDung || null,
          email: profile.taiKhoan?.email || null,
          phone: profile.taiKhoan?.sdt || null,
        },
        file.loaiFile || 'UPLOAD',
      ),
    })),
    portfolios: (profile.portfolios || []).map((p) => ({
      id: p.maPortfolio,
      title: p.tieuDe,
      description: p.moTa,
      projectUrl: p.projectUrl,
    })),
    profileCompletion: calculateCandidateProfileCompletion(profile),
  };
}

export function formatAppliedJobsList(
  applications: CandidateAppliedJobPayload[],
) {
  return applications.map((app) => {
    const job = app.congViec;
    const company = job.nhaTuyenDung?.congTy;
    const canonicalStatus =
      normalizeApplicationStatus(app.trangThai) ?? 'CHO_DUYET';
    const canWithdraw =
      canonicalStatus === 'CHO_DUYET' || canonicalStatus === 'DANG_XEM_XET';
    return {
      applicationId: app.maDon,
      appliedDate: app.ngayNop,
      applicationStatus: app.trangThai,
      cvUrl: app.fileCvUrl,
      withdrawReason: app.lyDoRut ?? null,
      withdrawnAt: app.ngayRut ? app.ngayRut.toISOString() : null,
      canWithdraw,
      sharedEvaluations: (app.danhGias ?? []).map((ev) => ({
        id: ev.maDanhGia,
        rating: Number(ev.rating ?? 0),
        diemChuyenMon: ev.diemChuyenMon ?? 0,
        diemThaiDo: ev.diemThaiDo ?? 0,
        diemGiaiQuyetVanDe: ev.diemGiaiQuyetVanDe ?? 0,
        diemPhuHopVanHoa: ev.diemPhuHopVanHoa ?? 0,
        ketQuaDanhGia: ev.ketQuaDanhGia || 'CAN_NHAC',
        tieuDe: ev.tieuDe ?? '',
        noiDung: ev.noiDung ?? '',
        createdAt: ev.ngayDanhGia.toISOString(),
      })),
      interviews: (app.lichPhongVans ?? []).map((iv) => ({
        id: iv.maLich,
        scheduledAt: iv.thoiGian ? iv.thoiGian.toISOString() : null,
        mode: iv.hinhThuc || 'ONLINE',
        location: iv.diaDiem ?? null,
        meetingLink: iv.linkMeeting ?? null,
        note: iv.ghiChu ?? null,
        status: iv.trangThaiLich,
        candidateResponse: iv.phanHoiUngVien ?? null,
        proposedTime: iv.thoiGianDeXuat ?? null,
        respondedAt: iv.ngayPhanHoi ? iv.ngayPhanHoi.toISOString() : null,
      })),
      job: {
        id: job.maCongViec,
        title: job.tenCongViec,
        slug: job.slug,
        location: job.thanhPho,
        workModel: job.hinhThucLamViec,
        salaryDisplay: formatSalaryDisplay(
          job.mucLuongToiThieu ? Number(job.mucLuongToiThieu) : null,
          job.mucLuongToiDa ? Number(job.mucLuongToiDa) : null,
        ),
        status: job.trangThai,
        deadline: job.ngayHetHan,
        company: company
          ? {
              name: company.tenCongTy,
              logo: company.logoUrl,
              slug: company.slug,
            }
          : null,
      },
    };
  });
}
