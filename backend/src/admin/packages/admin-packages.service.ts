import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type {
  AdminPackageActionResponse,
  AdminPackagesListResponse,
  AdminTransactionsListResponse,
  ConfirmAdminTransactionResponse,
  DeleteAdminPackageResponse,
} from '@viecngon/types';
import { AuditLogService } from '../../audit/audit-log.service';
import { PrismaService } from '../../prisma/prisma.service';
import {
  buildAdminTxStatusFilter,
  mapAdminPackage,
  mapAdminTransaction,
  normalizeAdminTxStatus,
  PACKAGE_SELECT,
  serializePackageFeatures,
  TRANSACTION_SELECT,
  truncateAdminPackageText,
} from './admin-packages.mapper';
import type { CreateAdminPackageDto } from './dto/create-admin-package.dto';
import type { QueryAdminPackagesDto } from './dto/query-admin-packages.dto';
import type { QueryAdminTransactionsDto } from './dto/query-admin-transactions.dto';
import type { UpdateAdminPackageDto } from './dto/update-admin-package.dto';
import type { UpdatePackageStatusDto } from './dto/update-package-status.dto';

@Injectable()
export class AdminPackagesService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly auditLog?: AuditLogService,
  ) {}

  async findAllPackages(
    query: QueryAdminPackagesDto,
  ): Promise<AdminPackagesListResponse> {
    const keyword = query.q?.trim();
    const where: Prisma.GoiQuangCaoWhereInput = {};

    if (query.status && query.status !== 'ALL') {
      where.trangThai = query.status;
    }
    if (keyword) {
      where.OR = [
        { tieuDe: { contains: keyword } },
        { loaiQuangCao: { contains: keyword } },
        { moTaNgan: { contains: keyword } },
      ];
    }

    const rows = await this.prisma.goiQuangCao.findMany({
      where,
      select: PACKAGE_SELECT,
      orderBy: [{ capDoUuTien: 'asc' }, { gia: 'asc' }],
    });

    const items = rows.map((row) => mapAdminPackage(row));
    const active = items.filter((item) => item.trangThai === 'HOATDONG').length;
    const hidden = items.filter((item) => item.trangThai === 'DA_AN').length;

    return { items, summary: { total: items.length, active, hidden } };
  }

  async createPackage(
    dto: CreateAdminPackageDto,
  ): Promise<AdminPackageActionResponse> {
    const created = await this.prisma.goiQuangCao.create({
      data: {
        tieuDe: truncateAdminPackageText(dto.tieuDe, 100),
        loaiQuangCao: dto.loaiQuangCao
          ? truncateAdminPackageText(dto.loaiQuangCao, 50)
          : null,
        gia: Math.round(dto.gia),
        thoiGianHieuLuc: dto.thoiGianHieuLuc,
        soLuotDangTin: dto.soLuotDangTin,
        capDoUuTien: dto.capDoUuTien,
        loaiHuyHieu: dto.loaiHuyHieu ?? null,
        moTaNgan: dto.moTaNgan
          ? truncateAdminPackageText(dto.moTaNgan, 255)
          : null,
        quyenLoiJson: serializePackageFeatures(dto.quyenLoi),
        trangThai: 'HOATDONG',
        ngayTao: new Date(),
      },
      select: PACKAGE_SELECT,
    });

    void this.auditLog?.record({
      action: 'ADMIN_CREATE_PACKAGE',
      module: 'PACKAGE',
      entityType: 'PACKAGE',
      entityId: created.maGoi,
      actorRole: 'ADMIN',
      summary: `Admin tạo gói dịch vụ "${created.tieuDe}".`,
      metadata: {
        gia: Number(created.gia),
        soLuotDangTin: created.soLuotDangTin,
      },
    });

    return {
      message: `Đã tạo gói dịch vụ "${created.tieuDe}".`,
      package: mapAdminPackage(created),
    };
  }

  async updatePackage(
    id: string,
    dto: UpdateAdminPackageDto,
  ): Promise<AdminPackageActionResponse> {
    const existing = await this.prisma.goiQuangCao.findUnique({
      where: { maGoi: id },
      select: { maGoi: true },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy gói dịch vụ.');
    }

    const data: Prisma.GoiQuangCaoUpdateInput = {};
    if (dto.tieuDe !== undefined) {
      data.tieuDe = truncateAdminPackageText(dto.tieuDe, 100);
    }
    if (dto.loaiQuangCao !== undefined) {
      data.loaiQuangCao = dto.loaiQuangCao
        ? truncateAdminPackageText(dto.loaiQuangCao, 50)
        : null;
    }
    if (dto.gia !== undefined) data.gia = Math.round(dto.gia);
    if (dto.thoiGianHieuLuc !== undefined) {
      data.thoiGianHieuLuc = dto.thoiGianHieuLuc;
    }
    if (dto.soLuotDangTin !== undefined) {
      data.soLuotDangTin = dto.soLuotDangTin;
    }
    if (dto.capDoUuTien !== undefined) data.capDoUuTien = dto.capDoUuTien;
    if (dto.loaiHuyHieu !== undefined) data.loaiHuyHieu = dto.loaiHuyHieu;
    if (dto.moTaNgan !== undefined) {
      data.moTaNgan = dto.moTaNgan
        ? truncateAdminPackageText(dto.moTaNgan, 255)
        : null;
    }
    if (dto.quyenLoi !== undefined) {
      data.quyenLoiJson = serializePackageFeatures(dto.quyenLoi);
    }

    const updated = await this.prisma.goiQuangCao.update({
      where: { maGoi: id },
      data,
      select: PACKAGE_SELECT,
    });

    void this.auditLog?.record({
      action: 'ADMIN_UPDATE_PACKAGE',
      module: 'PACKAGE',
      entityType: 'PACKAGE',
      entityId: updated.maGoi,
      actorRole: 'ADMIN',
      summary: `Admin cập nhật gói dịch vụ "${updated.tieuDe}".`,
      metadata: {
        gia: Number(updated.gia),
        soLuotDangTin: updated.soLuotDangTin,
      },
    });

    return {
      message: `Đã cập nhật gói dịch vụ "${updated.tieuDe}".`,
      package: mapAdminPackage(updated),
    };
  }

  async updatePackageStatus(
    id: string,
    dto: UpdatePackageStatusDto,
  ): Promise<AdminPackageActionResponse> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.goiQuangCao.findUnique({
        where: { maGoi: id },
        select: { maGoi: true, tieuDe: true, trangThai: true },
      });
      if (!existing) {
        throw new NotFoundException('Không tìm thấy gói dịch vụ.');
      }

      if (dto.trangThai === 'DA_AN' && existing.trangThai !== 'DA_AN') {
        const otherActiveCount = await tx.goiQuangCao.count({
          where: { maGoi: { not: id }, trangThai: 'HOATDONG' },
        });
        if (otherActiveCount === 0) {
          throw new BadRequestException(
            'Không thể ẩn gói dịch vụ đang mở bán cuối cùng trên hệ thống. Vui lòng tạo hoặc mở bán ít nhất 1 gói khác trước.',
          );
        }
      }

      return tx.goiQuangCao.update({
        where: { maGoi: id },
        data: { trangThai: dto.trangThai },
        select: PACKAGE_SELECT,
      });
    });

    void this.auditLog?.record({
      action: 'ADMIN_UPDATE_PACKAGE_STATUS',
      module: 'PACKAGE',
      entityType: 'PACKAGE',
      entityId: updated.maGoi,
      actorRole: 'ADMIN',
      severity: dto.trangThai === 'DA_AN' ? 'WARN' : 'INFO',
      summary: `Admin ${dto.trangThai === 'DA_AN' ? 'ẩn' : 'mở bán lại'} gói dịch vụ "${updated.tieuDe}".`,
      metadata: { trangThai: dto.trangThai },
    });

    return {
      message:
        dto.trangThai === 'DA_AN'
          ? `Đã ẩn gói "${updated.tieuDe}" khỏi trang bảng giá.`
          : `Đã hiển thị lại gói "${updated.tieuDe}" trên trang bảng giá.`,
      package: mapAdminPackage(updated),
    };
  }

  async deletePackage(id: string): Promise<DeleteAdminPackageResponse> {
    const deleted = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.goiQuangCao.findUnique({
        where: { maGoi: id },
        select: { maGoi: true, tieuDe: true, trangThai: true },
      });
      if (!existing) {
        throw new NotFoundException('Không tìm thấy gói dịch vụ.');
      }

      const [purchasesCount, otherActiveCount] = await Promise.all([
        tx.muaQuangCao.count({ where: { maGoi: id } }),
        existing.trangThai === 'HOATDONG'
          ? tx.goiQuangCao.count({
              where: { maGoi: { not: id }, trangThai: 'HOATDONG' },
            })
          : Promise.resolve(1),
      ]);

      const blockers: Array<{ code: string; count: number; detail: string }> =
        [];
      if (purchasesCount > 0) {
        blockers.push({
          code: 'PACKAGE_HAS_PURCHASES',
          count: purchasesCount,
          detail: `Gói đã có ${purchasesCount} lượt mua trong lịch sử giao dịch. Không thể xóa để giữ toàn vẹn hóa đơn; hãy dùng chức năng "Ẩn gói" nếu muốn ngừng bán.`,
        });
      }
      if (existing.trangThai === 'HOATDONG' && otherActiveCount === 0) {
        blockers.push({
          code: 'PACKAGE_LAST_ACTIVE',
          count: 1,
          detail:
            'Đây là gói dịch vụ đang mở bán cuối cùng trên hệ thống. Vui lòng tạo hoặc mở bán ít nhất 1 gói khác trước khi xóa.',
        });
      }

      if (blockers.length > 0) {
        throw new ConflictException({
          statusCode: 409,
          code: 'PACKAGE_DELETE_BLOCKED',
          message: blockers.map((b) => b.detail).join(' '),
          blockers,
          suggestHide:
            existing.trangThai === 'HOATDONG' && otherActiveCount > 0,
        });
      }

      await tx.goiQuangCao.delete({ where: { maGoi: id } });
      return existing;
    });

    void this.auditLog?.record({
      action: 'ADMIN_DELETE_PACKAGE',
      module: 'PACKAGE',
      entityType: 'PACKAGE',
      entityId: deleted.maGoi,
      actorRole: 'ADMIN',
      severity: 'WARN',
      summary: `Admin xóa gói dịch vụ "${deleted.tieuDe}".`,
      metadata: { before: deleted.trangThai, after: 'DELETED' },
    });

    return {
      message: `Đã xóa vĩnh viễn gói dịch vụ "${deleted.tieuDe}".`,
      deletedId: deleted.maGoi,
    };
  }

  async findAllTransactions(
    query: QueryAdminTransactionsDto,
  ): Promise<AdminTransactionsListResponse> {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(50, Math.max(1, query.limit ?? 12));
    const keyword = query.q?.trim();
    const andConditions: Prisma.ThanhToanWhereInput[] = [];

    if (query.status && query.status !== 'ALL') {
      andConditions.push(buildAdminTxStatusFilter(query.status));
    }
    if (query.packageId && query.packageId !== 'ALL') {
      andConditions.push({ muaQuangCao: { maGoi: query.packageId } });
    }
    if (keyword) {
      andConditions.push({
        OR: [
          { maGiaoDichDoiTac: { contains: keyword } },
          { ghiChu: { contains: keyword } },
          { muaQuangCao: { goiQuangCao: { tieuDe: { contains: keyword } } } },
          {
            muaQuangCao: {
              nhaTuyenDung: { taiKhoan: { email: { contains: keyword } } },
            },
          },
          {
            muaQuangCao: {
              nhaTuyenDung: { congTy: { tenCongTy: { contains: keyword } } },
            },
          },
        ],
      });
    }

    const where: Prisma.ThanhToanWhereInput =
      andConditions.length > 0 ? { AND: andConditions } : {};

    const [
      rows,
      totalCount,
      successCount,
      pendingCount,
      failedCount,
      revenueAgg,
    ] = await Promise.all([
      this.prisma.thanhToan.findMany({
        where,
        select: TRANSACTION_SELECT,
        orderBy: { ngayThanhToan: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.thanhToan.count({ where }),
      this.prisma.thanhToan.count({
        where: { AND: [where, buildAdminTxStatusFilter('THANH_CONG')] },
      }),
      this.prisma.thanhToan.count({
        where: { AND: [where, buildAdminTxStatusFilter('CHO_THANH_TOAN')] },
      }),
      this.prisma.thanhToan.count({
        where: { AND: [where, buildAdminTxStatusFilter('THAT_BAI')] },
      }),
      this.prisma.thanhToan.aggregate({
        where: { AND: [where, buildAdminTxStatusFilter('THANH_CONG')] },
        _sum: { soTienThanhToan: true },
      }),
    ]);

    return {
      items: rows.map((row) => mapAdminTransaction(row)),
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limit)),
      },
      summary: {
        totalCount,
        successCount,
        pendingCount,
        failedCount,
        totalSuccessRevenue: Number(revenueAgg._sum.soTienThanhToan || 0),
      },
    };
  }

  async confirmTransaction(
    id: string,
  ): Promise<ConfirmAdminTransactionResponse> {
    const updatedTx = await this.prisma.$transaction(async (tx) => {
      const target = await tx.thanhToan.findUnique({
        where: { maThanhToan: id },
        select: {
          maThanhToan: true,
          maGiaoDichDoiTac: true,
          trangThaiTT: true,
          muaQuangCao: {
            select: {
              maMua: true,
              goiQuangCao: { select: { tieuDe: true } },
              nhaTuyenDung: { select: { maTaiKhoan: true } },
            },
          },
        },
      });
      if (!target) {
        throw new NotFoundException('Không tìm thấy giao dịch thanh toán.');
      }
      if (normalizeAdminTxStatus(target.trangThaiTT) === 'THANH_CONG') {
        throw new BadRequestException(
          'Giao dịch này đã được xác nhận thành công trước đó.',
        );
      }

      const updated = await tx.thanhToan.update({
        where: { maThanhToan: id },
        data: { trangThaiTT: 'Thành công' },
        select: TRANSACTION_SELECT,
      });

      await tx.muaQuangCao.update({
        where: { maMua: target.muaQuangCao.maMua },
        data: { trangThai: 'Đang chạy' },
      });

      await tx.thongBao.create({
        data: {
          maTaiKhoan: target.muaQuangCao.nhaTuyenDung.maTaiKhoan,
          tieuDe: truncateAdminPackageText(
            `Đã xác nhận thanh toán gói ${target.muaQuangCao.goiQuangCao.tieuDe}`,
            255,
          ),
          noiDung: `Giao dịch ${target.maGiaoDichDoiTac} đã được Quản trị viên xác nhận thành công. Gói dịch vụ "${target.muaQuangCao.goiQuangCao.tieuDe}" của bạn đã được kích hoạt.`,
          trangThai: 'CHUA_DOC',
        },
      });
      return updated;
    });

    void this.auditLog?.record({
      action: 'ADMIN_CONFIRM_TRANSACTION',
      module: 'PACKAGE',
      entityType: 'TRANSACTION',
      entityId: updatedTx.maThanhToan,
      actorRole: 'ADMIN',
      summary: `Admin xác nhận thanh toán giao dịch ${updatedTx.maGiaoDichDoiTac}.`,
      metadata: {
        amount: Number(updatedTx.soTienThanhToan),
        after: 'Thành công',
      },
    });

    return {
      message: `Đã xác nhận thanh toán thành công cho giao dịch ${updatedTx.maGiaoDichDoiTac}.`,
      transaction: mapAdminTransaction(updatedTx),
    };
  }
}
