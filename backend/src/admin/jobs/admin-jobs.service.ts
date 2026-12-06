import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { Prisma } from '@prisma/client';
import type {
  AdminJobActionResponse,
  AdminJobDetailResponse,
  AdminJobStatus,
  AdminJobsListResponse,
  DeleteAdminJobResponse,
  JobDeleteCheckResponse,
} from '@viecngon/types';
import { AuditLogService } from '../../audit/audit-log.service';
import { evaluateJobDeleteConstraints } from '../../job/job-delete-guard.helper';
import { PrismaService } from '../../prisma/prisma.service';
import {
  ADMIN_JOB_LIST_SELECT,
  buildAdminJobStatusFilter,
  mapAdminJobListItem,
  sendAdminJobModerationEmail,
  truncateAdminJobText,
} from './admin-jobs.mapper';
import type { DeleteAdminJobDto } from './dto/delete-admin-job.dto';
import type { ModerateAdminJobDto } from './dto/moderate-admin-job.dto';
import type { QueryAdminJobsDto } from './dto/query-admin-jobs.dto';

@Injectable()
export class AdminJobsService {
  private readonly logger = new Logger(AdminJobsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailerService: MailerService,
    @Optional() private readonly auditLog?: AuditLogService,
  ) {}

  async findAll(query: QueryAdminJobsDto): Promise<AdminJobsListResponse> {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(50, Math.max(1, query.limit ?? 12));
    const sortBy = query.sortBy ?? 'ngayDang';
    const sortOrder = query.sortOrder ?? 'desc';
    const keyword = query.q?.trim();
    const city = query.city?.trim();
    const now = new Date();

    const andConditions: Prisma.CongViecWhereInput[] = [
      { deletedAt: null },
      { trangThai: { notIn: ['NHAP', 'Nháp'] } },
    ];

    if (query.status && query.status !== 'ALL') {
      andConditions.push(buildAdminJobStatusFilter(query.status, now));
    }
    if (city && city !== 'ALL') {
      andConditions.push({ thanhPho: { contains: city } });
    }
    if (keyword) {
      andConditions.push({
        OR: [
          { tenCongViec: { contains: keyword } },
          { nhaTuyenDung: { congTy: { tenCongTy: { contains: keyword } } } },
          { nhaTuyenDung: { taiKhoan: { email: { contains: keyword } } } },
        ],
      });
    }

    const where: Prisma.CongViecWhereInput = { AND: andConditions };
    const orderBy: Prisma.CongViecOrderByWithRelationInput = {
      [sortBy]: sortOrder,
    };

    const [
      rows,
      total,
      pendingCount,
      approvedCount,
      rejectedCount,
      hiddenCount,
      expiredCount,
    ] = await Promise.all([
      this.prisma.congViec.findMany({
        where,
        select: ADMIN_JOB_LIST_SELECT,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.congViec.count({ where }),
      this.prisma.congViec.count({
        where: { AND: [where, buildAdminJobStatusFilter('CHO_DUYET', now)] },
      }),
      this.prisma.congViec.count({
        where: { AND: [where, buildAdminJobStatusFilter('DA_DUYET', now)] },
      }),
      this.prisma.congViec.count({
        where: { AND: [where, buildAdminJobStatusFilter('TU_CHOI', now)] },
      }),
      this.prisma.congViec.count({
        where: { AND: [where, buildAdminJobStatusFilter('DA_AN', now)] },
      }),
      this.prisma.congViec.count({
        where: { AND: [where, buildAdminJobStatusFilter('HET_HAN', now)] },
      }),
    ]);

    return {
      items: rows.map((row) => mapAdminJobListItem(row)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      summary: {
        total,
        pending: pendingCount,
        approved: approvedCount,
        rejected: rejectedCount,
        hidden: hiddenCount,
        expired: expiredCount,
      },
    };
  }

  async findOne(id: string): Promise<AdminJobDetailResponse> {
    const job = await this.prisma.congViec.findFirst({
      where: { maCongViec: id, deletedAt: null },
      select: {
        ...ADMIN_JOB_LIST_SELECT,
        moTa: true,
        yeuCauCongViec: true,
        phucLoi: true,
        yeuCauKinhNghiem: true,
        chiNhanh: { select: { thanhPho: true, diaChi: true } },
      },
    });

    if (!job) {
      throw new NotFoundException('Không tìm thấy tin tuyển dụng.');
    }

    return {
      ...mapAdminJobListItem(job),
      moTa: job.moTa,
      yeuCauCongViec: job.yeuCauCongViec,
      phucLoi: job.phucLoi,
      yeuCauKinhNghiem: job.yeuCauKinhNghiem,
      branch: job.chiNhanh
        ? { thanhPho: job.chiNhanh.thanhPho, diaChi: job.chiNhanh.diaChi }
        : null,
    };
  }

  async moderate(
    id: string,
    dto: ModerateAdminJobDto,
  ): Promise<AdminJobActionResponse> {
    const reasonText = dto.reason?.trim() || '';
    if (dto.action === 'REJECT' && !reasonText) {
      throw new BadRequestException(
        'Vui lòng nhập lý do từ chối để Nhà tuyển dụng biết cách chỉnh sửa tin.',
      );
    }

    const updatedJob = await this.prisma.$transaction(async (tx) => {
      const target = await tx.congViec.findFirst({
        where: { maCongViec: id, deletedAt: null },
        select: {
          maCongViec: true,
          tenCongViec: true,
          slug: true,
          trangThai: true,
          ngayHetHan: true,
          maMua: true,
          nhaTuyenDung: {
            select: {
              maTaiKhoan: true,
              maCongTy: true,
              congTy: { select: { tenCongTy: true } },
              taiKhoan: { select: { trangThai: true, deletedAt: true } },
            },
          },
        },
      });
      if (!target) {
        throw new NotFoundException('Không tìm thấy tin tuyển dụng.');
      }

      if (
        dto.action === 'APPROVE' &&
        (target.nhaTuyenDung.taiKhoan.deletedAt ||
          target.nhaTuyenDung.taiKhoan.trangThai !== 'HOATDONG')
      ) {
        throw new BadRequestException(
          'Không thể duyệt tin tuyển dụng vì tài khoản Nhà tuyển dụng đang bị khóa hoặc chưa được kích hoạt.',
        );
      }

      if (
        dto.action === 'APPROVE' &&
        target.ngayHetHan &&
        target.ngayHetHan < new Date()
      ) {
        throw new BadRequestException(
          'Tin tuyển dụng này đã quá hạn nộp hồ sơ. Vui lòng yêu cầu Nhà tuyển dụng gia hạn trước khi duyệt.',
        );
      }

      const nextStatus: AdminJobStatus =
        dto.action === 'APPROVE'
          ? 'DA_DUYET'
          : dto.action === 'REJECT'
            ? 'TU_CHOI'
            : 'DA_AN';

      const refundedCredit =
        dto.action === 'REJECT' &&
        (target.trangThai === 'CHO_DUYET' ||
          target.trangThai === 'Chờ duyệt') &&
        Boolean(target.maMua);

      if (refundedCredit && target.maMua) {
        await tx.muaQuangCao.updateMany({
          where: { maMua: target.maMua },
          data: { soLuotConLai: { increment: 1 } },
        });
      }

      const updated = await tx.congViec.update({
        where: { maCongViec: id },
        data: {
          trangThai: nextStatus,
          ...(dto.action === 'HIDE' ? { anBoiAdmin: true } : {}),
          ...(dto.action === 'APPROVE' ? { anBoiAdmin: false } : {}),
          ...(refundedCredit ? { maMua: null } : {}),
        },
        select: ADMIN_JOB_LIST_SELECT,
      });

      const notificationTitle =
        dto.action === 'APPROVE'
          ? `Tin tuyển dụng đã được duyệt: ${target.tenCongViec}`
          : dto.action === 'REJECT'
            ? `Tin tuyển dụng bị từ chối: ${target.tenCongViec}`
            : `Tin tuyển dụng đã bị ẩn bởi Quản trị viên: ${target.tenCongViec}`;

      const notificationContent =
        dto.action === 'APPROVE'
          ? `Tin tuyển dụng "${target.tenCongViec}" đã được Quản trị viên phê duyệt và hiển thị công khai trên ViecNgon.`
          : dto.action === 'REJECT'
            ? `Tin tuyển dụng "${target.tenCongViec}" chưa đạt tiêu chuẩn kiểm duyệt. Lý do: ${reasonText}. Vui lòng chỉnh sửa và gửi duyệt lại.`
            : reasonText
              ? `Tin tuyển dụng "${target.tenCongViec}" đã bị ẩn khỏi hệ thống. Lý do: ${reasonText}`
              : `Tin tuyển dụng "${target.tenCongViec}" đã bị ẩn khỏi hệ thống do vi phạm chính sách đăng tin.`;

      await tx.thongBao.create({
        data: {
          maTaiKhoan: target.nhaTuyenDung.maTaiKhoan,
          tieuDe: truncateAdminJobText(notificationTitle, 255),
          noiDung: notificationContent,
          trangThai: 'CHUA_DOC',
        },
      });

      const wasPublic = ['DA_DUYET', 'Đang tuyển', 'ACTIVE'].includes(
        target.trangThai,
      );
      if (
        dto.action === 'APPROVE' &&
        !wasPublic &&
        target.nhaTuyenDung.maCongTy &&
        tx.theoDoiCongTy?.findMany
      ) {
        const followers = await tx.theoDoiCongTy.findMany({
          where: { maCongTy: target.nhaTuyenDung.maCongTy },
          take: 500,
          select: { ungVien: { select: { maTaiKhoan: true } } },
        });
        if (followers.length > 0 && tx.thongBao?.createMany) {
          const companyName =
            target.nhaTuyenDung.congTy?.tenCongTy ||
            'Doanh nghiệp bạn theo dõi';
          await tx.thongBao.createMany({
            data: followers.map((f) => ({
              maTaiKhoan: f.ungVien.maTaiKhoan,
              tieuDe: truncateAdminJobText(
                `${companyName} vừa đăng việc làm mới`,
                255,
              ),
              noiDung: `${companyName} vừa mở tuyển vị trí "${target.tenCongViec}". Xem chi tiết và ứng tuyển ngay!`,
              trangThai: 'CHUA_DOC',
              duongDan: truncateAdminJobText(`/jobs/${target.slug}`, 255),
            })),
          });
        }
      }
      return updated;
    });

    await sendAdminJobModerationEmail(
      this.mailerService,
      this.logger,
      updatedJob.nhaTuyenDung.taiKhoan.email,
      updatedJob.nhaTuyenDung.taiKhoan.tenNguoiDung,
      updatedJob.tenCongViec,
      dto.action,
      reasonText,
    );

    const actionMessage =
      dto.action === 'APPROVE'
        ? `Đã duyệt hiển thị công khai tin "${updatedJob.tenCongViec}".`
        : dto.action === 'REJECT'
          ? `Đã từ chối tin "${updatedJob.tenCongViec}".`
          : `Đã ẩn tin "${updatedJob.tenCongViec}".`;

    void this.auditLog?.record({
      action:
        dto.action === 'APPROVE'
          ? 'ADMIN_APPROVE_JOB'
          : dto.action === 'REJECT'
            ? 'ADMIN_REJECT_JOB'
            : 'ADMIN_HIDE_JOB',
      module: 'JOB',
      entityType: 'JOB',
      entityId: updatedJob.maCongViec,
      actorRole: 'ADMIN',
      severity: dto.action === 'APPROVE' ? 'INFO' : 'WARN',
      summary: actionMessage,
      metadata: { after: updatedJob.trangThai, reason: reasonText || null },
    });

    return { message: actionMessage, job: mapAdminJobListItem(updatedJob) };
  }

  async checkDeleteConstraints(id: string): Promise<JobDeleteCheckResponse> {
    const job = await this.prisma.congViec.findFirst({
      where: { maCongViec: id, deletedAt: null },
      select: { maCongViec: true, trangThai: true },
    });
    if (!job) {
      throw new NotFoundException('Không tìm thấy tin tuyển dụng.');
    }

    return evaluateJobDeleteConstraints(this.prisma, job);
  }

  async softDelete(
    id: string,
    dto?: DeleteAdminJobDto,
  ): Promise<DeleteAdminJobResponse> {
    const reasonText = dto?.reason?.trim() || '';

    const deletedJob = await this.prisma.$transaction(async (tx) => {
      const target = await tx.congViec.findFirst({
        where: { maCongViec: id, deletedAt: null },
        select: {
          maCongViec: true,
          tenCongViec: true,
          trangThai: true,
          nhaTuyenDung: { select: { maTaiKhoan: true } },
        },
      });
      if (!target) {
        throw new NotFoundException('Không tìm thấy tin tuyển dụng.');
      }

      const check = await evaluateJobDeleteConstraints(tx, target);
      if (!check.canDelete) {
        throw new ConflictException({
          statusCode: 409,
          code: 'JOB_DELETE_BLOCKED',
          message: check.blockers.map((b) => b.detail).join(' '),
          blockers: check.blockers,
          suggestHide: check.suggestHide,
        });
      }

      await tx.congViec.update({
        where: { maCongViec: id },
        data: { trangThai: 'DA_AN', deletedAt: new Date() },
      });

      await tx.thongBao.create({
        data: {
          maTaiKhoan: target.nhaTuyenDung.maTaiKhoan,
          tieuDe: truncateAdminJobText(
            `Tin tuyển dụng đã bị gỡ khỏi hệ thống: ${target.tenCongViec}`,
            255,
          ),
          noiDung: reasonText
            ? `Tin tuyển dụng "${target.tenCongViec}" đã bị xóa bởi Quản trị viên. Lý do: ${reasonText}`
            : `Tin tuyển dụng "${target.tenCongViec}" đã bị xóa bởi Quản trị viên do vi phạm chính sách.`,
          trangThai: 'CHUA_DOC',
        },
      });
      return target;
    });

    void this.auditLog?.record({
      action: 'ADMIN_DELETE_JOB',
      module: 'JOB',
      entityType: 'JOB',
      entityId: deletedJob.maCongViec,
      actorRole: 'ADMIN',
      severity: 'WARN',
      summary: `Admin xóa tin tuyển dụng "${deletedJob.tenCongViec}".`,
      metadata: {
        before: deletedJob.trangThai,
        after: 'DELETED',
        reason: reasonText || null,
      },
    });

    return {
      message: `Đã xóa tin tuyển dụng "${deletedJob.tenCongViec}".`,
      deletedId: deletedJob.maCongViec,
    };
  }
}
