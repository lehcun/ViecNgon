import {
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
import { sanitizeRichText } from '../common/utils/sanitize-html.util';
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
import { getVnStartOfToday } from './recruiter-seat-limit.helper';
import {
  getSpotlightBannerConfigHelper,
  updateSpotlightBannerHelper,
  uploadSpotlightBannerCoverHelper,
} from './recruiter-spotlight.helper';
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

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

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
        congViecs: {
          where: { deletedAt: null },
          include: {
            _count: {
              select: { donXinViecs: { where: { deletedAt: null } } },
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
          },
        },
      },
    });

    if (!recruiter) {
      throw new NotFoundException('Không tìm thấy thông tin nhà tuyển dụng.');
    }

    const totalViews = recruiter.congViecs.reduce(
      (sum, job) => sum + (job.luotXem || 0),
      0,
    );
    const totalApplications = recruiter.congViecs.reduce(
      (sum, job) => sum + job._count.donXinViecs,
      0,
    );

    const appScopeWhere = {
      deletedAt: null,
      congViec: { maNTD: recruiter.maNTD, deletedAt: null },
    };
    const [recentApplicantsRaw, uniqueCandidateGroups] = await Promise.all([
      this.prisma.donXinViec.findMany({
        where: appScopeWhere,
        orderBy: { ngayNop: 'desc' },
        take: 4,
        select: {
          maDon: true,
          trangThai: true,
          ngayNop: true,
          congViec: { select: { tenCongViec: true } },
          ungVien: {
            select: {
              maUngVien: true,
              tenUngVien: true,
              avatarUrl: true,
            },
          },
        },
      }),
      this.prisma.donXinViec.groupBy({
        by: ['maUngVien'],
        where: appScopeWhere,
      }),
    ]);

    const recentApplicants = (recentApplicantsRaw ?? []).map((dxv) => ({
      applicationId: dxv.maDon,
      candidateId: dxv.ungVien.maUngVien,
      candidateName: dxv.ungVien.tenUngVien,
      avatarUrl: dxv.ungVien.avatarUrl,
      status: dxv.trangThai,
      appliedAt: dxv.ngayNop,
      jobTitle: dxv.congViec.tenCongViec,
    }));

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
        totalCandidates: uniqueCandidateGroups?.length ?? 0,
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

    const safeUserName = data.userName?.trim().slice(0, 100);
    const safePhoneNumber = data.phoneNumber?.trim().slice(0, 20);
    const cleanDescription =
      data.description !== undefined
        ? sanitizeRichText(data.description)
        : undefined;

    return await this.prisma.$transaction(async (tx) => {
      if (safeUserName || safePhoneNumber) {
        await tx.taiKhoan.update({
          where: { maTaiKhoan: userId },
          data: {
            ...(safeUserName ? { tenNguoiDung: safeUserName } : {}),
            ...(safePhoneNumber ? { sdt: safePhoneNumber } : {}),
          },
        });
      }

      if (hasCompanyFields) {
        await tx.congTy.update({
          where: { maCongTy: recruiter.maCongTy },
          data: {
            ...(data.companyName !== undefined
              ? { tenCongTy: data.companyName.trim().slice(0, 150) }
              : {}),
            ...(cleanDescription !== undefined
              ? { moTa: cleanDescription }
              : {}),
            ...(data.website !== undefined
              ? { website: data.website.trim().slice(0, 100) || null }
              : {}),
            ...(data.address !== undefined
              ? { diaChi: data.address.trim().slice(0, 255) || null }
              : {}),
            ...(data.city !== undefined
              ? { thanhPho: data.city.trim().slice(0, 100) || null }
              : {}),
            ...(data.logoUrl !== undefined
              ? { logoUrl: data.logoUrl.trim().slice(0, 255) || null }
              : {}),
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

    // Các mốc thời gian tính chuẩn theo múi giờ Việt Nam (UTC+7)
    const now = new Date();
    const startOfTodayVN = getVnStartOfToday(now);
    const vn = new Date(now.getTime() + VN_OFFSET_MS);
    const startOfCurrentMonth = new Date(
      Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), 1) - VN_OFFSET_MS,
    );
    const dow = vn.getUTCDay();
    const mondayOffset = dow === 0 ? 6 : dow - 1;
    const startOfCurrentWeek = new Date(
      startOfTodayVN.getTime() - mondayOffset * DAY_MS,
    );
    const startOfLastWeek = new Date(startOfCurrentWeek.getTime() - 7 * DAY_MS);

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
          trangThai: 'DA_DUYET',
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

  async getSpotlightBannerConfig(
    userId: string,
  ): Promise<SpotlightBannerConfigResponse> {
    return getSpotlightBannerConfigHelper(this.prisma, userId);
  }

  async updateSpotlightBanner(
    userId: string,
    dto: UpdateSpotlightBannerDto,
  ): Promise<SpotlightBannerConfigResponse> {
    return updateSpotlightBannerHelper(this.prisma, userId, dto);
  }

  async uploadSpotlightBannerCover(userId: string, file: UploadedBinaryFile) {
    return uploadSpotlightBannerCoverHelper(
      this.prisma,
      this.cloudinaryService,
      userId,
      file,
    );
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

  async updateRecruiterAccount(userId: string, dto: UpdateRecruiterAccountDto) {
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
