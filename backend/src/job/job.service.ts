import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type {
  CompanyHrMemberItem,
  EmployerJobDetailResponse,
  JobDetailResponse,
  ReassignEmployerJobResponse,
  RecommendedJobsResponse,
} from '@viecngon/types';
import { AuditLogService } from 'src/audit/audit-log.service';
import { normalizePromotionBadge } from 'src/common/utils/package-tiers.util';
import { sanitizeRichText } from 'src/common/utils/sanitize-html.util';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateJobDto } from './dto/create-job.dto';
import { GetEmployerJobsQueryDto } from './dto/get-employer-jobs-query.dto';
import { GetJobsFilterDto } from './dto/get-jobs-filter.dto';
import { ReassignJobDto } from './dto/reassign-job.dto';
import { RepostJobDto } from './dto/repost-job.dto';
import { SearchJobsDto } from './dto/search-jobs.dto';
import { UpdateJobDto } from './dto/update-job.dto';
import { evaluateJobDeleteConstraints } from './job-delete-guard.helper';
import {
  checkEmployerJobDelete,
  removeEmployerJobRecord,
  repostEmployerJobRecord,
  toggleEmployerJobVisibility,
  updateEmployerJobRecord,
} from './job-employer-command.helper';
import {
  getEmployerJobDetail,
  getEmployerJobsList,
} from './job-employer-query.helper';
import {
  listCompanyHrMembers,
  reassignEmployerJobRecord,
} from './job-employer-reassign.helper';
import {
  getPublicJobDetail,
  getPublicJobs,
  getPublicRelatedJobs,
} from './job-public-query.helper';
import { getRecommendedJobsForCandidate } from './job-recommendation.helper';
import { buildUniqueJobSlug } from './job.mapper';

@Injectable()
export class JobService {
  constructor(
    private prisma: PrismaService,
    @Optional() private readonly auditLog?: AuditLogService,
  ) {}

