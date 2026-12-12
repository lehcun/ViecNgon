import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  CompanyDetailResponse,
  CompanyDirectoryResponse,
  CompanyFollowResponse,
  EmployerLandingDataResponse,
  FeaturedEmployerBannerItem,
  FormattedTopCompany,
  SitemapSlugItem,
} from '@viecngon/types';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  getVnStartOfToday,
  isPrismaErrorCode,
} from 'src/recruiter/recruiter-seat-limit.helper';
import { getCompanyDetailBySlugHelper } from './company-detail.helper';
import {
  getCompanyDirectoryHelper,
  getCompanySitemapSlugsHelper,
} from './company-directory.helper';
import { parsePackageBenefits, stripCompanyHtml } from './company.mapper';
import type { QueryCompaniesDto } from './dto/query-companies.dto';

const ACTIVE_JOB_STATUS = 'DA_DUYET';

@Injectable()
export class CompanyService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.congTy.findMany({});
  }

  async getCompaniesWithJobCount() {
    const startOfTodayVN = getVnStartOfToday();
    const activeJobWhere = {
      trangThai: ACTIVE_JOB_STATUS,
      deletedAt: null,
      OR: [{ ngayHetHan: null }, { ngayHetHan: { gte: startOfTodayVN } }],
    };
    const companies = await this.prisma.congTy.findMany({
      where: {
        deletedAt: null,
        trangThaiXacThuc: { not: 'BI_DINH_CHI' },
        OR: [
          { trangThaiXacThuc: 'DA_XAC_THUC' },
          {
            nhaTuyenDungs: {
              some: {
                taiKhoan: { trangThai: 'HOATDONG', deletedAt: null },
              },
            },
          },
        ],
      },
      select: {
        maCongTy: true,
        tenCongTy: true,
        logoUrl: true,
        thanhPho: true,
        slug: true,
        chuyenMon: true,
        nhaTuyenDungs: {
          select: {
            muaQuangCaos: {
              where: {
                trangThai: { in: ['Đang chạy', 'DANG_CHAY'] },
                ngayKetThuc: { gte: startOfTodayVN },
              },
              select: { goiQuangCao: { select: { capDoUuTien: true } } },
            },
            congViecs: {
              where: activeJobWhere,
              select: {
                congViecKyNangs: {
                  select: { kyNang: { select: { tenKyNang: true } } },
                },
              },
            },
            _count: {
              select: {
                congViecs: {
                  where: activeJobWhere,
                },
              },
            },
          },
        },
      },
    });

    return companies
      .map((company) => {
        const totalJobs = company.nhaTuyenDungs.reduce(
          (sum, hr) => sum + (hr._count?.congViecs ?? 0),
          0,
        );
        const maxTier = company.nhaTuyenDungs.reduce((max, hr) => {
          const hrMax = hr.muaQuangCaos.reduce(
            (m, c) => Math.max(m, c.goiQuangCao?.capDoUuTien ?? 0),
            0,
          );
          return Math.max(max, hrMax);
        }, 0);

        const skillCounts = new Map<string, number>();
        for (const hr of company.nhaTuyenDungs) {
          for (const job of hr.congViecs ?? []) {
            for (const item of job.congViecKyNangs ?? []) {
              const name = item.kyNang?.tenKyNang?.trim();
              if (!name) continue;
              skillCounts.set(name, (skillCounts.get(name) ?? 0) + 1);
            }
          }
        }

        let topSkills = Array.from(skillCounts.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 6)
          .map(([name]) => name);

        if (topSkills.length === 0 && company.chuyenMon) {
          topSkills = company.chuyenMon
            .split(/[,;|/]/)
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 6);
        }

        return {
          maxTier,
          formatted: {
            id: company.maCongTy,
            name: company.tenCongTy,
            logo: company.logoUrl,
            location: company.thanhPho,
            slug: company.slug,
            jobs: totalJobs,
            skills: topSkills,
            isTopHiring: maxTier >= 4,
          } satisfies FormattedTopCompany,
        };
      })
      .sort((a, b) => {
        if (b.maxTier !== a.maxTier) return b.maxTier - a.maxTier;
        return b.formatted.jobs - a.formatted.jobs;
      })
      .slice(0, 8)
      .map((item) => item.formatted);
  }

  async getFeaturedBannerEmployers(): Promise<FeaturedEmployerBannerItem[]> {
    const startOfToday = getVnStartOfToday();
    const activeJobWhere = {
      trangThai: ACTIVE_JOB_STATUS,
      deletedAt: null,
      OR: [{ ngayHetHan: null }, { ngayHetHan: { gte: startOfToday } }],
    };

    const companies = await this.prisma.congTy.findMany({
      where: {
        deletedAt: null,
        trangThaiXacThuc: { not: 'BI_DINH_CHI' },
        OR: [
          { trangThaiXacThuc: 'DA_XAC_THUC' },
          {
            nhaTuyenDungs: {
              some: {
                taiKhoan: { trangThai: 'HOATDONG', deletedAt: null },
              },
            },
          },
        ],
        nhaTuyenDungs: {
          some: {
            muaQuangCaos: {
              some: {
                trangThai: { in: ['Đang chạy', 'DANG_CHAY'] },
                ngayKetThuc: { gte: startOfToday },
                goiQuangCao: { capDoUuTien: { gte: 4 } },
              },
            },
          },
        },
      },
      orderBy: { maCongTy: 'asc' },
      select: {
        maCongTy: true,
        tenCongTy: true,
        slug: true,
        logoUrl: true,
        thanhPho: true,
        chuyenMon: true,
        linhVuc: true,
        bannerCoverUrl: true,
        bannerCity: true,
        bannerTagline: true,
        bannerBadgeText: true,
        bannerJobIdsJson: true,
        nhaTuyenDungs: {
          select: {
            _count: {
              select: {
                congViecs: { where: activeJobWhere },
              },
            },
            congViecs: {
              where: activeJobWhere,
              orderBy: [{ doUuTien: 'desc' }, { ngayDang: 'desc' }],
              take: 20,
              select: { maCongViec: true, tenCongViec: true, slug: true },
            },
          },
        },
      },
    });

    return companies.map((company) => {
      const uniqueJobsMap = new Map<
        string,
        { id: string; title: string; slug: string }
      >();
      for (const hr of company.nhaTuyenDungs) {
        for (const job of hr.congViecs || []) {
          if (!uniqueJobsMap.has(job.maCongViec)) {
            uniqueJobsMap.set(job.maCongViec, {
              id: job.maCongViec,
              title: job.tenCongViec,
              slug: job.slug,
            });
          }
        }
      }

      const allActiveJobs = Array.from(uniqueJobsMap.values());
      let featuredJobs = allActiveJobs.slice(0, 3);
      if (
        company.bannerJobIdsJson !== null &&
        company.bannerJobIdsJson !== undefined
      ) {
        try {
          const parsedIds: unknown = JSON.parse(company.bannerJobIdsJson);
          if (Array.isArray(parsedIds)) {
            featuredJobs = parsedIds
              .filter((id): id is string => typeof id === 'string')
              .map((id) => uniqueJobsMap.get(id))
              .filter(
                (item): item is { id: string; title: string; slug: string } =>
                  Boolean(item),
              )
              .slice(0, 5);
          }
        } catch {
          featuredJobs = allActiveJobs.slice(0, 3);
        }
      }

      return {
        companyId: company.maCongTy,
        companyName: company.tenCongTy,
        slug: company.slug,
        logo: company.logoUrl,
        city: company.bannerCity?.trim() || company.thanhPho,
        tagline:
          stripCompanyHtml(company.bannerTagline) ||
          stripCompanyHtml(company.linhVuc) ||
          stripCompanyHtml(company.chuyenMon) ||
          'Doanh nghiệp công nghệ nổi bật đang mở tuyển kỹ sư IT',
        bannerCoverUrl: company.bannerCoverUrl || null,
        bannerBadgeText: company.bannerBadgeText?.trim() || 'TOP HIRING',
        activeJobsCount: company.nhaTuyenDungs.reduce(
          (sum, hr) => sum + (hr._count?.congViecs ?? 0),
          0,
        ),
        featuredJobs,
      };
    });
  }

  async getCompanyDetailBySlug(slug: string): Promise<CompanyDetailResponse> {
    return getCompanyDetailBySlugHelper(this.prisma, slug);
  }

  async getFollowStatus(
    companyId: string,
    userId: string,
  ): Promise<CompanyFollowResponse> {
    const candidate = await this.prisma.ungVien.findUnique({
      where: { maTaiKhoan: userId },
      select: { maUngVien: true },
    });
    if (!candidate) {
      throw new NotFoundException('Không tìm thấy hồ sơ ứng viên');
    }

    const [existing, followerCount] = await Promise.all([
      this.prisma.theoDoiCongTy.findUnique({
        where: {
          maUngVien_maCongTy: {
            maUngVien: candidate.maUngVien,
            maCongTy: companyId,
          },
        },
      }),
      this.prisma.theoDoiCongTy.count({ where: { maCongTy: companyId } }),
    ]);

    return { isFollowing: Boolean(existing), followerCount };
  }

  async toggleFollow(
    companyId: string,
    userId: string,
  ): Promise<CompanyFollowResponse> {
    const [company, candidate] = await Promise.all([
      this.prisma.congTy.findFirst({
        where: { maCongTy: companyId, deletedAt: null },
        select: { maCongTy: true },
      }),
      this.prisma.ungVien.findUnique({
        where: { maTaiKhoan: userId },
        select: { maUngVien: true },
      }),
    ]);

    if (!company) {
      throw new NotFoundException('Không tìm thấy thông tin công ty');
    }
    if (!candidate) {
      throw new NotFoundException('Không tìm thấy hồ sơ ứng viên');
    }

    const key = { maUngVien: candidate.maUngVien, maCongTy: companyId };
    const existing = await this.prisma.theoDoiCongTy.findUnique({
      where: { maUngVien_maCongTy: key },
    });

    let isFollowing: boolean;
    if (existing) {
      try {
        await this.prisma.theoDoiCongTy.delete({
          where: { maUngVien_maCongTy: key },
        });
      } catch (error) {
        if (!isPrismaErrorCode(error, 'P2025')) throw error;
      }
      isFollowing = false;
    } else {
      try {
        await this.prisma.theoDoiCongTy.create({ data: key });
      } catch (error) {
        if (!isPrismaErrorCode(error, 'P2002')) throw error;
      }
      isFollowing = true;
    }

    const followerCount = await this.prisma.theoDoiCongTy.count({
      where: { maCongTy: companyId },
    });
    return {
      isFollowing,
      followerCount,
      message: isFollowing
        ? 'Đã theo dõi công ty. Bạn sẽ nhận được thông báo khi có việc làm mới!'
        : 'Đã bỏ theo dõi công ty.',
    };
  }

  async getEmployerLandingData(): Promise<EmployerLandingDataResponse> {
    const startOfTodayVN = getVnStartOfToday();
    const activeJobWhere = {
      trangThai: ACTIVE_JOB_STATUS,
      deletedAt: null,
      OR: [{ ngayHetHan: null }, { ngayHetHan: { gte: startOfTodayVN } }],
    };

    const [
      candidatesCount,
      companiesCount,
      activeJobsCount,
      packages,
      partnerCompanies,
    ] = await Promise.all([
      this.prisma.taiKhoan.count({
        where: { vaiTro: 'UNGVIEN', deletedAt: null },
      }),
      this.prisma.congTy.count({
        where: { deletedAt: null, trangThaiXacThuc: { not: 'BI_DINH_CHI' } },
      }),
      this.prisma.congViec.count({
        where: activeJobWhere,
      }),
      this.prisma.goiQuangCao.findMany({
        where: { trangThai: 'HOATDONG' },
        orderBy: { capDoUuTien: 'asc' },
        select: {
          maGoi: true,
          tieuDe: true,
          gia: true,
          thoiGianHieuLuc: true,
          soLuotDangTin: true,
          capDoUuTien: true,
          loaiHuyHieu: true,
          moTaNgan: true,
          quyenLoiJson: true,
        },
      }),
      this.prisma.congTy.findMany({
        where: {
          deletedAt: null,
          trangThaiXacThuc: { not: 'BI_DINH_CHI' },
          logoUrl: { not: null },
        },
        take: 12,
        orderBy: { ngayTao: 'asc' },
        select: {
          maCongTy: true,
          tenCongTy: true,
          slug: true,
          logoUrl: true,
          thanhPho: true,
          nhaTuyenDungs: {
            select: {
              _count: {
                select: {
                  congViecs: {
                    where: activeJobWhere,
                  },
                },
              },
            },
          },
        },
      }),
    ]);

    return {
      stats: { candidatesCount, companiesCount, activeJobsCount },
      packages: packages.map((pkg) => ({
        maGoi: pkg.maGoi,
        tieuDe: pkg.tieuDe,
        gia: Number(pkg.gia ?? 0),
        thoiGianHieuLuc: pkg.thoiGianHieuLuc ?? 30,
        soLuotDangTin: pkg.soLuotDangTin ?? 1,
        capDoUuTien: pkg.capDoUuTien,
        loaiHuyHieu: pkg.loaiHuyHieu,
        moTaNgan: pkg.moTaNgan,
        quyenLois: parsePackageBenefits(pkg.quyenLoiJson),
      })),
      partners: partnerCompanies.map((comp) => ({
        maCongTy: comp.maCongTy,
        tenCongTy: comp.tenCongTy,
        slug: comp.slug,
        logoUrl: comp.logoUrl,
        thanhPho: comp.thanhPho,
        jobsCount: comp.nhaTuyenDungs.reduce(
          (sum, hr) => sum + hr._count.congViecs,
          0,
        ),
      })),
    };
  }

  async getCompaniesDirectory(
    query: QueryCompaniesDto,
  ): Promise<CompanyDirectoryResponse> {
    return getCompanyDirectoryHelper(this.prisma, query);
  }

  async getSitemapSlugs(): Promise<SitemapSlugItem[]> {
    return getCompanySitemapSlugsHelper(this.prisma);
  }
}
