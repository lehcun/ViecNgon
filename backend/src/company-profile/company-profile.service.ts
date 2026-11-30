import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type {
  CompanyProfilePostItem,
  CompanyProfileResponse,
  CompanyProfileReviewItem,
  CompanyProfileStats,
  UpdateCompanyProfileResponse,
  UpsertCompanyBranchPayload,
} from '@viecngon/types';
import {
  sanitizePlainText,
  stripHtml,
} from '../common/utils/sanitize-html.util';
import { PrismaService } from '../prisma/prisma.service';
import { COMPANY_PROFILE_CONSTANTS } from './company-profile.constants';
import {
  buildCompanyUpdatePayload,
  buildHrUpdatePayload,
  calculateCompanyCompletion,
  type CompanyWithBranches,
  mapCompanyBranches,
  mapCompanyInfo,
  mapCompanyPosts,
  mapHrInfo,
  RECRUITER_PROFILE_INCLUDE,
  truncateProfileText,
} from './company-profile.mapper';
import {
  CreateCompanyPostDto,
  UpdateCompanyPostDto,
} from './dto/company-post.dto';
import { UpdateCompanyProfileDto } from './dto/update-company-profile.dto';

@Injectable()
export class CompanyProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async getCompanyProfile(userId: string): Promise<CompanyProfileResponse> {
    const recruiter = await this.prisma.nhaTuyenDung.findUnique({
      where: { maTaiKhoan: userId },
      include: RECRUITER_PROFILE_INCLUDE,
    });

    if (!recruiter || !recruiter.congTy) {
      throw new NotFoundException(
        'Không tìm thấy hồ sơ doanh nghiệp liên kết với tài khoản này.',
      );
    }

    const { congTy } = recruiter;
    const { reviews, stats } = await this.getCompanyReviewsAndStats(congTy);