  async create(createJobDto: CreateJobDto) {
    const uniqueSlug = buildUniqueJobSlug(createJobDto.tenCongViec);
    const cleanMoTa = sanitizeRichText(createJobDto.moTa);
    const cleanYeuCau = sanitizeRichText(createJobDto.yeuCauCongViec);
    const cleanPhucLoi = sanitizeRichText(createJobDto.phucLoi);

    const { kyNangs, maTaiKhoan, ...jobData } = createJobDto;
    if (!maTaiKhoan) {
      throw new BadRequestException(
        'Không xác định được tài khoản nhà tuyển dụng. Vui lòng đăng nhập lại.',
      );
    }

    const nhaTuyenDung = await this.prisma.nhaTuyenDung.findUnique({
      where: { maTaiKhoan },
    });
    if (!nhaTuyenDung) {
      throw new NotFoundException(
        'Không tìm thấy thông tin nhà tuyển dụng cho tài khoản này.',
      );
    }

    let validatedChiNhanhId: string | null = null;
    const rawBranchId = createJobDto.maChiNhanh?.trim();
    if (
      rawBranchId &&
      rawBranchId !== '' &&
      rawBranchId !== 'null' &&
      rawBranchId !== 'undefined'
    ) {
      const chiNhanh = await this.prisma.chiNhanh.findFirst({
        where: { maChiNhanh: rawBranchId, maCongTy: nhaTuyenDung.maCongTy },
      });
      if (chiNhanh) validatedChiNhanhId = chiNhanh.maChiNhanh;
    }

    const now = new Date();
    return this.prisma.$transaction(async (tx) => {
      const activeCampaign = await tx.muaQuangCao.findFirst({
        where: {
          nhaTuyenDung: { maCongTy: nhaTuyenDung.maCongTy },
          trangThai: { in: ['Đang chạy', 'DANG_CHAY'] },
          ngayKetThuc: { gte: now },
          soLuotConLai: { gt: 0 },
        },
        include: { goiQuangCao: true },
        orderBy: [{ goiQuangCao: { capDoUuTien: 'desc' } }, { ngayMua: 'asc' }],
      });

      let priorityLevel = 0;
      let promotionBadge: string | null = null;
      let computedDeadline = jobData.ngayHetHan;

      if (activeCampaign) {
        priorityLevel = activeCampaign.goiQuangCao.capDoUuTien ?? 1;
        promotionBadge =
          activeCampaign.goiQuangCao.loaiHuyHieu ||
          normalizePromotionBadge(
            activeCampaign.goiQuangCao.loaiQuangCao,
            priorityLevel,
          );

        if (!computedDeadline && activeCampaign.goiQuangCao.thoiGianHieuLuc) {
          const autoExpire = new Date(now);
          autoExpire.setDate(
            autoExpire.getDate() + activeCampaign.goiQuangCao.thoiGianHieuLuc,
          );
          computedDeadline = autoExpire.toISOString();
        }

        await tx.muaQuangCao.update({
          where: { maMua: activeCampaign.maMua },
          data: { soLuotConLai: { decrement: 1 } },
        });
      }

      const rawRequestedStatus = (jobData.trangThai || '').trim();
      const isDraft =
        rawRequestedStatus === 'NHAP' || rawRequestedStatus === 'Nháp';
      const enforcedStatus = isDraft ? 'NHAP' : 'CHO_DUYET';

      const createdJob = await tx.congViec.create({
        data: {
          ...jobData,
          trangThai: enforcedStatus,
          ngayHetHan: computedDeadline,
          lastRefreshedAt: now,
          doUuTien: priorityLevel,
          nhanQuangCao: promotionBadge ? promotionBadge.slice(0, 30) : null,
          slug: uniqueSlug,
          moTa: cleanMoTa,
          yeuCauCongViec: cleanYeuCau,
          phucLoi: cleanPhucLoi,
          maChiNhanh: validatedChiNhanhId,
          maNTD: nhaTuyenDung.maNTD,
          congViecKyNangs: {
            create: kyNangs.map((id) => ({ maKyNang: id })),
          },
        },
      });

      if (!isDraft) {
        const activeAdmins = await tx.taiKhoan.findMany({
          where: {
            vaiTro: 'ADMIN',
            trangThai: 'HOATDONG',
            deletedAt: null,
          },
          select: { maTaiKhoan: true },
        });

        if (activeAdmins.length > 0) {
          const rawTitle = `Tin tuyển dụng mới chờ duyệt: ${createdJob.tenCongViec}`;
          const tieuDe =
            rawTitle.length <= 255 ? rawTitle : `${rawTitle.slice(0, 254)}…`;

          await tx.thongBao.createMany({
            data: activeAdmins.map((admin) => ({
              maTaiKhoan: admin.maTaiKhoan,
              tieuDe,
              noiDung: `Doanh nghiệp vừa đăng tin tuyển dụng "${createdJob.tenCongViec}" đang chờ Quản trị viên kiểm duyệt trước khi hiển thị công khai.`,
              trangThai: 'CHUA_DOC',
            })),
          });
        }
      }

      return createdJob;
    });
  }

  async findAll() {
    return this.prisma.congViec.findMany({
      where: { trangThai: 'Đang tuyển' },
      orderBy: { ngayDang: 'desc' },
      include: { nhaTuyenDung: true },
    });
  }

  async findOne(maCongViec: string) {
    await this.prisma.congViec.update({
      where: { maCongViec },
      data: { luotXem: { increment: 1 } },
    });

    const job = await this.prisma.congViec.findUnique({
      where: { maCongViec },
      include: {
        nhaTuyenDung: true,
        chiNhanh: true,
        congViecKyNangs: { include: { kyNang: true } },
      },
    });

    if (!job) {
      throw new NotFoundException(
        `Không tìm thấy công việc với mã: ${maCongViec}`,
      );
    }

    return job;
  }

  async update(maCongViec: string, updateData: Partial<CreateJobDto>) {
    const dataToUpdate: Record<string, any> = { ...updateData };

    if (typeof updateData.moTa === 'string') {
      dataToUpdate.moTa = sanitizeRichText(updateData.moTa);
    }
    if (typeof updateData.yeuCauCongViec === 'string') {
      dataToUpdate.yeuCauCongViec = sanitizeRichText(updateData.yeuCauCongViec);
    }
    if (typeof updateData.phucLoi === 'string') {
      dataToUpdate.phucLoi = sanitizeRichText(updateData.phucLoi);
    }

    if ('maChiNhanh' in updateData) {
      const rawBranchId = updateData.maChiNhanh?.trim();
      if (
        rawBranchId &&
        rawBranchId !== '' &&
        rawBranchId !== 'null' &&
        rawBranchId !== 'undefined'
      ) {
        const branchExists = await this.prisma.chiNhanh.findUnique({
          where: { maChiNhanh: rawBranchId },
        });
        dataToUpdate.maChiNhanh = branchExists ? branchExists.maChiNhanh : null;
      } else {
        dataToUpdate.maChiNhanh = null;
      }
    }

    dataToUpdate.ngayCapNhat = new Date();
    return this.prisma.congViec.update({
      where: { maCongViec },
      data: dataToUpdate,
    });
  }

