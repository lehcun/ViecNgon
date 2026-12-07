import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { AuditLogService } from '../audit/audit-log.service';
import { PrismaService } from '../prisma/prisma.service';
import { isCorporateEmail } from '../common/utils/email-domain.util';
import {
  assertEmployerOwner,
  getEmployerContext,
} from '../common/utils/employer-scope.helper';
import { stripHtmlTags } from '../common/utils/html.util';
import { ResubmitKybDto } from './dto/resubmit-kyb.dto';
import {
  CreateTeamInviteDto,
  DeactivateTeamMemberDto,
  UpdateTeamMemberRoleDto,
} from './dto/team-management.dto';
import { UpdateRecruiterAccountDto } from './dto/update-recruiter-account.dto';
import { UpdateRecruiterDto } from './dto/update-recruiter.dto';
import { UpdateSpotlightBannerDto } from './dto/update-spotlight-banner.dto';
import {
  type CompanyTeamOverviewResponse,
  type EmployerDashboardOverviewResponse,
  type EmployerKybStatusResponse,
  RecruiterJobMetricsResponse,
  SpotlightBannerConfigResponse,
  type TeamInviteItem,
} from '@viecngon/types';
import { GetDashboardOverviewQueryDto } from './dto/get-dashboard-overview-query.dto';
import { buildEmployerDashboardOverview } from './recruiter-dashboard.helper';
import {
  getEmployerKybStatusHelper,
  resubmitEmployerKybHelper,
  updateRecruiterAccountHelper,
} from './recruiter-kyb.helper';
import {
  createTeamInviteHelper,
  revokeTeamInviteHelper,
} from './recruiter-team-invites.helper';
import {
  deactivateTeamMemberHelper,
  reactivateTeamMemberHelper,
  updateTeamMemberRoleHelper,
} from './recruiter-team-members.helper';
import { buildCompanyTeamOverview } from './recruiter-team.helper';
import {
  CloudinaryService,
  type UploadedBinaryFile,
} from 'src/cloudinary/cloudinary.service';

@Injectable()
export class RecruiterService {
  private readonly logger = new Logger(RecruiterService.name);

  constructor(
    private prisma: PrismaService,
    private cloudinaryService: CloudinaryService,
    @Optional() private readonly mailerService?: MailerService,
    @Optional() private readonly auditLog?: AuditLogService,
  ) {}

