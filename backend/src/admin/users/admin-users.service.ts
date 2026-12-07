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
  AdminUserActionResponse,
  AdminUserDeleteCheckResponse,
  AdminUserDetailResponse,
  AdminUsersListResponse,
  DeleteAdminUserResponse,
} from '@viecngon/types';
import { isCorporateEmail } from '../../common/utils/email-domain.util';
import { AuditLogService } from '../../audit/audit-log.service';
import { PrismaService } from '../../prisma/prisma.service';
import { moderateCompanyKybHelper } from './admin-users-kyb.helper';
import {
  evaluateUserDeleteConstraints,
  TARGET_ACCOUNT_DELETE_SELECT,
} from './admin-user-delete-guard.helper';
import {
  COMPANY_ROLE_LABELS,
  mapAdminUserListItem,
  sendAdminUserStatusEmail,
  truncateAdminUserText,
  USER_LIST_SELECT,
} from './admin-users.mapper';
import type { DeleteUserDto } from './dto/delete-user.dto';
import type { ModerateKybDto } from './dto/moderate-kyb.dto';
import type { QueryAdminUsersDto } from './dto/query-admin-users.dto';
import type { UpdateUserRoleDto } from './dto/update-user-role.dto';
import type { UpdateUserStatusDto } from './dto/update-user-status.dto';

@Injectable()
export class AdminUsersService {
  private readonly logger = new Logger(AdminUsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailerService: MailerService,
    @Optional() private readonly auditLog?: AuditLogService,
  ) {}

