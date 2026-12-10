import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { PrismaService } from 'src/prisma/prisma.service';
import type { EmployerQuotaSummary, PackageResponse } from '@viecngon/types';
import { AuditLogService } from 'src/audit/audit-log.service';
import {
  assertEmployerOwner,
  getEmployerContext,
} from 'src/common/utils/employer-scope.helper';
import { resolvePackageTierTemplate } from 'src/common/utils/package-tiers.util';
import { computeEmployerQuotaSummary } from 'src/job/job-quota.helper';

@Injectable()
export class CampaignService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly auditLog?: AuditLogService,
  ) {}

  private parseStoredFeatures(
    quyenLoiJson: string | null | undefined,
    fallbackFeatures: string[],
  ): string[] {
    if (!quyenLoiJson) {
      return fallbackFeatures;
    }

    try {
      const parsed: unknown = JSON.parse(quyenLoiJson);
      if (
        Array.isArray(parsed) &&
        parsed.every((item) => typeof item === 'string')
      ) {
        return parsed;
      }
    } catch {
      return fallbackFeatures;
    }

    return fallbackFeatures;
  }

  // 1. API lấy danh sách Gói quảng cáo đang mở bán (Hiển thị ở trang Pricing)
  async getPackages(): Promise<PackageResponse[]> {
    const packages = await this.prisma.goiQuangCao.findMany({
      where: { trangThai: 'HOATDONG' },
      orderBy: [{ capDoUuTien: 'asc' }, { gia: 'asc' }],
    });

    return packages.map((pkg) => {
      const template = resolvePackageTierTemplate({
        tieuDe: pkg.tieuDe,
        loaiQuangCao: pkg.loaiQuangCao,
        capDoUuTien: pkg.capDoUuTien,
      });

      return {
        maGoi: pkg.maGoi,
        tieuDe: pkg.tieuDe,
        loaiQuangCao: pkg.loaiQuangCao || template.loaiQuangCao,
        gia: Number(pkg.gia),
        thoiGianHieuLuc: pkg.thoiGianHieuLuc ?? template.durationDays,
        soLuotDangTin: pkg.soLuotDangTin ?? template.postCredits,
        priorityLevel: pkg.capDoUuTien || template.priorityLevel,
        badgeType: template.badgeType,
        badgeText: template.badgeText,
        description: pkg.moTaNgan || template.description,
        inheritedFrom: template.inheritedFrom,
        isPopular: template.isPopular,
        features: this.parseStoredFeatures(pkg.quyenLoiJson, template.features),
      };
    });
  }

  // 2. API lấy danh sách chiến dịch của HR
  async getMyCampaigns(maTaiKhoan: string) {
    const hr = await this.prisma.nhaTuyenDung.findUnique({
      where: { maTaiKhoan },
    });

    if (!hr) {
      throw new NotFoundException('Không tìm thấy tài khoản nhà tuyển dụng');
    }

    const campaigns = await this.prisma.muaQuangCao.findMany({
      where: hr.maCongTy
        ? { nhaTuyenDung: { maCongTy: hr.maCongTy } }
        : { maNTD: hr.maNTD },
      include: {
        goiQuangCao: {
          select: {
            tieuDe: true,
            capDoUuTien: true,
            loaiHuyHieu: true,
          },
        },
      },
      orderBy: { ngayMua: 'desc' },
    });

    return campaigns.map((cam) => ({
      id: cam.maMua,
      maMua: cam.maMua,
      tieuDe: cam.tieuDe,
      tenGoi: cam.goiQuangCao.tieuDe,
      giaTaiThoiDiemMua: Number(cam.giaTaiThoiDiemMua),
      soLuotConLai: cam.soLuotConLai ?? 0,
      ngayMua: cam.ngayMua,
      ngayKetThuc: cam.ngayKetThuc,
      trangThai: cam.trangThai,
      priorityLevel: cam.goiQuangCao.capDoUuTien,
      badgeType: cam.goiQuangCao.loaiHuyHieu,
    }));
  }

  // 2.1 API lấy tổng quan lượt đăng tin (gói trả phí + 2 tin cơ bản miễn phí/tháng)
  async getQuotaSummary(maTaiKhoan: string): Promise<EmployerQuotaSummary> {
    const hr = await getEmployerContext(this.prisma, maTaiKhoan);
    return computeEmployerQuotaSummary(this.prisma, hr.maCongTy);
  }

  // 3. API Thanh toán & Kích hoạt gói dịch vụ trong Transaction
  async purchasePackage(maTaiKhoan: string, maGoi: string) {
    const hr = await getEmployerContext(this.prisma, maTaiKhoan);
    assertEmployerOwner(hr, 'mua gói dịch vụ quảng cáo cho công ty');

    const company = await this.prisma.congTy.findUnique({
      where: { maCongTy: hr.maCongTy },
      select: { trangThaiXacThuc: true, lyDoDinhChi: true },
    });
    if (company?.trangThaiXacThuc === 'BI_DINH_CHI') {
      throw new ForbiddenException(
        `Doanh nghiệp hiện đang bị tạm đình chỉ hoạt động (${company.lyDoDinhChi || 'vi phạm chính sách'}), không thể mua gói dịch vụ mới.`,
      );
    }

    const pkg = await this.prisma.goiQuangCao.findUnique({
      where: { maGoi },
    });
    if (!pkg) throw new NotFoundException('Không tìm thấy gói dịch vụ này');
    if (pkg.trangThai !== 'HOATDONG') {
      throw new BadRequestException(
        'Gói dịch vụ này hiện đã ngừng cung cấp.',
      );
    }

    const template = resolvePackageTierTemplate({
      tieuDe: pkg.tieuDe,
      loaiQuangCao: pkg.loaiQuangCao,
      capDoUuTien: pkg.capDoUuTien,
    });
    const priorityLevel = pkg.capDoUuTien || template.priorityLevel;
    const badgeType = (pkg.loaiHuyHieu || template.badgeType).slice(0, 30);
    const durationDays = pkg.thoiGianHieuLuc || template.durationDays;
    const postCredits = pkg.soLuotDangTin || template.postCredits;

    const now = new Date();
    const endDate = new Date(now);
    endDate.setDate(now.getDate() + durationDays);

    const purchaseResult = await this.prisma.$transaction(async (tx) => {
      const campaignTitle =
        `Chiến dịch ${pkg.tieuDe} - Tháng ${now.getMonth() + 1}`.slice(0, 100);

      // 3.1 Tạo bản ghi Mua Quảng Cáo
      const newCampaign = await tx.muaQuangCao.create({
        data: {
          tieuDe: campaignTitle,
          giaTaiThoiDiemMua: pkg.gia,
          soLuotConLai: postCredits,
          ngayBatDau: now,
          ngayKetThuc: endDate,
          ngayMua: now,
          trangThai: 'Đang chạy',
          maNTD: hr.maNTD,
          maCongTy: hr.maCongTy,
          maGoi: pkg.maGoi,
        },
      });

      // 3.2 Tạo hóa đơn thanh toán
      // shortcut: simulated VNPay checkout auto-approves without gateway IPN, upgrade to real VNPay signature callback before charging real money
      const txSuffix = randomBytes(3).toString('hex').toUpperCase();
      await tx.thanhToan.create({
        data: {
          ngayThanhToan: now,
          soTienThanhToan: pkg.gia,
          phuongThucTT: 'VNPay (Giả lập)',
          trangThaiTT: 'Thành công',
          ghiChu: `Thanh toán thành công gói ${pkg.tieuDe}`.slice(0, 255),
          maGiaoDichDoiTac: `VNPAY_${Date.now()}_${txSuffix}`.slice(0, 100),
          maMua: newCampaign.maMua,
        },
      });

      // 3.3 Tạo thông báo cho HR
      await tx.thongBao.create({
        data: {
          tieuDe: '💳 Thanh toán gói dịch vụ thành công'.slice(0, 100),
          noiDung:
            `Bạn đã kích hoạt ${pkg.tieuDe} (+${postCredits} lượt đăng tin, hiệu lực ${durationDays} ngày).`.slice(
              0,
              255,
            ),
          trangThai: 'CHUA_DOC',
          maTaiKhoan,
        },
      });

      // 3.5 Gửi thông báo giao dịch gói mới cho toàn bộ Quản trị viên đang hoạt động
      const activeAdmins = await tx.taiKhoan.findMany({
        where: {
          vaiTro: 'ADMIN',
          trangThai: 'HOATDONG',
          deletedAt: null,
        },
        select: { maTaiKhoan: true },
      });

      if (activeAdmins.length > 0) {
        const amountDisplay = `${Number(pkg.gia).toLocaleString('vi-VN')} VNĐ`;
        const adminTitle = `Đơn mua gói dịch vụ mới: ${pkg.tieuDe}`.slice(
          0,
          255,
        );
        const adminContent = `Doanh nghiệp vừa thanh toán gói "${pkg.tieuDe}" (${amountDisplay}, +${postCredits} lượt đăng tin). Kiểm tra chi tiết tại mục Gói dịch vụ & Giao dịch.`;

        await tx.thongBao.createMany({
          data: activeAdmins.map((admin) => ({
            maTaiKhoan: admin.maTaiKhoan,
            tieuDe: adminTitle,
            noiDung: adminContent,
            trangThai: 'CHUA_DOC',
          })),
        });
      }

      const result = {
        message: 'Thanh toán và kích hoạt gói thành công!',
        campaignId: newCampaign.maMua,
        priorityLevel,
        badgeType,
      };
      return result;
    });

    void this.auditLog?.record({
      action: 'EMPLOYER_PURCHASE_PACKAGE',
      module: 'PACKAGE',
      entityType: 'CAMPAIGN',
      entityId: purchaseResult.campaignId,
      actorId: maTaiKhoan,
      actorRole: 'NHATUYENDUNG',
      summary: `Nhà tuyển dụng mua và kích hoạt gói "${pkg.tieuDe}" (+${postCredits} lượt đăng tin).`,
      metadata: {
        packageId: pkg.maGoi,
        amount: Number(pkg.gia),
        postCredits,
      },
    });

    return purchaseResult;
  }
}