  // 1. Lấy hồ sơ nhà tuyển dụng (Gộp cả thông tin công ty)
  async getProfile(userId: string) {
    const recruiter = await this.prisma.nhaTuyenDung.findUnique({
      where: { maTaiKhoan: userId },
      include: {
        taiKhoan: {
          select: {
            email: true,
            tenNguoiDung: true,
            sdt: true,
          },
        },
        congTy: true, // Lấy toàn bộ thông tin công ty
        // Lấy danh sách công việc
        congViecs: {
          // Lấy thêm số lượng hồ sơ nộp vào từng công việc
          include: {
            _count: {
              select: { donXinViecs: true },
            },
            congViecKyNangs: {
              select: {
                kyNang: {
                  select: {
                    maKyNang: true,
                    tenKyNang: true,
                  },
                },
              },
            },
            donXinViecs: {
              include: {
                ungVien: {
                  select: {
                    maUngVien: true,
                    tenUngVien: true,
                    avatarUrl: true,
                    chuyenMon: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!recruiter) {
      throw new NotFoundException('Không tìm thấy thông tin nhà tuyển dụng.');
    }

    // 1. Dùng reduce để tính tổng số lượt xem của tất cả công việc
    const totalViews = recruiter.congViecs.reduce(
      (sum, job) => sum + (job.luotXem || 0),
      0,
    );

    // 2. Dùng reduce để tính tổng số hồ sơ đã nộp vào tất cả công việc
    const totalApplications = recruiter.congViecs.reduce(
      (sum, job) => sum + job._count.donXinViecs,
      0,
    );

    // 3. MỚI: Lấy danh sách ID ứng viên duy nhất (trường hợp 1 ứng viên nộp nhiều job cho cùng 1 công ty)
    const uniqueCandidateIds = new Set(
      recruiter.congViecs.flatMap((job) =>
        job.donXinViecs.map((dxv) => dxv.maUngVien),
      ),
    );

    const allApplicants = recruiter.congViecs.flatMap((job) =>
      job.donXinViecs.map((dxv) => ({
        applicationId: dxv.maDon, // Hoặc ID của bảng DonXinViec trong schema của bạn
        candidateId: dxv.ungVien.maUngVien,
        candidateName: dxv.ungVien.tenUngVien,
        avatarUrl: dxv.ungVien.avatarUrl,
        status: dxv.trangThai,
        appliedAt: dxv.ngayNop,
        jobTitle: job.tenCongViec, // Đính kèm tên Job
      })),
    );

    const recentApplicants = allApplicants
      .sort(
        (a, b) =>
          new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime(),
      )
      .slice(0, 4);

    return {
      recruiterId: recruiter.maNTD,
      accountId: recruiter.maTaiKhoan,
      companyId: recruiter.maCongTy,
      companyRole:
        (recruiter.vaiTroTrongCongTy ?? '').trim().toUpperCase() === 'OWNER'
          ? ('OWNER' as const)
          : ('RECRUITER' as const),
      account: {
        email: recruiter.taiKhoan.email,
        userName: recruiter.hoTen || recruiter.taiKhoan.tenNguoiDung,
        phoneNumber: recruiter.soDienThoai ?? recruiter.taiKhoan.sdt,
        title: recruiter.chucVu ?? null,
        isCorporateEmail: isCorporateEmail(recruiter.taiKhoan.email),
      },
      company: {
        name: recruiter.congTy.tenCongTy,
        legalName: recruiter.congTy.tenPhapLy,
        slug: recruiter.congTy.slug,
        description: recruiter.congTy.moTa,
        logo: recruiter.congTy.logoUrl,
        website: recruiter.congTy.website,
        address: recruiter.congTy.diaChi,
        city: recruiter.congTy.thanhPho,
        industry: recruiter.congTy.linhVuc,
        size: recruiter.congTy.quyMo,
      },
      statistics: {
        totalJobs: recruiter.congViecs.length,
        totalViews: totalViews,
        totalApplications: totalApplications,
        totalCandidates: uniqueCandidateIds.size,
      },
      //Danh sách các ứng viên mới nhất
      recentApplicants: recentApplicants,
      jobs: {
        count: recruiter.congViecs.length,
        list: recruiter.congViecs.map((job) => ({
          id: job.maCongViec,
          title: job.tenCongViec,
          slug: job.slug,
          location: job.thanhPho,
          type: job.loaiHinh, // VD: Full-time, Part-time
          views: job.luotXem, // Lượt xem để HR thống kê
          applicationsCount: job._count.donXinViecs, // Số lượng hồ sơ đã nộp
          status: job.trangThai, // Đang mở, Đã đóng...
          postedAt: job.ngayDang,
          deadline: job.ngayHetHan,
          skills:
            job.congViecKyNangs?.map((cvkn) => cvkn.kyNang.tenKyNang) || [],
        })),
      },
    };
  }

  // 2. Cập nhật thông tin (HR & Công ty)
  async updateProfile(userId: string, data: UpdateRecruiterDto) {
    const recruiter = await this.prisma.nhaTuyenDung.findUnique({
      where: { maTaiKhoan: userId },
    });

    if (!recruiter) throw new NotFoundException('Recruiter not found');

    const hasCompanyFields =
      data.companyName !== undefined ||
      data.description !== undefined ||
      data.website !== undefined ||
      data.address !== undefined ||
      data.city !== undefined ||
      data.logoUrl !== undefined;

    if (hasCompanyFields) {
      assertEmployerOwner(
        await getEmployerContext(this.prisma, userId),
        'cập nhật thông tin công ty',
      );
    }

    return await this.prisma.$transaction(async (tx) => {
      // Cập nhật bảng TaiKhoan
      if (data.userName || data.phoneNumber) {
        await tx.taiKhoan.update({
          where: { maTaiKhoan: userId },
          data: {
            tenNguoiDung: data.userName,
            sdt: data.phoneNumber,
          },
        });
      }

      // Cập nhật bảng CongTy
      if (hasCompanyFields) {
        await tx.congTy.update({
          where: { maCongTy: recruiter.maCongTy },
          data: {
            tenCongTy: data.companyName,
            moTa: data.description,
            website: data.website,
            diaChi: data.address,
            thanhPho: data.city,
            logoUrl: data.logoUrl,
          },
        });
      }

      return { message: 'Recruiter profile updated successfully' };
    });
  }

  async getJobMetrics(userId: string): Promise<RecruiterJobMetricsResponse> {
    const ctx = await getEmployerContext(this.prisma, userId);
    const jobScopeWhere = ctx.isOwner
      ? { nhaTuyenDung: { maCongTy: ctx.maCongTy }, deletedAt: null }
      : { maNTD: ctx.maNTD, deletedAt: null };

    // Các mốc thời gian để so sánh tăng trưởng
    const now = new Date();
    const startOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const startOfCurrentWeek = new Date(now);
    startOfCurrentWeek.setDate(now.getDate() - now.getDay()); // Đầu tuần này (Chủ nhật/Thứ 2)
    startOfCurrentWeek.setHours(0, 0, 0, 0);

    const startOfLastWeek = new Date(startOfCurrentWeek);
    startOfLastWeek.setDate(startOfLastWeek.getDate() - 7); // Đầu tuần trước

    // 2. Chạy truy vấn song song (Parallel Execution) để tối ưu hiệu năng
    const [
      totalJobsCount,
      jobsCreatedThisMonth,
      activeJobsCount,
      pendingJobsCount,
      totalApplicationsCount,
      appsThisWeekCount,
      appsLastWeekCount,
    ] = await Promise.all([
      // A. Tổng số tin đăng trong phạm vi quyền (Owner: công ty, Recruiter: cá nhân)
      this.prisma.congViec.count({
        where: jobScopeWhere,
      }),

      // B. Số tin tạo mới trong tháng này
      this.prisma.congViec.count({
        where: {
          ...jobScopeWhere,
          ngayDang: { gte: startOfCurrentMonth },
        },
      }),

      // C. Số tin đang tuyển / đang hoạt động
      this.prisma.congViec.count({
        where: {
          ...jobScopeWhere,
          trangThai: { in: ['DANG_TUYEN', 'Đang tuyển', 'DA_DUYET'] },
        },
      }),

      // D. Số tin chờ kiểm duyệt
      this.prisma.congViec.count({
        where: {
          ...jobScopeWhere,
          trangThai: { in: ['CHO_DUYET', 'Chờ duyệt'] },
        },
      }),

      // E. Tổng số lượt ứng tuyển vào các bài đăng trong phạm vi quyền
      this.prisma.donXinViec.count({
        where: {
          deletedAt: null,
          congViec: jobScopeWhere,
        },
      }),

      // F. Số CV nộp trong tuần này
      this.prisma.donXinViec.count({
        where: {
          deletedAt: null,
          congViec: jobScopeWhere,
          ngayNop: { gte: startOfCurrentWeek },
        },
      }),

      // G. Số CV nộp trong tuần trước (để tính % tăng trưởng)
      this.prisma.donXinViec.count({
        where: {
          deletedAt: null,
          congViec: jobScopeWhere,
          ngayNop: { gte: startOfLastWeek, lt: startOfCurrentWeek },
        },
      }),
    ]);

    // 3. Tính toán % tăng trưởng hồ sơ so với tuần trước
    let percentChangeThisWeek = 0;
    if (appsLastWeekCount > 0) {
      percentChangeThisWeek = Number(
        (
          ((appsThisWeekCount - appsLastWeekCount) / appsLastWeekCount) *
          100
        ).toFixed(1),
      );
    } else if (appsThisWeekCount > 0) {
      percentChangeThisWeek = 100;
    }

    // 4. Trả về cấu trúc dữ liệu chuẩn
    return {
      totalJobs: {
        count: totalJobsCount,
        changeThisMonth: jobsCreatedThisMonth,
      },
      activeJobs: {
        count: activeJobsCount,
      },
      pendingJobs: {
        count: pendingJobsCount,
        avgReviewTimeText: '~2h xét duyệt',
      },
      totalApplications: {
        count: totalApplicationsCount,
        percentChangeThisWeek,
      },
      averageResponseRate: 94.2, // Tỷ lệ phản hồi trung bình (%)
    };
  }

  private stripHtmlText(value?: string | null): string {
    if (!value) return '';
    const withoutBreaks = value.replace(/<\/(li|p|div|br|h[1-6])>/gi, ' ');
    return stripHtmlTags(withoutBreaks, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/\s+/g, ' ')
      .trim();
  }

  private async getRecruiterCompanyAndDiamondAccess(userId: string) {
    const recruiter = await this.prisma.nhaTuyenDung.findUnique({
      where: { maTaiKhoan: userId },
      include: { congTy: true },
    });

    if (!recruiter) {
      throw new NotFoundException('Không tìm thấy thông tin nhà tuyển dụng.');
    }

    if (!recruiter.maCongTy || !recruiter.congTy) {
      throw new BadRequestException(
        'Tài khoản chưa liên kết thông tin công ty.',
      );
    }

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const activeDiamond = await this.prisma.muaQuangCao.findFirst({
      where: {
        nhaTuyenDung: { maCongTy: recruiter.maCongTy },
        trangThai: { in: ['Đang chạy', 'DANG_CHAY'] },
        ngayKetThuc: { gte: startOfToday },
        goiQuangCao: {
          capDoUuTien: { gte: 4 },
        },
      },
      select: { maMua: true },
    });

    return {
      recruiter,
      company: recruiter.congTy,
      hasDiamondAccess: Boolean(activeDiamond),
    };
  }

  async getSpotlightBannerConfig(
    userId: string,
  ): Promise<SpotlightBannerConfigResponse> {
    const { company, hasDiamondAccess } =
      await this.getRecruiterCompanyAndDiamondAccess(userId);

    const activeJobs = await this.prisma.congViec.findMany({
      where: {
        nhaTuyenDung: { maCongTy: company.maCongTy },
        trangThai: { in: ['Đang tuyển', 'DA_DUYET'] },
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
      this.stripHtmlText(company.linhVuc) ||
      this.stripHtmlText(company.chuyenMon) ||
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

  async updateSpotlightBanner(
    userId: string,
    dto: UpdateSpotlightBannerDto,
  ): Promise<SpotlightBannerConfigResponse> {
    assertEmployerOwner(
      await getEmployerContext(this.prisma, userId),
      'cấu hình Banner Nhà Tuyển Dụng Nổi Bật',
    );
    const { company, hasDiamondAccess } =
      await this.getRecruiterCompanyAndDiamondAccess(userId);

    if (!hasDiamondAccess) {
      throw new ForbiddenException(
        'Chỉ doanh nghiệp đang sử dụng Gói Kim Cương mới được tùy chỉnh Banner Nhà Tuyển Dụng Nổi Bật.',
      );
    }

    await this.prisma.$transaction(async (tx) => {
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
        const cleanTagline = this.stripHtmlText(dto.bannerTagline);
        updateData.bannerTagline = cleanTagline
          ? cleanTagline.slice(0, 200)
          : null;
      }

      if (dto.bannerBadgeText !== undefined) {
        const cleanBadge = this.stripHtmlText(dto.bannerBadgeText);
        updateData.bannerBadgeText = cleanBadge
          ? cleanBadge.slice(0, 40)
          : null;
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
              trangThai: { in: ['Đang tuyển', 'DA_DUYET'] },
            },
            select: { maCongViec: true },
          });

          const ownedSet = new Set(ownedJobs.map((j) => j.maCongViec));
          const orderedValidIds = dedupedIds.filter((id) => ownedSet.has(id));
          updateData.bannerJobIdsJson = JSON.stringify(orderedValidIds);
        }
      }

      await tx.congTy.update({
        where: { maCongTy: company.maCongTy },
        data: updateData,
      });
    });

    return this.getSpotlightBannerConfig(userId);
  }

  async uploadSpotlightBannerCover(userId: string, file: UploadedBinaryFile) {
    assertEmployerOwner(
      await getEmployerContext(this.prisma, userId),
      'cấu hình Banner Nhà Tuyển Dụng Nổi Bật',
    );
    const { hasDiamondAccess } =
      await this.getRecruiterCompanyAndDiamondAccess(userId);

    if (!hasDiamondAccess) {
      throw new ForbiddenException(
        'Chỉ doanh nghiệp đang sử dụng Gói Kim Cương mới được tải ảnh Banner.',
      );
    }

    const url = await this.cloudinaryService.uploadImage(
      file,
      'viecngon_banners',
    );
    return { url };
  }

  async getDashboardOverview(
    userId: string,
    query: GetDashboardOverviewQueryDto,
  ): Promise<EmployerDashboardOverviewResponse> {
    return buildEmployerDashboardOverview(this.prisma, userId, query);
  }

  async getCompanyTeamOverview(
    userId: string,
  ): Promise<CompanyTeamOverviewResponse> {
    return buildCompanyTeamOverview(this.prisma, userId);
  }

  async getKybStatus(userId: string): Promise<EmployerKybStatusResponse> {
    return getEmployerKybStatusHelper(this.prisma, userId);
  }

  async resubmitKyb(
    userId: string,
    dto: ResubmitKybDto,
  ): Promise<EmployerKybStatusResponse> {
    return resubmitEmployerKybHelper(this.prisma, userId, dto);
  }

  async updateRecruiterAccount(
    userId: string,
    dto: UpdateRecruiterAccountDto,
  ) {
    return updateRecruiterAccountHelper(this.prisma, userId, dto);
  }

  async createTeamInvite(
    userId: string,
    dto: CreateTeamInviteDto,
  ): Promise<TeamInviteItem> {
    return createTeamInviteHelper(
      this.prisma,
      this.mailerService,
      this.auditLog,
      this.logger,
      userId,
      dto,
    );
  }

  async revokeTeamInvite(userId: string, inviteId: string) {
    return revokeTeamInviteHelper(this.prisma, this.auditLog, userId, inviteId);
  }

  async deactivateTeamMember(
    userId: string,
    memberId: string,
    dto: DeactivateTeamMemberDto,
  ) {
    return deactivateTeamMemberHelper(
      this.prisma,
      this.auditLog,
      userId,
      memberId,
      dto,
    );
  }

  async reactivateTeamMember(userId: string, memberId: string) {
    return reactivateTeamMemberHelper(
      this.prisma,
      this.auditLog,
      userId,
      memberId,
    );
  }

  async updateTeamMemberRole(
    userId: string,
    memberId: string,
    dto: UpdateTeamMemberRoleDto,
  ) {
    return updateTeamMemberRoleHelper(
      this.prisma,
      this.auditLog,
      userId,
      memberId,
      dto,
    );
  }
}