  async remove(id: string) {
    await this.prisma.$transaction(async (tx) => {
      const job = await tx.congViec.findFirst({
        where: { maCongViec: id, deletedAt: null },
        select: { maCongViec: true, trangThai: true },
      });
      if (!job) {
        throw new NotFoundException(`Không tìm thấy việc làm với ID: ${id}`);
      }

      const check = await evaluateJobDeleteConstraints(tx, job);
      if (!check.canDelete) {
        throw new ConflictException({
          statusCode: 409,
          code: 'JOB_DELETE_BLOCKED',
          message: check.blockers.map((b) => b.detail).join(' '),
          blockers: check.blockers,
          suggestHide: check.suggestHide,
        });
      }

      const now = new Date();
      await tx.congViec.update({
        where: { maCongViec: id },
        data: { trangThai: 'DA_AN', deletedAt: now, ngayCapNhat: now },
      });
    });

    return { message: 'Xóa việc làm thành công' };
  }

  async getJobBySlug(slug: string, userId?: string) {
    return this.getJobDetail(slug, userId);
  }

  async getJobs(filters: SearchJobsDto | GetJobsFilterDto) {
    return getPublicJobs(this.prisma, filters);
  }

  async getJobDetail(
    slugOrId: string,
    userId?: string,
  ): Promise<JobDetailResponse> {
    return getPublicJobDetail(this.prisma, slugOrId, userId);
  }

  async getJobDetailBySlug(
    slug: string,
    userId?: string,
  ): Promise<JobDetailResponse> {
    return this.getJobDetail(slug, userId);
  }

  async getRelatedJobs(slugOrId: string): Promise<JobDetailResponse[]> {
    return getPublicRelatedJobs(this.prisma, slugOrId);
  }

  async getEmployerJobs(userId: string, query: GetEmployerJobsQueryDto) {
    return getEmployerJobsList(this.prisma, userId, query);
  }

  async getEmployerJobById(
    userId: string,
    jobId: string,
  ): Promise<EmployerJobDetailResponse> {
    return getEmployerJobDetail(this.prisma, userId, jobId);
  }

  async updateEmployerJob(userId: string, jobId: string, dto: UpdateJobDto) {
    return updateEmployerJobRecord(this.prisma, userId, jobId, dto);
  }

  async repostEmployerJob(userId: string, jobId: string, dto: RepostJobDto) {
    return repostEmployerJobRecord(this.prisma, userId, jobId, dto);
  }

  async toggleJobVisibility(userId: string, jobId: string) {
    return toggleEmployerJobVisibility(this.prisma, userId, jobId);
  }

  async checkEmployerJobDeleteConstraints(userId: string, jobId: string) {
    return checkEmployerJobDelete(this.prisma, userId, jobId);
  }

  async removeEmployerJob(userId: string, jobId: string) {
    return removeEmployerJobRecord(this.prisma, userId, jobId);
  }

  async getCompanyHrMembers(userId: string): Promise<CompanyHrMemberItem[]> {
    return listCompanyHrMembers(this.prisma, userId);
  }

  async reassignEmployerJob(
    userId: string,
    jobId: string,
    dto: ReassignJobDto,
  ): Promise<ReassignEmployerJobResponse> {
    return reassignEmployerJobRecord(
      this.prisma,
      this.auditLog,
      userId,
      jobId,
      dto.targetMaNTD,
    );
  }

  async getRecommendedJobs(
    maTaiKhoan: string,
    rawLimit = 12,
  ): Promise<RecommendedJobsResponse> {
    return getRecommendedJobsForCandidate(this.prisma, maTaiKhoan, rawLimit);
  }
}
