import { NotFoundException } from '@nestjs/common';
import type {
  CompanyActiveJobItem,
  CompanyBranchDetailItem,
  CompanyDetailResponse,
  CompanyPostItem,
  CompanyReviewItem,
} from '@viecngon/types';
import { formatSalaryDisplay } from 'src/common/utils/format-salary';
import { PrismaService } from 'src/prisma/prisma.service';
import { getVnStartOfToday } from 'src/recruiter/recruiter-seat-limit.helper';
import { fetchCompanyDetailRecord } from './company-detail-query.helper';
import {
  buildCitiesDisplay,
  type CompanyDetailBranchRow,
  type CompanyDetailJobRow,
  type CompanyDetailPostRow,
  extractBenefitHighlights,
  formatCityLabel,
  parseAwards,
  parseSectionImages,
  resolvePromotionBadge,
} from './company.mapper';

export async function getCompanyDetailBySlugHelper(
  prisma: PrismaService,
  slug: string,
): Promise<CompanyDetailResponse> {
  const startOfTodayVN = getVnStartOfToday();
  const company = await fetchCompanyDetailRecord(prisma, slug, startOfTodayVN);
  if (!company) {
    throw new NotFoundException('Không tìm thấy thông tin công ty này');
  }

  const reviewWhere = {
    maDoiTuongDuocDanhGia: company.maCongTy,
    loaiDoiTuong: 'CONGTY',
    trangThai: 'DA_DUYET',
    deletedAt: null,
  };

  const [rawReviewsRes, reviewAggregate, recommendCountRes] = await Promise.all(
    [
      prisma.danhGia.findMany({
        where: reviewWhere,
        orderBy: { ngayDanhGia: 'desc' },
        take: 30,
      }),
      prisma.danhGia.aggregate({
        where: reviewWhere,
        _avg: { rating: true },
        _count: { _all: true },
      }),
      prisma.danhGia.count({
        where: { ...reviewWhere, khuyenLamViec: true },
      }),
    ],
  );

  const rawReviews = rawReviewsRes ?? [];
  const reviews: CompanyReviewItem[] = rawReviews.map((review) => ({
    id: review.maDanhGia,
    title: review.tieuDe?.trim() || 'Đánh giá môi trường làm việc',
    content: review.noiDung ?? null,
    pros: review.noiDungUuDiem ?? null,
    cons: review.noiDungCaiThien ?? null,
    rating: review.rating !== null ? Number(review.rating) : 5,
    recommend: review.khuyenLamViec ?? true,
    createdAt: review.ngayDanhGia,
  }));

  const hasAggregate = typeof reviewAggregate?._count?._all === 'number';
  const totalReviews = hasAggregate
    ? reviewAggregate._count._all
    : reviews.length;
  const avgRaw = hasAggregate
    ? reviewAggregate._avg?.rating
    : reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : null;
  const averageRating =
    totalReviews > 0 && avgRaw !== null && avgRaw !== undefined
      ? Math.round(Number(avgRaw) * 10) / 10
      : 0;
  const recommendTotal = hasAggregate
    ? (recommendCountRes ?? 0)
    : reviews.filter((r) => r.recommend).length;
  const recommendPercent =
    totalReviews > 0 ? Math.round((recommendTotal / totalReviews) * 100) : 0;

  const allActiveJobs: CompanyActiveJobItem[] = (company.nhaTuyenDungs ?? [])
    .flatMap((hr): CompanyDetailJobRow[] => hr.congViecs ?? [])
    .sort((a, b) => {
      const pDiff = (b.doUuTien ?? 0) - (a.doUuTien ?? 0);
      if (pDiff !== 0) return pDiff;
      return new Date(b.ngayDang).getTime() - new Date(a.ngayDang).getTime();
    })
    .map((job) => {
      const priorityLevel = job.doUuTien ?? 0;
      return {
        id: job.maCongViec,
        title: job.tenCongViec,
        slug: job.slug,
        salaryDisplay: formatSalaryDisplay(
          job.mucLuongToiThieu,
          job.mucLuongToiDa,
        ),
        location: job.thanhPho,
        workModel: job.hinhThucLamViec ?? 'Linh hoạt',
        level: job.capBac ?? null,
        priorityLevel,
        promotionBadge: resolvePromotionBadge(job.nhanQuangCao, priorityLevel),
        highlights: extractBenefitHighlights(job.phucLoi),
        postedAt: job.ngayDang,
        benefits: job.phucLoi ?? '',
        skills: (job.congViecKyNangs ?? []).map(
          (cvkn) => cvkn.kyNang.tenKyNang,
        ),
      };
    });

  const mainAddress = company.diaChi?.trim().toLowerCase() ?? '';
  const rawBranches: CompanyDetailBranchRow[] = company.chiNhanhs ?? [];
  const branches: CompanyBranchDetailItem[] =
    rawBranches.length > 0
      ? rawBranches
          .map((branch) => ({
            id: branch.maChiNhanh,
            city: formatCityLabel(branch.thanhPho),
            address: branch.diaChi,
            mapUrl: branch.mapUrl ?? null,
            lat: branch.viDo ?? null,
            lng: branch.kinhDo ?? null,
            isHeadquarters:
              mainAddress !== '' &&
              branch.diaChi.trim().toLowerCase() === mainAddress,
          }))
          .sort((a, b) => Number(b.isHeadquarters) - Number(a.isHeadquarters))
      : company.diaChi || company.thanhPho
        ? [
            {
              id: 'hq-default',
              city: formatCityLabel(company.thanhPho || 'Việt Nam'),
              address: company.diaChi || company.thanhPho || 'Việt Nam',
              mapUrl: null,
              lat: null,
              lng: null,
              isHeadquarters: true,
            },
          ]
        : [];

  const posts: CompanyPostItem[] = (company.baiViets ?? []).map(
    (post: CompanyDetailPostRow): CompanyPostItem => ({
      id: post.maBaiViet,
      title: post.tieuDe,
      coverUrl: post.anhBiaUrl ?? null,
      content: post.noiDung,
      publishedAt: post.ngayDang,
    }),
  );

  const followerCount =
    typeof company._count?.nguoiTheoDois === 'number'
      ? company._count.nguoiTheoDois
      : 0;

  return {
    id: company.maCongTy,
    name: company.tenCongTy,
    logo: company.logoUrl,
    location: company.diaChi,
    citiesDisplay: buildCitiesDisplay(rawBranches, company.thanhPho),
    website: company.website,
    slug: company.slug,
    description: company.moTa,
    benefits: company.phucLoi,
    skills: company.chuyenMon
      ? company.chuyenMon.split(',').map((s) => s.trim())
      : [],
    expertise: company.chuyenMon,
    aboutMe: company.aboutMe,
    country: company.quocGia,
    city: company.thanhPho,
    companyModel: company.moHinhCongTy,
    industry: company.linhVuc,
    size: company.quyMo,
    workingTime: company.thoiGianLamViec,
    otPolicy: company.chinhSachOT,
    awards: parseAwards(company.giaiThuong),
    sectionImages: parseSectionImages(company.hinhAnhCongTyJson),
    branches,
    totalJobs: allActiveJobs.length,
    activeJobs: allActiveJobs,
    reviewSummary: {
      averageRating,
      recommendPercent,
      totalReviews,
      latestReview: reviews[0] ?? null,
    },
    reviews,
    totalPosts:
      typeof company._count?.baiViets === 'number'
        ? company._count.baiViets
        : posts.length,
    posts,
    followerCount,
    isVerified: company.trangThaiXacThuc === 'DA_XAC_THUC',
  };
}
