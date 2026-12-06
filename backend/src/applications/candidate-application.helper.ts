import { BadRequestException } from '@nestjs/common';
import {
  type CandidateProfilePayload,
  formatCandidateProfile,
} from 'src/candidate/candidate.mapper';
import {
  evaluateCvIdentity,
  parseStoredJson,
  type ExtractedCvIdentity,
} from 'src/candidate/utils/cv-identity-check.util';
import {
  MIN_PROFILE_COMPLETION_FOR_CV,
  calculateCandidateProfileCompletion,
} from 'src/candidate/utils/profile-completion.util';
import { PrismaService } from 'src/prisma/prisma.service';
import { normalizeApplicationStatus } from './application-status.helper';
import { CreateDonXinViecDto } from './dto/create-don-xin-viec.dto';

const REAPPLY_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;

function formatDdMmYyyy(date: Date): string {
  const vn = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const d = String(vn.getUTCDate()).padStart(2, '0');
  const m = String(vn.getUTCMonth() + 1).padStart(2, '0');
  const y = vn.getUTCFullYear();
  return `${d}/${m}/${y}`;
}

export async function assertCanReapply(
  prisma: PrismaService,
  maUngVien: string,
  maCongViec: string,
  now: Date = new Date(),
): Promise<void> {
  const latest = await prisma.donXinViec.findFirst({
    where: { maCongViec, maUngVien },
    orderBy: { ngayNop: 'desc' },
  });

  if (!latest) return;

  const canonical = normalizeApplicationStatus(latest.trangThai) ?? 'CHO_DUYET';
  if (canonical !== 'BI_LOAI' && canonical !== 'DA_RUT') {
    throw new BadRequestException('Bạn đã nộp hồ sơ cho công việc này rồi.');
  }

  const anchorDate = latest.ngayRut ?? latest.ngayCapNhat ?? latest.ngayNop;
  const eligibleAt = new Date(anchorDate.getTime() + REAPPLY_COOLDOWN_MS);
  if (now.getTime() < eligibleAt.getTime()) {
    throw new BadRequestException(
      `Bạn có thể ứng tuyển lại vị trí này từ ngày ${formatDdMmYyyy(eligibleAt)}.`,
    );
  }
}

export type CandidateCvSource = CandidateProfilePayload & {
  danhSachFileCv?: Array<{
    maFileCv: string;
    tenFile: string;
    fileUrl: string;
    loaiFile?: string | null;
    extractedIdentityJson?: string | null;
    ngayTaiLen: Date;
  }>;
};

export function resolveApplicationCv(
  candidate: CandidateCvSource,
  dto: CreateDonXinViecDto,
): {
  finalCvUrl: string;
  maFileCv: string | null;
  identityCheckJson: string | null;
} {
  const trimmedUrl = dto.fileCvUrl?.trim();
  const cvFiles = candidate.danhSachFileCv ?? [];

  let selectedFile: (typeof cvFiles)[number] | undefined;
  if (dto.maCvFile) {
    selectedFile = cvFiles.find((f) => f.maFileCv === dto.maCvFile);
    if (!selectedFile) {
      throw new BadRequestException(
        'File CV không tồn tại trong thư viện của bạn.',
      );
    }
  } else if (trimmedUrl) {
    selectedFile = cvFiles.find((f) => f.fileUrl === trimmedUrl);
  }

  const isUploadedPdf =
    Boolean(selectedFile) && (selectedFile?.loaiFile || 'UPLOAD') === 'UPLOAD';
  const isExternalUrl =
    !selectedFile && Boolean(trimmedUrl) && trimmedUrl !== candidate.cvUrl;

  if (!isUploadedPdf && !isExternalUrl) {
    const completion = calculateCandidateProfileCompletion(candidate);
    if (completion < MIN_PROFILE_COMPLETION_FOR_CV) {
      throw new BadRequestException(
        `Hồ sơ của bạn hiện đạt ${completion}%. Cần hoàn thiện tối thiểu ${MIN_PROFILE_COMPLETION_FOR_CV}% để ứng tuyển bằng CV hệ thống, hoặc vui lòng tải lên CV PDF.`,
      );
    }
  }

  const resolvedUrl =
    selectedFile?.fileUrl || trimmedUrl || candidate.cvUrl || undefined;
  if (!resolvedUrl) {
    throw new BadRequestException('Vui lòng cung cấp CV để ứng tuyển.');
  }

  let identityCheckJson: string | null = null;
  if (selectedFile) {
    const source = selectedFile.loaiFile || 'UPLOAD';
    const checkResult = evaluateCvIdentity(
      parseStoredJson<ExtractedCvIdentity>(selectedFile.extractedIdentityJson),
      {
        fullName:
          candidate.tenUngVien || candidate.taiKhoan?.tenNguoiDung || null,
        email: candidate.taiKhoan?.email || null,
        phone: candidate.taiKhoan?.sdt || null,
      },
      source,
    );
    identityCheckJson = JSON.stringify(checkResult);
  }

  return {
    finalCvUrl: resolvedUrl.slice(0, 255),
    maFileCv: selectedFile?.maFileCv ?? null,
    identityCheckJson,
  };
}

export function buildCvSnapshot(
  profile: CandidateProfilePayload,
  now: Date = new Date(),
): string {
  const formatted = formatCandidateProfile(profile);
  return JSON.stringify({
    name: formatted.candidateName,
    profession: formatted.profession,
    yearsOfExperience: formatted.yearsOfExperience,
    personalLink: formatted.personalLink,
    skills: formatted.skills,
    experiences: formatted.experiences,
    educations: formatted.educations,
    certificates: formatted.certificates,
    languages: formatted.languages,
    portfolios: formatted.portfolios,
    profileCompletion: formatted.profileCompletion,
    capturedAt: now.toISOString(),
  });
}
