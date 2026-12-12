import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type {
  CompanyHrMemberItem,
  EmployerJobDetailResponse,
  JobDetailResponse,
  ReassignEmployerJobResponse,
  RecommendedJobsResponse,
  SitemapSlugItem,
} from '@viecngon/types';
import { AuditLogService } from 'src/audit/audit-log.service';
import { sanitizeRichText } from 'src/common/utils/sanitize-html.util';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateJobDto } from './dto/create-job.dto';
import { GetEmployerJobsQueryDto } from './dto/get-employer-jobs-query.dto';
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
  getPublicJobSitemapSlugs,
  getPublicRelatedJobs,
} from './job-public-query.helper';
import {
  getRecommendedJobsForCandidate,
} from './job-recommendation.helper';
import { consumeJobPostingQuota } from './job-quota.helper';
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
      include: {
        congTy: { select: { trangThaiXacThuc: true, lyDoDinhChi: true } },
      },
    });
    if (!nhaTuyenDung) {
      throw new NotFoundException(
        'Không tìm thấy thông tin nhà tuyển dụng cho tài khoản này.',
      );
    }
    if (nhaTuyenDung.congTy?.trangThaiXacThuc === 'BI_DINH_CHI') {
      throw new ForbiddenException(
        `Doanh nghiệp hiện đang bị tạm đình chỉ hoạt động (${nhaTuyenDung.congTy.lyDoDinhChi || 'vi phạm chính sách'}), không thể đăng tin tuyển dụng mới.`,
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
    const rawRequestedStatus = (jobData.trangThai || '').trim();
    const isDraft =
      rawRequestedStatus === 'NHAP' || rawRequestedStatus === 'Nháp';
    const enforcedStatus = isDraft ? 'NHAP' : 'CHO_DUYET';

    const createdJobResult = await this.prisma.$transaction(
      async (tx) => {
        let priorityLevel = 0;
        let promotionBadge: string | null = null;
        let fundedCampaignId: string | null = null;
        let computedDeadline = jobData.ngayHetHan;

        if (!isDraft) {
          const quota = await consumeJobPostingQuota(
            tx,
            nhaTuyenDung.maCongTy,
            now,
          );
          priorityLevel = quota.priorityLevel;
          promotionBadge = quota.promotionBadge;
          fundedCampaignId = quota.maMua;

          if (!computedDeadline && quota.defaultDurationDays) {
            const autoExpire = new Date(now);
            autoExpire.setDate(autoExpire.getDate() + quota.defaultDurationDays);
            computedDeadline = autoExpire.toISOString();
          }
        }

        const createdJob = await tx.congViec.create({
          data: {
            ...jobData,
            tenCongViec: jobData.tenCongViec.trim().slice(0, 150),
            loaiHinh: jobData.loaiHinh.trim().slice(0, 50),
            hinhThucLamViec: jobData.hinhThucLamViec?.trim().slice(0, 50) || null,
            capBac: jobData.capBac?.trim().slice(0, 50) || null,
            thanhPho: jobData.thanhPho?.trim().slice(0, 100) || null,
            ngayDang: now,
            trangThai: enforcedStatus,
            ngayHetHan: computedDeadline,
            lastRefreshedAt: now,
            doUuTien: priorityLevel,
            nhanQuangCao: promotionBadge ? promotionBadge.slice(0, 30) : null,
            maMua: fundedCampaignId,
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
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    void this.auditLog?.record({
      action: 'HR_CREATE_JOB',
      module: 'JOB',
      entityType: 'JOB',
      entityId: createdJobResult.maCongViec,
      actorId: maTaiKhoan,
      actorRole: 'NHATUYENDUNG',
      summary: `HR tạo tin tuyển dụng "${createdJobResult.tenCongViec}" (${createdJobResult.trangThai}).`,
      metadata: { trangThai: createdJobResult.trangThai },
    });

    return createdJobResult;
  }

  async update(maCongViec: string, updateData: UpdateJobDto) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { kyNangs, ...fields } = updateData;
    const dataToUpdate: Prisma.CongViecUpdateInput = {};

    if (fields.tenCongViec !== undefined) {
      dataToUpdate.tenCongViec = fields.tenCongViec.trim().slice(0, 150);
    }
    if (fields.capBac !== undefined) {
      dataToUpdate.capBac = fields.capBac?.trim().slice(0, 50) || null;
    }
    if (fields.loaiHinh !== undefined) {
      dataToUpdate.loaiHinh = fields.loaiHinh.trim().slice(0, 50);
    }
    if (fields.hinhThucLamViec !== undefined) {
      dataToUpdate.hinhThucLamViec =
        fields.hinhThucLamViec?.trim().slice(0, 50) || null;
    }
    if (fields.thanhPho !== undefined) {
      dataToUpdate.thanhPho = fields.thanhPho?.trim().slice(0, 100) || null;
    }
    if (fields.yeuCauKinhNghiem !== undefined) {
      dataToUpdate.yeuCauKinhNghiem = fields.yeuCauKinhNghiem;
    }
    if (fields.mucLuongToiThieu !== undefined) {
      dataToUpdate.mucLuongToiThieu = fields.mucLuongToiThieu;
    }
    if (fields.mucLuongToiDa !== undefined) {
      dataToUpdate.mucLuongToiDa = fields.mucLuongToiDa;
    }
    if (fields.ngayHetHan !== undefined) {
      dataToUpdate.ngayHetHan = fields.ngayHetHan
        ? new Date(fields.ngayHetHan)
        : null;
    }
    if (fields.trangThai !== undefined) {
      dataToUpdate.trangThai = fields.trangThai.trim().slice(0, 30);
    }

    if (typeof fields.moTa === 'string') {
      dataToUpdate.moTa = sanitizeRichText(fields.moTa);
    }
    if (typeof fields.yeuCauCongViec === 'string') {
      dataToUpdate.yeuCauCongViec = sanitizeRichText(fields.yeuCauCongViec);
    }
    if (typeof fields.phucLoi === 'string') {
      dataToUpdate.phucLoi = sanitizeRichText(fields.phucLoi);
    }

    if ('maChiNhanh' in fields) {
      const rawBranchId = fields.maChiNhanh?.trim();
      if (
        rawBranchId &&
        rawBranchId !== '' &&
        rawBranchId !== 'null' &&
        rawBranchId !== 'undefined'
      ) {
        const branchExists = await this.prisma.chiNhanh.findUnique({
          where: { maChiNhanh: rawBranchId },
        });
        dataToUpdate.chiNhanh = branchExists
          ? { connect: { maChiNhanh: branchExists.maChiNhanh } }
          : { disconnect: true };
      } else {
        dataToUpdate.chiNhanh = { disconnect: true };
      }
    }

    dataToUpdate.ngayCapNhat = new Date();
    return this.prisma.$transaction(async (tx) => {
      if (Array.isArray(kyNangs)) {
        await tx.congViecKyNang.deleteMany({ where: { maCongViec } });
        if (kyNangs.length > 0) {
          await tx.congViecKyNang.createMany({
            data: kyNangs.map((id) => ({ maCongViec, maKyNang: id })),
          });
        }
      }
      return tx.congViec.update({
        where: { maCongViec },
        data: dataToUpdate,
      });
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

  async getJobs(filters: SearchJobsDto, userId?: string) {
    return getPublicJobs(this.prisma, filters, userId);
  }

  async getJobDetail(
    slugOrId: string,
    userId?: string,
  ): Promise<JobDetailResponse> {
    return getPublicJobDetail(this.prisma, slugOrId, userId);
  }

  async getRelatedJobs(slugOrId: string): Promise<JobDetailResponse[]> {
    return getPublicRelatedJobs(this.prisma, slugOrId);
  }

  async getSitemapSlugs(): Promise<SitemapSlugItem[]> {
    return getPublicJobSitemapSlugs(this.prisma);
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
    const updated = await updateEmployerJobRecord(
      this.prisma,
      userId,
      jobId,
      dto,
    );
    void this.auditLog?.record({
      action: 'HR_UPDATE_JOB',
      module: 'JOB',
      entityType: 'JOB',
      entityId: jobId,
      actorId: userId,
      actorRole: 'NHATUYENDUNG',
      summary: `HR cập nhật tin tuyển dụng "${updated.tenCongViec}" (${updated.trangThai}).`,
      metadata: { trangThai: updated.trangThai },
    });
    return updated;
  }

  async repostEmployerJob(userId: string, jobId: string, dto: RepostJobDto) {
    const reposted = await repostEmployerJobRecord(
      this.prisma,
      userId,
      jobId,
      dto,
    );
    void this.auditLog?.record({
      action: 'HR_REPOST_JOB',
      module: 'JOB',
      entityType: 'JOB',
      entityId: jobId,
      actorId: userId,
      actorRole: 'NHATUYENDUNG',
      summary: `HR đăng lại tin tuyển dụng "${reposted.tenCongViec}" (trạng thái: ${reposted.trangThai}).`,
      metadata: { trangThai: reposted.trangThai },
    });
    return reposted;
  }

  async toggleJobVisibility(userId: string, jobId: string) {
    const updated = await toggleEmployerJobVisibility(
      this.prisma,
      userId,
      jobId,
    );
    void this.auditLog?.record({
      action: 'HR_TOGGLE_JOB_VISIBILITY',
      module: 'JOB',
      entityType: 'JOB',
      entityId: jobId,
      actorId: userId,
      actorRole: 'NHATUYENDUNG',
      summary: `HR chuyển trạng thái hiển thị tin "${updated.tenCongViec}" sang ${updated.trangThai}.`,
      metadata: { trangThai: updated.trangThai },
    });
    return updated;
  }

  async checkEmployerJobDeleteConstraints(userId: string, jobId: string) {
    return checkEmployerJobDelete(this.prisma, userId, jobId);
  }

  async removeEmployerJob(userId: string, jobId: string) {
    const result = await removeEmployerJobRecord(this.prisma, userId, jobId);
    void this.auditLog?.record({
      action: 'HR_DELETE_JOB',
      module: 'JOB',
      entityType: 'JOB',
      entityId: jobId,
      actorId: userId,
      actorRole: 'NHATUYENDUNG',
      severity: 'WARN',
      summary: `HR xóa mềm tin tuyển dụng ${jobId}.`,
    });
    return result;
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
