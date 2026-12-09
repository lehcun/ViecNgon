import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type {
  AdminCompanyActionResponse,
  AdminCompanyDetailResponse,
  AdminCompanyListResponse,
  AdminCompanyPostActionResponse,
  CompanyKybStatus,
} from '@viecngon/types';
import { AuditLogService } from '../../audit/audit-log.service';
import { PrismaService } from '../../prisma/prisma.service';
import {
  ADMIN_COMPANY_LIST_SELECT,
  clipCompanyText,
  mapAdminCompanyDetail,
  mapAdminCompanyItem,
  mapAdminCompanyPost,
} from './admin-companies.mapper';
import type { ModerateCompanyPostDto } from './dto/moderate-company-post.dto';
import type { QueryAdminCompaniesDto } from './dto/query-admin-companies.dto';
import type {
  SuspendCompanyDto,
  UnsuspendCompanyDto,
} from './dto/suspend-company.dto';
import type { UpdateCompanyKybDto } from './dto/update-company-kyb.dto';

const OPEN_APPLICATION_STATUSES = [
  'CHO_DUYET',
  'Chờ duyệt',
  'DA_XEM',
  'DANG_XEM_XET',
  'Đang xem xét',
  'PHONG_VAN',
  'Phỏng vấn',
];

@Injectable()
export class AdminCompaniesService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly auditLog?: AuditLogService,
  ) {}

  private async getActiveJobCounts(
    companyIds: string[],
  ): Promise<Map<string, number>> {
    const counts = new Map<string, number>();
    if (companyIds.length === 0) return counts;

    const jobs = await this.prisma.congViec.findMany({
      where: {
        deletedAt: null,
        trangThai: { in: ['DA_DUYET', 'Đang tuyển'] },
        nhaTuyenDung: { maCongTy: { in: companyIds } },
      },
      select: {
        nhaTuyenDung: { select: { maCongTy: true } },
      },
    });

    for (const j of jobs) {
      const cid = j.nhaTuyenDung.maCongTy;
      counts.set(cid, (counts.get(cid) ?? 0) + 1);
    }
    return counts;
  }

  async findAll(
    query: QueryAdminCompaniesDto,
  ): Promise<AdminCompanyListResponse> {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(50, Math.max(1, query.limit ?? 12));
    const keyword = query.q?.trim();

    const baseAnd: Prisma.CongTyWhereInput[] = [{ deletedAt: null }];
    if (keyword) {
      baseAnd.push({
        OR: [
          { tenCongTy: { contains: keyword } },
          { tenPhapLy: { contains: keyword } },
          { maSoThue: { contains: keyword } },
          { slug: { contains: keyword } },
        ],
      });
    }

    const baseWhere: Prisma.CongTyWhereInput = { AND: baseAnd };
    const statusAnd = [...baseAnd];
    if (query.kybStatus && query.kybStatus !== 'ALL') {
      statusAnd.push({ trangThaiXacThuc: query.kybStatus });
    }
    const where: Prisma.CongTyWhereInput = { AND: statusAnd };

    const [
      rows,
      filteredTotal,
      allCount,
      pendingCount,
      verifiedCount,
      rejectedCount,
      suspendedCount,
    ] = await Promise.all([
      this.prisma.congTy.findMany({
        where,
        select: ADMIN_COMPANY_LIST_SELECT,
        orderBy: [{ ngayTao: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.congTy.count({ where }),
      this.prisma.congTy.count({ where: baseWhere }),
      this.prisma.congTy.count({
        where: { AND: [...baseAnd, { trangThaiXacThuc: 'CHO_XAC_THUC' }] },
      }),
      this.prisma.congTy.count({
        where: { AND: [...baseAnd, { trangThaiXacThuc: 'DA_XAC_THUC' }] },
      }),
      this.prisma.congTy.count({
        where: { AND: [...baseAnd, { trangThaiXacThuc: 'TU_CHOI' }] },
      }),
      this.prisma.congTy.count({
        where: { AND: [...baseAnd, { trangThaiXacThuc: 'BI_DINH_CHI' }] },
      }),
    ]);

    const jobCounts = await this.getActiveJobCounts(
      rows.map((r) => r.maCongTy),
    );

    return {
      items: rows.map((row) =>
        mapAdminCompanyItem(row, jobCounts.get(row.maCongTy) ?? 0),
      ),
      pagination: {
        page,
        limit,
        total: filteredTotal,
        totalPages: Math.max(1, Math.ceil(filteredTotal / limit)),
      },
      summary: {
        all: allCount,
        pending: pendingCount,
        verified: verifiedCount,
        rejected: rejectedCount,
        suspended: suspendedCount,
      },
    };
  }

  async findOne(id: string): Promise<AdminCompanyDetailResponse> {
    const company = await this.prisma.congTy.findFirst({
      where: { maCongTy: id, deletedAt: null },
      select: {
        ...ADMIN_COMPANY_LIST_SELECT,
        website: true,
        thanhPho: true,
        diaChi: true,
        moHinhCongTy: true,
        quyMo: true,
        baiViets: {
          orderBy: { ngayDang: 'desc' },
          select: {
            maBaiViet: true,
            tieuDe: true,
            anhBiaUrl: true,
            noiDung: true,
            ngayDang: true,
            trangThai: true,
            lyDoAn: true,
          },
        },
      },
    });

    if (!company) {
      throw new NotFoundException('Không tìm thấy doanh nghiệp.');
    }

    const jobCounts = await this.getActiveJobCounts([id]);
    return mapAdminCompanyDetail(company, jobCounts.get(id) ?? 0);
  }

  async updateKyb(
    id: string,
    dto: UpdateCompanyKybDto,
  ): Promise<AdminCompanyActionResponse> {
    const cleanReason = clipCompanyText(dto.reason, 500);
    if ((dto.action === 'REJECT' || dto.action === 'REVOKE') && !cleanReason) {
      throw new BadRequestException(
        'Vui lòng nhập lý do khi từ chối hoặc gỡ xác thực doanh nghiệp.',
      );
    }

    const now = new Date();
    const { updated, ownerAccountIds } = await this.prisma.$transaction(
      async (tx) => {
        const existing = await tx.congTy.findFirst({
          where: { maCongTy: id, deletedAt: null },
          select: { maCongTy: true, tenCongTy: true, trangThaiXacThuc: true },
        });
        if (!existing) {
          throw new NotFoundException('Không tìm thấy doanh nghiệp.');
        }

        const nextStatus: CompanyKybStatus =
          dto.action === 'APPROVE'
            ? 'DA_XAC_THUC'
            : dto.action === 'REJECT'
              ? 'TU_CHOI'
              : 'CHO_XAC_THUC';

        const saved = await tx.congTy.update({
          where: { maCongTy: id },
          data: {
            trangThaiXacThuc: nextStatus,
            ngayXacThuc: dto.action === 'APPROVE' ? now : null,
            lyDoTuChoiKyb: dto.action === 'APPROVE' ? null : cleanReason,
          },
          select: ADMIN_COMPANY_LIST_SELECT,
        });

        const owners = saved.nhaTuyenDungs
          .filter((hr) => hr.taiKhoan && hr.taiKhoan.deletedAt === null)
          .filter((hr) => hr.vaiTroTrongCongTy === 'OWNER')
          .map((hr) => hr.taiKhoan.maTaiKhoan);

        if (owners.length > 0) {
          const title =
            dto.action === 'APPROVE'
              ? `Doanh nghiệp "${saved.tenCongTy}" đã được xác thực KYB`
              : dto.action === 'REJECT'
                ? `Yêu cầu xác thực KYB cho "${saved.tenCongTy}" bị từ chối`
                : `Huy hiệu xác thực của "${saved.tenCongTy}" đã được gỡ`;
          const content =
            dto.action === 'APPROVE'
              ? 'Hồ sơ doanh nghiệp và GPKD/MST đã được Admin duyệt. Công ty đã được gắn huy hiệu Doanh nghiệp đã xác thực.'
              : `${title}. Lý do: ${cleanReason}`;

          await tx.thongBao.createMany({
            data: owners.map((maTaiKhoan) => ({
              maTaiKhoan,
              tieuDe: title.slice(0, 200),
              noiDung: content.slice(0, 1000),
              trangThai: 'CHUA_DOC',
              duongDan: '/employer-company-profile',
            })),
          });
        }

        return { updated: saved, ownerAccountIds: owners };
      },
    );

    void this.auditLog?.record({
      action:
        dto.action === 'APPROVE'
          ? 'ADMIN_APPROVE_COMPANY_KYB'
          : dto.action === 'REJECT'
            ? 'ADMIN_REJECT_COMPANY_KYB'
            : 'ADMIN_REVOKE_COMPANY_KYB',
      module: 'USER',
      entityType: 'CONG_TY',
      entityId: updated.maCongTy,
      actorRole: 'ADMIN',
      severity: dto.action === 'APPROVE' ? 'INFO' : 'WARN',
      summary: `Admin ${dto.action === 'APPROVE' ? 'duyệt KYB' : dto.action === 'REJECT' ? 'từ chối KYB' : 'gỡ tick xanh'} cho doanh nghiệp "${updated.tenCongTy}".`,
      metadata: { reason: cleanReason, notifiedOwners: ownerAccountIds.length },
    });

    const jobCounts = await this.getActiveJobCounts([id]);
    const message =
      dto.action === 'APPROVE'
        ? `Đã xác thực KYB và cấp tick xanh cho "${updated.tenCongTy}".`
        : dto.action === 'REJECT'
          ? `Đã từ chối hồ sơ KYB của "${updated.tenCongTy}".`
          : `Đã gỡ xác thực doanh nghiệp "${updated.tenCongTy}".`;

    return {
      message,
      company: mapAdminCompanyItem(updated, jobCounts.get(id) ?? 0),
    };
  }

  async suspendCompany(
    id: string,
    dto: SuspendCompanyDto,
  ): Promise<AdminCompanyActionResponse> {
    const cleanReason = clipCompanyText(dto.reason, 500);
    if (!cleanReason) {
      throw new BadRequestException(
        'Vui lòng nhập lý do đình chỉ doanh nghiệp.',
      );
    }

    const now = new Date();
    const result = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.congTy.findFirst({
        where: { maCongTy: id, deletedAt: null },
        select: { maCongTy: true, tenCongTy: true, trangThaiXacThuc: true },
      });
      if (!existing) {
        throw new NotFoundException('Không tìm thấy doanh nghiệp.');
      }

      const saved = await tx.congTy.update({
        where: { maCongTy: id },
        data: {
          trangThaiXacThuc: 'BI_DINH_CHI',
          lyDoDinhChi: cleanReason,
          ngayDinhChi: now,
        },
        select: ADMIN_COMPANY_LIST_SELECT,
      });

      const hiddenJobs = await tx.congViec.updateMany({
        where: {
          deletedAt: null,
          nhaTuyenDung: { maCongTy: id },
          trangThai: { not: 'DA_AN' },
        },
        data: {
          trangThai: 'DA_AN',
          anBoiAdmin: true,
          ngayCapNhat: now,
        },
      });

      const openApps = await tx.donXinViec.findMany({
        where: {
          deletedAt: null,
          congViec: { nhaTuyenDung: { maCongTy: id } },
          trangThai: { in: OPEN_APPLICATION_STATUSES },
        },
        select: {
          ungVien: { select: { maTaiKhoan: true } },
        },
      });

      const candidateAccountIds = Array.from(
        new Set(openApps.map((a) => a.ungVien.maTaiKhoan).filter(Boolean)),
      );

      if (candidateAccountIds.length > 0) {
        await tx.thongBao.createMany({
          data: candidateAccountIds.map((maTaiKhoan) => ({
            maTaiKhoan,
            tieuDe: `Thông báo tạm đình chỉ tin tuyển dụng của ${saved.tenCongTy}`.slice(
              0,
              200,
            ),
            noiDung:
              `Doanh nghiệp "${saved.tenCongTy}" hiện đang bị Quản trị viên tạm đình chỉ để kiểm tra chính sách (${cleanReason}). Các tin tuyển dụng liên quan đã được tạm ẩn để bảo vệ ứng viên.`.slice(
                0,
                1000,
              ),
            trangThai: 'CHUA_DOC',
            duongDan: '/my-jobs/applied',
          })),
        });
      }

      const hrAccountIds = Array.from(
        new Set(
          saved.nhaTuyenDungs
            .filter((hr) => hr.taiKhoan && hr.taiKhoan.deletedAt === null)
            .map((hr) => hr.taiKhoan.maTaiKhoan),
        ),
      );

      if (hrAccountIds.length > 0) {
        await tx.thongBao.createMany({
          data: hrAccountIds.map((maTaiKhoan) => ({
            maTaiKhoan,
            tieuDe: `Doanh nghiệp "${saved.tenCongTy}" đã bị tạm đình chỉ`.slice(
              0,
              200,
            ),
            noiDung: `Tài khoản doanh nghiệp đã bị tạm đình chỉ hiển thị công khai và khóa đăng tin mới. Lý do: ${cleanReason}`.slice(
              0,
              1000,
            ),
            trangThai: 'CHUA_DOC',
            duongDan: '/employer-company-profile',
          })),
        });
      }

      return {
        updated: saved,
        hiddenJobsCount: hiddenJobs.count,
        notifiedCandidatesCount: candidateAccountIds.length,
      };
    });

    void this.auditLog?.record({
      action: 'ADMIN_SUSPEND_COMPANY',
      module: 'USER',
      entityType: 'CONG_TY',
      entityId: result.updated.maCongTy,
      actorRole: 'ADMIN',
      severity: 'CRITICAL',
      summary: `Admin đình chỉ doanh nghiệp "${result.updated.tenCongTy}" (ẩn ${result.hiddenJobsCount} tin, báo ${result.notifiedCandidatesCount} ứng viên).`,
      metadata: {
        reason: cleanReason,
        hiddenJobsCount: result.hiddenJobsCount,
        notifiedCandidatesCount: result.notifiedCandidatesCount,
      },
    });

    return {
      message: `Đã đình chỉ "${result.updated.tenCongTy}", tạm ẩn ${result.hiddenJobsCount} tin tuyển dụng và thông báo tới ${result.notifiedCandidatesCount} ứng viên.`,
      company: mapAdminCompanyItem(result.updated, 0),
    };
  }

  async unsuspendCompany(
    id: string,
    dto: UnsuspendCompanyDto,
  ): Promise<AdminCompanyActionResponse> {
    const saved = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.congTy.findFirst({
        where: { maCongTy: id, deletedAt: null },
        select: {
          maCongTy: true,
          tenCongTy: true,
          trangThaiXacThuc: true,
          ngayXacThuc: true,
        },
      });
      if (!existing) {
        throw new NotFoundException('Không tìm thấy doanh nghiệp.');
      }
      if (existing.trangThaiXacThuc !== 'BI_DINH_CHI') {
        throw new BadRequestException(
          'Doanh nghiệp hiện không ở trạng thái bị đình chỉ.',
        );
      }

      const restoredStatus: CompanyKybStatus =
        dto.restoreStatus ??
        (existing.ngayXacThuc ? 'DA_XAC_THUC' : 'CHO_XAC_THUC');

      const company = await tx.congTy.update({
        where: { maCongTy: id },
        data: {
          trangThaiXacThuc: restoredStatus,
          lyDoDinhChi: null,
          ngayDinhChi: null,
        },
        select: ADMIN_COMPANY_LIST_SELECT,
      });

      const hrAccountIds = Array.from(
        new Set(
          company.nhaTuyenDungs
            .filter((hr) => hr.taiKhoan && hr.taiKhoan.deletedAt === null)
            .map((hr) => hr.taiKhoan.maTaiKhoan),
        ),
      );
      if (hrAccountIds.length > 0) {
        await tx.thongBao.createMany({
          data: hrAccountIds.map((maTaiKhoan) => ({
            maTaiKhoan,
            tieuDe: `Doanh nghiệp "${company.tenCongTy}" đã được gỡ đình chỉ`.slice(
              0,
              200,
            ),
            noiDung:
              'Admin đã khôi phục trạng thái hoạt động cho doanh nghiệp. Bạn có thể tiếp tục đăng tin và quản lý hồ sơ tuyển dụng.',
            trangThai: 'CHUA_DOC',
            duongDan: '/employer-company-profile',
          })),
        });
      }

      return company;
    });

    void this.auditLog?.record({
      action: 'ADMIN_UNSUSPEND_COMPANY',
      module: 'USER',
      entityType: 'CONG_TY',
      entityId: saved.maCongTy,
      actorRole: 'ADMIN',
      severity: 'WARN',
      summary: `Admin gỡ đình chỉ cho doanh nghiệp "${saved.tenCongTy}" (trạng thái: ${saved.trangThaiXacThuc}).`,
    });

    const jobCounts = await this.getActiveJobCounts([id]);
    return {
      message: `Đã gỡ đình chỉ cho "${saved.tenCongTy}".`,
      company: mapAdminCompanyItem(saved, jobCounts.get(id) ?? 0),
    };
  }

  async moderatePost(
    companyId: string,
    postId: string,
    dto: ModerateCompanyPostDto,
  ): Promise<AdminCompanyPostActionResponse> {
    const cleanReason = clipCompanyText(dto.reason, 500);
    if (dto.action === 'HIDE' && !cleanReason) {
      throw new BadRequestException('Vui lòng nhập lý do khi ẩn bài viết.');
    }

    const post = await this.prisma.baiViet.findFirst({
      where: { maBaiViet: postId, maCongTy: companyId },
      select: { maBaiViet: true, tieuDe: true, maCongTy: true },
    });
    if (!post) {
      throw new NotFoundException('Không tìm thấy bài viết của doanh nghiệp.');
    }

    const nextStatus = dto.action === 'HIDE' ? 'DA_AN' : 'HIEN_THI';
    const updated = await this.prisma.baiViet.update({
      where: { maBaiViet: postId },
      data: {
        trangThai: nextStatus,
        lyDoAn: dto.action === 'HIDE' ? cleanReason : null,
      },
      select: {
        maBaiViet: true,
        tieuDe: true,
        anhBiaUrl: true,
        noiDung: true,
        ngayDang: true,
        trangThai: true,
        lyDoAn: true,
      },
    });

    void this.auditLog?.record({
      action:
        dto.action === 'HIDE'
          ? 'ADMIN_HIDE_COMPANY_POST'
          : 'ADMIN_SHOW_COMPANY_POST',
      module: 'USER',
      entityType: 'BAI_VIET',
      entityId: updated.maBaiViet,
      actorRole: 'ADMIN',
      severity: dto.action === 'HIDE' ? 'WARN' : 'INFO',
      summary: `Admin ${dto.action === 'HIDE' ? 'ẩn' : 'hiện lại'} bài viết "${updated.tieuDe}".`,
      metadata: { companyId, reason: cleanReason },
    });

    return {
      message:
        dto.action === 'HIDE'
          ? `Đã ẩn bài viết "${updated.tieuDe}".`
          : `Đã hiển thị lại bài viết "${updated.tieuDe}".`,
      post: mapAdminCompanyPost(updated),
    };
  }
}