  async findAll(query: QueryAdminUsersDto): Promise<AdminUsersListResponse> {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(50, Math.max(1, query.limit ?? 12));
    const sortBy = query.sortBy ?? 'ngayTao';
    const sortOrder = query.sortOrder ?? 'desc';
    const keyword = query.q?.trim();

    const where: Prisma.TaiKhoanWhereInput = { deletedAt: null };
    if (query.role && query.role !== 'ALL') where.vaiTro = query.role;
    if (query.status && query.status !== 'ALL') {
      where.trangThai =
        query.status === 'CHUAKICHHOAT'
          ? { in: ['CHUAKICHHOAT', 'CHODUYET'] }
          : query.status;
    }
    if (query.provider && query.provider !== 'ALL') {
      where.provider = query.provider;
    }
    if (keyword) {
      where.OR = [
        { email: { contains: keyword } },
        { tenNguoiDung: { contains: keyword } },
        { sdt: { contains: keyword } },
        { nhaTuyenDung: { congTy: { tenCongTy: { contains: keyword } } } },
      ];
    }

    const orderBy: Prisma.TaiKhoanOrderByWithRelationInput = {
      [sortBy]: sortOrder,
    };

    const [
      rows,
      total,
      activeCount,
      lockedCount,
      unactivatedCount,
      adminsCount,
      candidatesCount,
      recruitersCount,
    ] = await Promise.all([
      this.prisma.taiKhoan.findMany({
        where,
        select: USER_LIST_SELECT,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.taiKhoan.count({ where }),
      this.prisma.taiKhoan.count({
        where: { AND: [where, { trangThai: 'HOATDONG' }] },
      }),
      this.prisma.taiKhoan.count({
        where: { AND: [where, { trangThai: 'KHOA' }] },
      }),
      this.prisma.taiKhoan.count({
        where: {
          AND: [where, { trangThai: { in: ['CHUAKICHHOAT', 'CHODUYET'] } }],
        },
      }),
      this.prisma.taiKhoan.count({
        where: { AND: [where, { vaiTro: 'ADMIN' }] },
      }),
      this.prisma.taiKhoan.count({
        where: { AND: [where, { vaiTro: 'UNGVIEN' }] },
      }),
      this.prisma.taiKhoan.count({
        where: { AND: [where, { vaiTro: 'NHATUYENDUNG' }] },
      }),
    ]);

    return {
      items: rows.map((row) => mapAdminUserListItem(row)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      summary: {
        total,
        active: activeCount,
        locked: lockedCount,
        unactivated: unactivatedCount,
        admins: adminsCount,
        candidates: candidatesCount,
        recruiters: recruitersCount,
      },
    };
  }

  async findOne(id: string): Promise<AdminUserDetailResponse> {
    const account = await this.prisma.taiKhoan.findFirst({
      where: { maTaiKhoan: id, deletedAt: null },
      select: {
        ...USER_LIST_SELECT,
        emailVerifiedAt: true,
        ungVien: {
          select: {
            maUngVien: true,
            tenUngVien: true,
            avatarUrl: true,
            chuyenMon: true,
            diaChi: true,
            soNamKinhNghiem: true,
            cvUrl: true,
            _count: {
              select: {
                donXinViecs: true,
                congViecDaLuus: true,
                kyNangs: true,
              },
            },
          },
        },
        nhaTuyenDung: {
          select: {
            maNTD: true,
            hoTen: true,
            chucVu: true,
            soDienThoai: true,
            vaiTroTrongCongTy: true,
            congTy: {
              select: {
                maCongTy: true,
                tenCongTy: true,
                slug: true,
                logoUrl: true,
                thanhPho: true,
                diaChi: true,
                website: true,
                moHinhCongTy: true,
                quyMo: true,
                maSoThue: true,
                giayPhepKdUrl: true,
                trangThaiXacThuc: true,
                lyDoTuChoiKyb: true,
                ngayXacThuc: true,
              },
            },
            _count: { select: { congViecs: true } },
          },
        },
        thongBaos: {
          select: {
            maThongBao: true,
            tieuDe: true,
            noiDung: true,
            ngayTao: true,
          },
          orderBy: { ngayTao: 'desc' },
          take: 5,
        },
      },
    });

    if (!account) {
      throw new NotFoundException('Không tìm thấy tài khoản người dùng.');
    }

    return {
      ...mapAdminUserListItem(account),
      candidateProfile: account.ungVien
        ? {
            maUngVien: account.ungVien.maUngVien,
            tenUngVien: account.ungVien.tenUngVien,
            chuyenMon: account.ungVien.chuyenMon,
            diaChi: account.ungVien.diaChi,
            soNamKinhNghiem: account.ungVien.soNamKinhNghiem,
            cvUrl: account.ungVien.cvUrl,
            applicationsCount: account.ungVien._count.donXinViecs,
            savedJobsCount: account.ungVien._count.congViecDaLuus,
            skillsCount: account.ungVien._count.kyNangs,
          }
        : null,
      recruiterProfile: account.nhaTuyenDung
        ? {
            maNTD: account.nhaTuyenDung.maNTD,
            hoTen: account.nhaTuyenDung.hoTen,
            chucVu: account.nhaTuyenDung.chucVu,
            soDienThoai: account.nhaTuyenDung.soDienThoai,
            vaiTroTrongCongTy: account.nhaTuyenDung.vaiTroTrongCongTy,
            maCongTy: account.nhaTuyenDung.congTy.maCongTy,
            tenCongTy: account.nhaTuyenDung.congTy.tenCongTy,
            slug: account.nhaTuyenDung.congTy.slug,
            logoUrl: account.nhaTuyenDung.congTy.logoUrl,
            thanhPho: account.nhaTuyenDung.congTy.thanhPho,
            diaChi: account.nhaTuyenDung.congTy.diaChi,
            website: account.nhaTuyenDung.congTy.website,
            moHinhCongTy: account.nhaTuyenDung.congTy.moHinhCongTy,
            quyMo: account.nhaTuyenDung.congTy.quyMo,
            maSoThue: account.nhaTuyenDung.congTy.maSoThue,
            giayPhepKdUrl: account.nhaTuyenDung.congTy.giayPhepKdUrl,
            trangThaiXacThuc: account.nhaTuyenDung.congTy.trangThaiXacThuc as
              | 'CHO_XAC_THUC'
              | 'DA_XAC_THUC'
              | 'TU_CHOI',
            lyDoTuChoiKyb: account.nhaTuyenDung.congTy.lyDoTuChoiKyb ?? null,
            ngayXacThuc: account.nhaTuyenDung.congTy.ngayXacThuc
              ? account.nhaTuyenDung.congTy.ngayXacThuc.toISOString()
              : null,
            isCorporateEmail: isCorporateEmail(account.email),
            emailVerified: Boolean(account.emailVerifiedAt),
            jobsCount: account.nhaTuyenDung._count.congViecs,
          }
        : null,
      recentNotifications: account.thongBaos.map((item) => ({
        maThongBao: item.maThongBao,
        tieuDe: item.tieuDe,
        noiDung: item.noiDung,
        ngayTao: item.ngayTao.toISOString(),
      })),
    };
  }

  async moderateKyb(
    targetId: string,
    dto: ModerateKybDto,
    currentAdminId: string,
  ): Promise<AdminUserActionResponse> {
    return moderateCompanyKybHelper({
      prisma: this.prisma,
      mailerService: this.mailerService,
      auditLog: this.auditLog,
      logger: this.logger,
      targetId,
      dto,
      currentAdminId,
    });
  }

  async updateStatus(
    targetId: string,
    dto: UpdateUserStatusDto,
    currentAdminId: string,
  ): Promise<AdminUserActionResponse> {
    if (targetId === currentAdminId && dto.trangThai === 'KHOA') {
      throw new BadRequestException(
        'Không thể tự khóa tài khoản quản trị đang đăng nhập.',
      );
    }

    const { updatedUser, hiddenJobsCount } = await this.prisma.$transaction(
      async (tx) => {
        const target = await tx.taiKhoan.findFirst({
          where: { maTaiKhoan: targetId, deletedAt: null },
          select: {
            maTaiKhoan: true,
            email: true,
            tenNguoiDung: true,
            vaiTro: true,
            trangThai: true,
            nhaTuyenDung: {
              select: {
                maNTD: true,
                maCongTy: true,
                vaiTroTrongCongTy: true,
              },
            },
          },
        });
        if (!target) {
          throw new NotFoundException('Không tìm thấy tài khoản người dùng.');
        }
        if (target.trangThai === dto.trangThai) {
          throw new BadRequestException(
            dto.trangThai === 'KHOA'
              ? 'Tài khoản này hiện đã ở trạng thái bị khóa.'
              : 'Tài khoản này hiện đã đang hoạt động.',
          );
        }

        if (target.vaiTro === 'ADMIN' && dto.trangThai === 'KHOA') {
          const activeAdmins = await tx.taiKhoan.count({
            where: { vaiTro: 'ADMIN', trangThai: 'HOATDONG', deletedAt: null },
          });
          if (activeAdmins <= 1) {
            throw new BadRequestException(
              'Không thể khóa tài khoản quản trị viên hoạt động cuối cùng của hệ thống.',
            );
          }
        }

        if (
          target.vaiTro === 'NHATUYENDUNG' &&
          dto.trangThai === 'KHOA' &&
          target.nhaTuyenDung?.vaiTroTrongCongTy === 'OWNER'
        ) {
          const [otherActiveHrs, otherActiveOwners] = await Promise.all([
            tx.nhaTuyenDung.count({
              where: {
                maCongTy: target.nhaTuyenDung.maCongTy,
                maNTD: { not: target.nhaTuyenDung.maNTD },
                taiKhoan: { deletedAt: null, trangThai: 'HOATDONG' },
              },
            }),
            tx.nhaTuyenDung.count({
              where: {
                maCongTy: target.nhaTuyenDung.maCongTy,
                maNTD: { not: target.nhaTuyenDung.maNTD },
                vaiTroTrongCongTy: 'OWNER',
                taiKhoan: { deletedAt: null, trangThai: 'HOATDONG' },
              },
            }),
          ]);
          if (otherActiveHrs > 0 && otherActiveOwners === 0) {
            throw new BadRequestException(
              'Không thể khóa Owner duy nhất khi doanh nghiệp vẫn còn nhân sự HR đang hoạt động. Vui lòng chỉ định một Owner khác trước.',
            );
          }
        }

        const updated = await tx.taiKhoan.update({
          where: { maTaiKhoan: targetId },
          data: { trangThai: dto.trangThai },
          select: USER_LIST_SELECT,
        });

        if (
          dto.trangThai === 'HOATDONG' &&
          target.vaiTro === 'NHATUYENDUNG' &&
          target.nhaTuyenDung
        ) {
          await tx.congTy.update({
            where: { maCongTy: target.nhaTuyenDung.maCongTy },
            data: { trangThaiXacThuc: 'DA_XAC_THUC' },
          });
        }

        let autoHiddenJobs = 0;
        if (dto.trangThai === 'KHOA') {
          await tx.passwordResetToken.updateMany({
            where: { maTaiKhoan: targetId, usedAt: null },
            data: { usedAt: new Date() },
          });
          if (target.vaiTro === 'NHATUYENDUNG' && target.nhaTuyenDung) {
            const hiddenRes = await tx.congViec.updateMany({
              where: {
                maNTD: target.nhaTuyenDung.maNTD,
                deletedAt: null,
                trangThai: {
                  in: ['DA_DUYET', 'DANG_TUYEN', 'Đang tuyển', 'ACTIVE'],
                },
              },
              data: { trangThai: 'DA_AN' },
            });
            autoHiddenJobs = hiddenRes.count;
          }
        }

        const reasonText = dto.reason?.trim();
        const title =
          dto.trangThai === 'KHOA'
            ? 'Tài khoản của bạn đã bị khóa bởi Quản trị viên'
            : target.trangThai === 'CHUAKICHHOAT'
              ? 'Tài khoản của bạn đã được kích hoạt'
              : 'Tài khoản của bạn đã được mở khóa';

        const hiddenJobsNote =
          autoHiddenJobs > 0
            ? ` Đồng thời, ${autoHiddenJobs} tin tuyển dụng đang mở của bạn đã được tự động ẩn khỏi hệ thống.`
            : '';

        const content =
          dto.trangThai === 'KHOA'
            ? (reasonText
                ? `Tài khoản đã bị tạm khóa do vi phạm chính sách hệ thống. Lý do: ${reasonText}`
                : 'Tài khoản đã bị tạm khóa do vi phạm chính sách sử dụng của ViecNgon. Vui lòng liên hệ bộ phận hỗ trợ để biết thêm chi tiết.') +
              hiddenJobsNote
            : 'Tài khoản của bạn đã sẵn sàng hoạt động trở lại trên hệ thống ViecNgon.';

        await tx.thongBao.create({
          data: {
            maTaiKhoan: targetId,
            tieuDe: truncateAdminUserText(title, 255),
            noiDung: content,
            trangThai: 'CHUA_DOC',
          },
        });
        return { updatedUser: updated, hiddenJobsCount: autoHiddenJobs };
      },
    );

    await sendAdminUserStatusEmail(
      this.mailerService,
      this.logger,
      updatedUser.email,
      updatedUser.tenNguoiDung,
      dto.trangThai,
      dto.reason,
    );

    void this.auditLog?.record({
      action: 'ADMIN_UPDATE_USER_STATUS',
      module: 'USER',
      entityType: 'ACCOUNT',
      entityId: updatedUser.maTaiKhoan,
      actorRole: 'ADMIN',
      severity: dto.trangThai === 'KHOA' ? 'WARN' : 'INFO',
      summary: `Admin đổi trạng thái tài khoản ${updatedUser.email} -> ${dto.trangThai}.`,
      metadata: {
        after: dto.trangThai,
        hiddenJobsCount,
        reason: dto.reason || null,
      },
    });

    return {
      message:
        dto.trangThai === 'KHOA'
          ? hiddenJobsCount > 0
            ? `Đã khóa tài khoản ${updatedUser.email} và tự động ẩn ${hiddenJobsCount} tin tuyển dụng đang mở.`
            : `Đã khóa tài khoản ${updatedUser.email}.`
          : `Đã kích hoạt tài khoản ${updatedUser.email}.`,
      user: mapAdminUserListItem(updatedUser),
    };
  }

  async updateRole(
    targetId: string,
    dto: UpdateUserRoleDto,
    currentAdminId: string,
  ): Promise<AdminUserActionResponse> {
    if (targetId === currentAdminId) {
      throw new BadRequestException(
        'Không thể thay đổi chức vụ của tài khoản quản trị đang đăng nhập.',
      );
    }

    const updatedUser = await this.prisma.$transaction(async (tx) => {
      const target = await tx.taiKhoan.findFirst({
        where: { maTaiKhoan: targetId, deletedAt: null },
        select: {
          maTaiKhoan: true,
          email: true,
          vaiTro: true,
          trangThai: true,
          nhaTuyenDung: {
            select: {
              maNTD: true,
              maCongTy: true,
              vaiTroTrongCongTy: true,
              congTy: { select: { tenCongTy: true } },
            },
          },
        },
      });
      if (!target) {
        throw new NotFoundException('Không tìm thấy tài khoản người dùng.');
      }
      if (target.vaiTro !== 'NHATUYENDUNG' || !target.nhaTuyenDung) {
        throw new BadRequestException(
          'Chỉ được phép đổi chức vụ trong công ty (Owner / HR) cho tài khoản Nhà tuyển dụng. Không thể thay đổi vai trò hệ thống của Ứng viên hoặc Quản trị viên.',
        );
      }
      if (target.nhaTuyenDung.vaiTroTrongCongTy === dto.vaiTroTrongCongTy) {
        throw new BadRequestException(
          `Nhà tuyển dụng này hiện đã giữ chức vụ ${COMPANY_ROLE_LABELS[dto.vaiTroTrongCongTy]}.`,
        );
      }

      if (
        target.nhaTuyenDung.vaiTroTrongCongTy === 'OWNER' &&
        dto.vaiTroTrongCongTy === 'RECRUITER'
      ) {
        const otherActiveOwners = await tx.nhaTuyenDung.count({
          where: {
            maCongTy: target.nhaTuyenDung.maCongTy,
            maNTD: { not: target.nhaTuyenDung.maNTD },
            vaiTroTrongCongTy: 'OWNER',
            taiKhoan: { deletedAt: null, trangThai: 'HOATDONG' },
          },
        });
        if (otherActiveOwners === 0) {
          throw new BadRequestException(
            'Không thể hạ quyền Owner duy nhất đang hoạt động của doanh nghiệp. Vui lòng chỉ định ít nhất 1 Owner khác trước khi thay đổi.',
          );
        }
      }

      // Mỗi doanh nghiệp chỉ có 1 Owner -> hạ các Owner cũ thành RECRUITER khi chỉ định Owner mới
      if (dto.vaiTroTrongCongTy === 'OWNER') {
        await tx.nhaTuyenDung.updateMany({
          where: {
            maCongTy: target.nhaTuyenDung.maCongTy,
            vaiTroTrongCongTy: 'OWNER',
            maNTD: { not: target.nhaTuyenDung.maNTD },
          },
          data: { vaiTroTrongCongTy: 'RECRUITER' },
        });
      }

      await tx.nhaTuyenDung.update({
        where: { maNTD: target.nhaTuyenDung.maNTD },
        data: { vaiTroTrongCongTy: dto.vaiTroTrongCongTy },
      });

      const updated = await tx.taiKhoan.findUniqueOrThrow({
        where: { maTaiKhoan: targetId },
        select: USER_LIST_SELECT,
      });

      const companyLabel =
        target.nhaTuyenDung.congTy?.tenCongTy || 'doanh nghiệp';
      await tx.thongBao.create({
        data: {
          maTaiKhoan: targetId,
          tieuDe: truncateAdminUserText(
            `Chức vụ tại ${companyLabel} đã được cập nhật thành ${COMPANY_ROLE_LABELS[dto.vaiTroTrongCongTy]}`,
            255,
          ),
          noiDung: `Quản trị viên hệ thống đã cập nhật chức vụ của bạn tại ${companyLabel} thành ${COMPANY_ROLE_LABELS[dto.vaiTroTrongCongTy]}.`,
          trangThai: 'CHUA_DOC',
        },
      });
      return updated;
    });

    void this.auditLog?.record({
      action: 'ADMIN_UPDATE_USER_ROLE',
      module: 'USER',
      entityType: 'ACCOUNT',
      entityId: updatedUser.maTaiKhoan,
      actorRole: 'ADMIN',
      severity: 'WARN',
      summary: `Admin đổi chức vụ của ${updatedUser.email} thành ${dto.vaiTroTrongCongTy}.`,
      metadata: { after: dto.vaiTroTrongCongTy },
    });

    return {
      message: `Đã cập nhật chức vụ của ${updatedUser.email} thành ${COMPANY_ROLE_LABELS[dto.vaiTroTrongCongTy]}.`,
      user: mapAdminUserListItem(updatedUser),
    };
  }

  async checkDeleteConstraints(
    targetId: string,
    currentAdminId: string,
  ): Promise<AdminUserDeleteCheckResponse> {
    const target = await this.prisma.taiKhoan.findFirst({
      where: { maTaiKhoan: targetId, deletedAt: null },
      select: TARGET_ACCOUNT_DELETE_SELECT,
    });
    if (!target) {
      throw new NotFoundException('Không tìm thấy tài khoản người dùng.');
    }

    return evaluateUserDeleteConstraints(this.prisma, target, currentAdminId);
  }

  async softDelete(
    targetId: string,
    dto: DeleteUserDto | undefined,
    currentAdminId: string,
  ): Promise<DeleteAdminUserResponse> {
    if (targetId === currentAdminId) {
      throw new BadRequestException(
        'Không thể tự xóa tài khoản quản trị đang đăng nhập.',
      );
    }

    const deletedAccount = await this.prisma.$transaction(async (tx) => {
      const target = await tx.taiKhoan.findFirst({
        where: { maTaiKhoan: targetId, deletedAt: null },
        select: TARGET_ACCOUNT_DELETE_SELECT,
      });
      if (!target) {
        throw new NotFoundException('Không tìm thấy tài khoản người dùng.');
      }

      const check = await evaluateUserDeleteConstraints(
        tx,
        target,
        currentAdminId,
      );
      if (!check.canDelete) {
        if (
          check.blockers.length === 1 &&
          check.blockers[0].code === 'LAST_ACTIVE_ADMIN'
        ) {
          throw new BadRequestException(check.blockers[0].detail);
        }
        throw new ConflictException({
          statusCode: 409,
          code: 'USER_DELETE_BLOCKED',
          message: check.blockers.map((b) => b.detail).join(' '),
          blockers: check.blockers,
          suggestLock: check.suggestLock,
        });
      }

      const now = new Date();
      await tx.taiKhoan.update({
        where: { maTaiKhoan: targetId },
        data: { trangThai: 'KHOA', deletedAt: now },
      });
      await tx.passwordResetToken.updateMany({
        where: { maTaiKhoan: targetId, usedAt: null },
        data: { usedAt: now },
      });
      await tx.emailVerificationToken.updateMany({
        where: { maTaiKhoan: targetId, usedAt: null },
        data: { usedAt: now },
      });

      const reasonText = dto?.reason?.trim();
      await tx.thongBao.create({
        data: {
          maTaiKhoan: targetId,
          tieuDe: truncateAdminUserText(
            'Tài khoản của bạn đã bị xóa khỏi hệ thống bởi Quản trị viên',
            255,
          ),
          noiDung: reasonText
            ? `Tài khoản đã bị vô hiệu hóa và xóa khỏi hệ thống. Lý do: ${reasonText}`
            : 'Tài khoản đã bị vô hiệu hóa và xóa khỏi hệ thống bởi Quản trị viên.',
          trangThai: 'CHUA_DOC',
        },
      });
      return target;
    });

    void this.auditLog?.record({
      action: 'ADMIN_DELETE_USER',
      module: 'USER',
      entityType: 'ACCOUNT',
      entityId: deletedAccount.maTaiKhoan,
      actorRole: 'ADMIN',
      severity: 'CRITICAL',
      summary: `Admin xóa tài khoản ${deletedAccount.email}.`,
      metadata: { reason: dto?.reason || null },
    });

    return {
      message: `Đã xóa tài khoản ${deletedAccount.email} khỏi hệ thống.`,
      deletedId: deletedAccount.maTaiKhoan,
    };
  }
}
