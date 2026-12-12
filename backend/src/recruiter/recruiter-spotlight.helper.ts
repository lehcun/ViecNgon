import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import type { SpotlightBannerConfigResponse } from '@viecngon/types';
import type {
  CloudinaryService,
  UploadedBinaryFile,
} from 'src/cloudinary/cloudinary.service';
import { stripCompanyHtml } from 'src/company/company.mapper';
import {
  assertEmployerOwner,
  getEmployerContext,
} from '../common/utils/employer-scope.helper';
import type { PrismaService } from '../prisma/prisma.service';
import type { UpdateSpotlightBannerDto } from './dto/update-spotlight-banner.dto';
import { getVnStartOfToday } from './recruiter-seat-limit.helper';

const ACTIVE_SPOTLIGHT_JOB_STATUS = 'DA_DUYET';

async function getRecruiterCompanyAndDiamondAccess(
  prisma: PrismaService,
  userId: string,
) {
  const recruiter = await prisma.nhaTuyenDung.findUnique({
    where: { maTaiKhoan: userId },
    include: { congTy: true },
  });

  if (!recruiter) {
    throw new NotFoundException('Không tìm thấy thông tin nhà tuyển dụng.');
  }
  if (!recruiter.maCongTy || !recruiter.congTy) {
    throw new BadRequestException('Tài khoản chưa liên kết thông tin công ty.');
  }

  const startOfToday = getVnStartOfToday();
  const activeDiamond = await prisma.muaQuangCao.findFirst({
    where: {
      nhaTuyenDung: { maCongTy: recruiter.maCongTy },
      trangThai: { in: ['Đang chạy', 'DANG_CHAY'] },
      ngayKetThuc: { gte: startOfToday },
      goiQuangCao: { capDoUuTien: { gte: 4 } },
    },
    select: { maMua: true },
  });

  return {
    recruiter,
    company: recruiter.congTy,
    hasDiamondAccess: Boolean(activeDiamond),
    startOfToday,
  };
}

export async function getSpotlightBannerConfigHelper(
  prisma: PrismaService,
  userId: string,
): Promise<SpotlightBannerConfigResponse> {
  const { company, hasDiamondAccess, startOfToday } =
    await getRecruiterCompanyAndDiamondAccess(prisma, userId);

  const activeJobs = await prisma.congViec.findMany({
    where: {
      nhaTuyenDung: { maCongTy: company.maCongTy },
      trangThai: ACTIVE_SPOTLIGHT_JOB_STATUS,
      deletedAt: null,
      OR: [{ ngayHetHan: null }, { ngayHetHan: { gte: startOfToday } }],
    },
    orderBy: [{ doUuTien: 'desc' }, { ngayDang: 'desc' }],
    select: {
      maCongViec: true,
      tenCongViec: true,
      slug: true,
      thanhPho: true,
    },
  });

  const availableJobs = activeJobs.map((job) => ({
    id: job.maCongViec,
    title: job.tenCongViec,
    slug: job.slug,
    city: job.thanhPho,
  }));

  const availableIdSet = new Set(availableJobs.map((j) => j.id));
  let selectedJobIds = availableJobs.slice(0, 3).map((j) => j.id);

  if (
    company.bannerJobIdsJson !== null &&
    company.bannerJobIdsJson !== undefined
  ) {
    try {
      const parsed: unknown = JSON.parse(company.bannerJobIdsJson);
      if (Array.isArray(parsed)) {
        selectedJobIds = parsed
          .filter(
            (id): id is string =>
              typeof id === 'string' && availableIdSet.has(id),
          )
          .slice(0, 5);
      }
    } catch {
      selectedJobIds = availableJobs.slice(0, 3).map((j) => j.id);
    }
  }

  const defaultTagline =
    stripCompanyHtml(company.linhVuc) ||
    stripCompanyHtml(company.chuyenMon) ||
    'Doanh nghiệp công nghệ nổi bật đang mở tuyển kỹ sư IT';

  return {
    hasDiamondAccess,
    companyId: company.maCongTy,
    companyName: company.tenCongTy,
    slug: company.slug,
    logo: company.logoUrl,
    defaultCity: company.thanhPho,
    defaultTagline,
    bannerCoverUrl: company.bannerCoverUrl || null,
    bannerCity: company.bannerCity || company.thanhPho || '',
    bannerTagline: company.bannerTagline || defaultTagline,
    bannerBadgeText: company.bannerBadgeText || 'TOP HIRING',
    selectedJobIds,
    availableJobs,
    activeJobsCount: availableJobs.length,
  };
}