    return {
      company: mapCompanyInfo(congTy),
      hr: mapHrInfo(recruiter),
      branches: mapCompanyBranches(congTy),
      posts: mapCompanyPosts(congTy),
      reviews,
      completion: calculateCompanyCompletion(congTy),
      stats,
    };
  }

  async createCompanyPost(
    userId: string,
    dto: CreateCompanyPostDto,
  ): Promise<CompanyProfilePostItem> {
    const recruiter = await this.prisma.nhaTuyenDung.findUnique({
      where: { maTaiKhoan: userId },
      select: { maCongTy: true },
    });
    if (!recruiter) {
      throw new NotFoundException(
        'Không tìm thấy tài khoản nhà tuyển dụng trong hệ thống.',
      );
    }

    const tieuDe = truncateProfileText(stripHtml(dto.tieuDe), 255);
    const noiDung = sanitizePlainText(dto.noiDung);
    if (!tieuDe || !noiDung) {
      throw new BadRequestException(
        'Tiêu đề và nội dung bài viết không được để trống.',
      );
    }

    const created = await this.prisma.baiViet.create({
      data: {
        maCongTy: recruiter.maCongTy,
        tieuDe,
        anhBiaUrl: truncateProfileText(dto.anhBiaUrl, 255),
        noiDung,
      },
    });

    return {
      maBaiViet: created.maBaiViet,
      tieuDe: created.tieuDe,
      anhBiaUrl: created.anhBiaUrl ?? null,
      noiDung: created.noiDung,
      ngayDang: created.ngayDang,
    };
  }

  async updateCompanyPost(
    userId: string,
    postId: string,
    dto: UpdateCompanyPostDto,
  ): Promise<CompanyProfilePostItem> {
    const recruiter = await this.prisma.nhaTuyenDung.findUnique({
      where: { maTaiKhoan: userId },
      select: { maCongTy: true },
    });
    if (!recruiter) {
      throw new NotFoundException(
        'Không tìm thấy tài khoản nhà tuyển dụng trong hệ thống.',
      );
    }

    const existing = await this.prisma.baiViet.findFirst({
      where: { maBaiViet: postId, maCongTy: recruiter.maCongTy },
      select: { maBaiViet: true },
    });
    if (!existing) {
      throw new NotFoundException(
        'Không tìm thấy bài viết thuộc doanh nghiệp của bạn.',
      );
    }

    const data: Prisma.BaiVietUpdateInput = {};
    if (dto.tieuDe !== undefined) {
      const tieuDe = truncateProfileText(stripHtml(dto.tieuDe), 255);
      if (!tieuDe) {
        throw new BadRequestException('Tiêu đề bài viết không được để trống.');
      }
      data.tieuDe = tieuDe;
    }
    if (dto.anhBiaUrl !== undefined) {
      data.anhBiaUrl = truncateProfileText(dto.anhBiaUrl, 255);
    }
    if (dto.noiDung !== undefined) {
      const noiDung = sanitizePlainText(dto.noiDung);
      if (!noiDung) {
        throw new BadRequestException('Nội dung bài viết không được để trống.');
      }
      data.noiDung = noiDung;
    }

    if (Object.keys(data).length === 0) {
      throw new BadRequestException(
        'Không có dữ liệu hợp lệ nào để cập nhật bài viết.',
      );
    }

    const updated = await this.prisma.baiViet.update({
      where: { maBaiViet: postId },
      data,
    });

    return {
      maBaiViet: updated.maBaiViet,
      tieuDe: updated.tieuDe,
      anhBiaUrl: updated.anhBiaUrl ?? null,
      noiDung: updated.noiDung,
      ngayDang: updated.ngayDang,
    };
  }

  async deleteCompanyPost(
    userId: string,
    postId: string,
  ): Promise<{ message: string; deletedId: string }> {
    const recruiter = await this.prisma.nhaTuyenDung.findUnique({
      where: { maTaiKhoan: userId },
      select: { maCongTy: true },
    });
    if (!recruiter) {
      throw new NotFoundException(
        'Không tìm thấy tài khoản nhà tuyển dụng trong hệ thống.',
      );
    }

    const existing = await this.prisma.baiViet.findFirst({
      where: { maBaiViet: postId, maCongTy: recruiter.maCongTy },
      select: { maBaiViet: true },
    });
    if (!existing) {
      throw new NotFoundException(
        'Không tìm thấy bài viết thuộc doanh nghiệp của bạn.',
      );
    }

    await this.prisma.baiViet.delete({ where: { maBaiViet: postId } });
    return { message: 'Đã xóa bài viết thành công.', deletedId: postId };
  }

  async updateCompanyProfile(
    userId: string,
    dto: UpdateCompanyProfileDto,
  ): Promise<UpdateCompanyProfileResponse> {
    const recruiter = await this.prisma.nhaTuyenDung.findUnique({
      where: { maTaiKhoan: userId },
      select: { maNTD: true, maCongTy: true },
    });
    if (!recruiter) {
      throw new NotFoundException(
        'Không tìm thấy tài khoản nhà tuyển dụng trong hệ thống.',
      );
    }

    const companyUpdateData = dto.company
      ? buildCompanyUpdatePayload(dto.company)
      : null;
    const hrUpdateData = dto.hr ? buildHrUpdatePayload(dto.hr) : null;
    const hasBranchUpdates = Array.isArray(dto.branches);
    const hasCompanyUpdates =
      companyUpdateData !== null && Object.keys(companyUpdateData).length > 0;
    const hasHrUpdates =
      hrUpdateData !== null && Object.keys(hrUpdateData).length > 0;

    if (!hasCompanyUpdates && !hasHrUpdates && !hasBranchUpdates) {
      throw new BadRequestException(
        'Không có dữ liệu hợp lệ nào được gửi lên để cập nhật.',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      if (hasCompanyUpdates && companyUpdateData) {
        await tx.congTy.update({
          where: { maCongTy: recruiter.maCongTy },
          data: companyUpdateData,
        });
      }
      if (hasHrUpdates && hrUpdateData) {
        await tx.nhaTuyenDung.update({
          where: { maNTD: recruiter.maNTD },
          data: hrUpdateData,
        });
      }
      if (hasBranchUpdates && dto.branches) {
        await this.syncCompanyBranches(tx, recruiter.maCongTy, dto.branches);
      }
    });

    return {
      message: 'Cập nhật hồ sơ doanh nghiệp thành công.',
      data: await this.getCompanyProfile(userId),
    };
  }

  private async syncCompanyBranches(
    tx: Prisma.TransactionClient,
    maCongTy: string,
    branches: UpsertCompanyBranchPayload[],
  ): Promise<void> {
    const existing = await tx.chiNhanh.findMany({
      where: { maCongTy },
      select: { maChiNhanh: true },
    });
    const existingIds = new Set(existing.map((b) => b.maChiNhanh));
    const keepIds = new Set(
      branches
        .map((b) => b.maChiNhanh)
        .filter((id): id is string => Boolean(id && existingIds.has(id))),
    );
    const deletedIds = Array.from(existingIds).filter((id) => !keepIds.has(id));

    if (deletedIds.length > 0) {
      await tx.congViec.updateMany({
        where: { maChiNhanh: { in: deletedIds } },
        data: { maChiNhanh: null },
      });
      await tx.chiNhanh.deleteMany({
        where: { maCongTy, maChiNhanh: { in: deletedIds } },
      });
    }

    for (const branch of branches) {
      const thanhPho = truncateProfileText(branch.thanhPho, 100);
      const diaChi = truncateProfileText(branch.diaChi, 255);
      if (!thanhPho || !diaChi) continue;

      const data = {
        thanhPho,
        diaChi,
        mapUrl: truncateProfileText(branch.mapUrl, 500),
        viDo:
          typeof branch.viDo === 'number' && Number.isFinite(branch.viDo)
            ? branch.viDo
            : null,
        kinhDo:
          typeof branch.kinhDo === 'number' && Number.isFinite(branch.kinhDo)
            ? branch.kinhDo
            : null,
      };

      if (branch.maChiNhanh && existingIds.has(branch.maChiNhanh)) {
        await tx.chiNhanh.update({
          where: { maChiNhanh: branch.maChiNhanh },
          data,
        });
      } else {
        await tx.chiNhanh.create({ data: { maCongTy, ...data } });
      }
    }
  }

  private async getCompanyReviewsAndStats(
    congTy: CompanyWithBranches,
  ): Promise<{
    reviews: CompanyProfileReviewItem[];
    stats: CompanyProfileStats;
  }> {
    const now = new Date();
    const reviewWhere = {
      maDoiTuongDuocDanhGia: congTy.maCongTy,
      loaiDoiTuong: COMPANY_PROFILE_CONSTANTS.REVIEW_TARGET_COMPANY,
      trangThai: 'DA_DUYET',
      deletedAt: null,
    };

    const [rawReviews, reviewAggregate, recommendCount, totalActiveJobs] =
      await Promise.all([
        this.prisma.danhGia.findMany({
          where: reviewWhere,
          orderBy: { ngayDanhGia: 'desc' },
          take: 30,
        }),
        this.prisma.danhGia.aggregate({
          where: reviewWhere,
          _avg: { rating: true },
          _count: { _all: true },
        }),
        this.prisma.danhGia.count({
          where: { ...reviewWhere, khuyenLamViec: true },
        }),
        this.prisma.congViec.count({
          where: {
            nhaTuyenDung: { maCongTy: congTy.maCongTy },
            trangThai: { in: ['Đang tuyển', 'DA_DUYET'] },
            deletedAt: null,
            OR: [{ ngayHetHan: null }, { ngayHetHan: { gte: now } }],
          },
        }),
      ]);

    const reviews: CompanyProfileReviewItem[] = rawReviews.map((review) => ({
      id: review.maDanhGia,
      title: review.tieuDe?.trim() || 'Đánh giá môi trường làm việc',
      content: review.noiDung ?? null,
      pros: review.noiDungUuDiem ?? null,
      cons: review.noiDungCaiThien ?? null,
      rating: review.rating !== null ? Number(review.rating) : 5,
      recommend: review.khuyenLamViec ?? true,
      createdAt: review.ngayDanhGia,
    }));

    const totalReviews = reviewAggregate._count._all;
    const avgDecimal = reviewAggregate._avg.rating;
    const averageRating =
      avgDecimal !== null ? Math.round(avgDecimal.toNumber() * 10) / 10 : null;
    const recommendPercent =
      totalReviews > 0
        ? Math.round((recommendCount / totalReviews) * 100)
        : null;

    return {
      reviews,
      stats: {
        totalBranches: congTy.chiNhanhs.length,
        averageRating,
        totalReviews,
        recommendPercent,
        totalPosts: congTy._count?.baiViets ?? congTy.baiViets.length,
        totalActiveJobs,
        followerCount: congTy._count?.nguoiTheoDois ?? 0,
      },
    };
  }
}