export async function updateSpotlightBannerHelper(
  prisma: PrismaService,
  userId: string,
  dto: UpdateSpotlightBannerDto,
): Promise<SpotlightBannerConfigResponse> {
  assertEmployerOwner(
    await getEmployerContext(prisma, userId),
    'cấu hình Banner Nhà Tuyển Dụng Nổi Bật',
  );
  const { company, hasDiamondAccess, startOfToday } =
    await getRecruiterCompanyAndDiamondAccess(prisma, userId);

  if (!hasDiamondAccess) {
    throw new ForbiddenException(
      'Chỉ doanh nghiệp đang sử dụng Gói Kim Cương mới được tùy chỉnh Banner Nhà Tuyển Dụng Nổi Bật.',
    );
  }

  await prisma.$transaction(async (tx) => {
    const updateData: {
      bannerCoverUrl?: string | null;
      bannerCity?: string | null;
      bannerTagline?: string | null;
      bannerBadgeText?: string | null;
      bannerJobIdsJson?: string | null;
    } = {};

    if (dto.bannerCoverUrl !== undefined) {
      const cleanUrl = dto.bannerCoverUrl?.trim() || null;
      updateData.bannerCoverUrl = cleanUrl ? cleanUrl.slice(0, 255) : null;
    }
    if (dto.bannerCity !== undefined) {
      const cleanCity = dto.bannerCity?.trim() || null;
      updateData.bannerCity = cleanCity ? cleanCity.slice(0, 100) : null;
    }
    if (dto.bannerTagline !== undefined) {
      const cleanTagline = stripCompanyHtml(dto.bannerTagline);
      updateData.bannerTagline = cleanTagline
        ? cleanTagline.slice(0, 200)
        : null;
    }
    if (dto.bannerBadgeText !== undefined) {
      const cleanBadge = stripCompanyHtml(dto.bannerBadgeText);
      updateData.bannerBadgeText = cleanBadge ? cleanBadge.slice(0, 40) : null;
    }
    if (dto.selectedJobIds !== undefined) {
      const dedupedIds = Array.from(
        new Set(
          dto.selectedJobIds
            .map((id) => (typeof id === 'string' ? id.trim() : ''))
            .filter(Boolean),
        ),
      ).slice(0, 5);

      if (dedupedIds.length === 0) {
        updateData.bannerJobIdsJson = JSON.stringify([]);
      } else {
        const ownedJobs = await tx.congViec.findMany({
          where: {
            maCongViec: { in: dedupedIds },
            nhaTuyenDung: { maCongTy: company.maCongTy },
            trangThai: ACTIVE_SPOTLIGHT_JOB_STATUS,
            deletedAt: null,
            OR: [{ ngayHetHan: null }, { ngayHetHan: { gte: startOfToday } }],
          },
          select: { maCongViec: true },
        });
        const ownedSet = new Set(ownedJobs.map((j) => j.maCongViec));
        updateData.bannerJobIdsJson = JSON.stringify(
          dedupedIds.filter((id) => ownedSet.has(id)),
        );
      }
    }

    await tx.congTy.update({
      where: { maCongTy: company.maCongTy },
      data: updateData,
    });
  });

  return getSpotlightBannerConfigHelper(prisma, userId);
}

export async function uploadSpotlightBannerCoverHelper(
  prisma: PrismaService,
  cloudinaryService: CloudinaryService,
  userId: string,
  file: UploadedBinaryFile,
) {
  assertEmployerOwner(
    await getEmployerContext(prisma, userId),
    'cấu hình Banner Nhà Tuyển Dụng Nổi Bật',
  );
  const { hasDiamondAccess } = await getRecruiterCompanyAndDiamondAccess(
    prisma,
    userId,
  );

  if (!hasDiamondAccess) {
    throw new ForbiddenException(
      'Chỉ doanh nghiệp đang sử dụng Gói Kim Cương mới được tải ảnh Banner.',
    );
  }

  const url = await cloudinaryService.uploadImage(file, 'viecngon_banners');
  return { url };
}
