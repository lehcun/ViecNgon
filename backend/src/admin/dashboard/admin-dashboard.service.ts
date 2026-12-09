import { Injectable } from '@nestjs/common';
import type {
  AdminApplicationStatsResponse,
  AdminChartPeriod,
  AdminDashboardMetricsResponse,
  AdminRecentTransactionItem,
  AdminRevenueBreakdownResponse,
  UserGrowthChartResponse,
} from '@viecngon/types';
import { PrismaService } from '../../prisma/prisma.service';
import {
  buildApplicationStatsResponse,
  buildUserGrowthChartResponse,
  calcDashboardGrowth,
} from './admin-dashboard.helper';

@Injectable()
export class AdminDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  private isSuccessfulTransactionStatus(rawStatus?: string | null): boolean {
    const upper = (rawStatus || '').trim().toUpperCase();
    if (!upper) return false;
    if (
      upper.includes('CHO') ||
      upper.includes('PENDING') ||
      upper.includes('LOI') ||
      upper.includes('FAIL') ||
      upper.includes('HUY') ||
      upper.includes('CANCEL') ||
      upper.includes('THAT_BAI')
    ) {
      return false;
    }
    return true;
  }

  async getMetrics(): Promise<AdminDashboardMetricsResponse> {
    const now = new Date();
    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    const [
      candidatesCount,
      employersCount,
      usersThisMonth,
      usersLastMonth,
      pendingJobsCount,
      totalApplicationsCount,
      appsThisMonth,
      appsLastMonth,
      payments,
      campaigns,
    ] = await Promise.all([
      this.prisma.taiKhoan.count({
        where: { vaiTro: 'UNGVIEN', deletedAt: null },
      }),
      this.prisma.taiKhoan.count({
        where: { vaiTro: 'NHATUYENDUNG', deletedAt: null },
      }),
      this.prisma.taiKhoan.count({
        where: {
          vaiTro: { in: ['UNGVIEN', 'NHATUYENDUNG'] },
          deletedAt: null,
          ngayTao: { gte: startOfThisMonth },
        },
      }),
      this.prisma.taiKhoan.count({
        where: {
          vaiTro: { in: ['UNGVIEN', 'NHATUYENDUNG'] },
          deletedAt: null,
          ngayTao: { gte: startOfLastMonth, lt: startOfThisMonth },
        },
      }),
      this.prisma.congViec.count({
        where: {
          deletedAt: null,
          trangThai: { in: ['CHO_DUYET', 'Chờ duyệt'] },
        },
      }),
      this.prisma.donXinViec.count(),
      this.prisma.donXinViec.count({
        where: { ngayNop: { gte: startOfThisMonth } },
      }),
      this.prisma.donXinViec.count({
        where: { ngayNop: { gte: startOfLastMonth, lt: startOfThisMonth } },
      }),
      this.prisma.thanhToan.findMany({
        select: {
          soTienThanhToan: true,
          trangThaiTT: true,
          ngayThanhToan: true,
        },
      }),
      this.prisma.muaQuangCao.findMany({
        select: {
          giaTaiThoiDiemMua: true,
          trangThai: true,
          ngayMua: true,
        },
      }),
    ]);

    const paidPayments = payments.filter((p) =>
      this.isSuccessfulTransactionStatus(p.trangThaiTT),
    );
    const paidCampaigns = campaigns.filter((c) =>
      this.isSuccessfulTransactionStatus(c.trangThai),
    );

    const usePaymentsSource = payments.length > 0;
    const totalRevenue = usePaymentsSource
      ? paidPayments.reduce((s, p) => s + Number(p.soTienThanhToan || 0), 0)
      : paidCampaigns.reduce(
          (s, c) => s + Number(c.giaTaiThoiDiemMua || 0),
          0,
        );

    const revenueThisMonth = usePaymentsSource
      ? paidPayments
          .filter((p) => p.ngayThanhToan >= startOfThisMonth)
          .reduce((s, p) => s + Number(p.soTienThanhToan || 0), 0)
      : paidCampaigns
          .filter((c) => c.ngayMua >= startOfThisMonth)
          .reduce((s, c) => s + Number(c.giaTaiThoiDiemMua || 0), 0);

    const revenueLastMonth = usePaymentsSource
      ? paidPayments
          .filter(
            (p) =>
              p.ngayThanhToan >= startOfLastMonth &&
              p.ngayThanhToan < startOfThisMonth,
          )
          .reduce((s, p) => s + Number(p.soTienThanhToan || 0), 0)
      : paidCampaigns
          .filter(
            (c) =>
              c.ngayMua >= startOfLastMonth && c.ngayMua < startOfThisMonth,
          )
          .reduce((s, c) => s + Number(c.giaTaiThoiDiemMua || 0), 0);

    return {
      totalUsers: {
        count: candidatesCount + employersCount,
        candidatesCount,
        employersCount,
        growthPercent: calcDashboardGrowth(usersThisMonth, usersLastMonth),
      },
      pendingJobs: {
        count: pendingJobsCount,
        requiresImmediateReview: pendingJobsCount > 0,
      },
      totalApplications: {
        count: totalApplicationsCount,
        growthPercent: calcDashboardGrowth(appsThisMonth, appsLastMonth),
      },
      platformRevenue: {
        totalAmount: totalRevenue,
        formattedAmount: `${totalRevenue.toLocaleString('en-US')} VNĐ`,
        growthPercent: calcDashboardGrowth(revenueThisMonth, revenueLastMonth),
      },
    };
  }

  async getUserGrowthChart(
    period: AdminChartPeriod = 'monthly',
  ): Promise<UserGrowthChartResponse> {
    const accounts = await this.prisma.taiKhoan.findMany({
      where: {
        deletedAt: null,
        vaiTro: { in: ['UNGVIEN', 'NHATUYENDUNG'] },
      },
      select: { vaiTro: true, ngayTao: true },
    });
    return buildUserGrowthChartResponse(accounts, period);
  }

  async getApplicationStats(
    period: AdminChartPeriod = 'monthly',
  ): Promise<AdminApplicationStatsResponse> {
    const applications = await this.prisma.donXinViec.findMany({
      select: { trangThai: true, ngayNop: true },
    });
    return buildApplicationStatsResponse(applications, period);
  }

  async getRecentTransactions(): Promise<AdminRecentTransactionItem[]> {
    const payments = await this.prisma.thanhToan.findMany({
      take: 5,
      orderBy: { ngayThanhToan: 'desc' },
      include: {
        muaQuangCao: {
          include: {
            goiQuangCao: true,
            nhaTuyenDung: { include: { congTy: true } },
          },
        },
      },
    });

    if (payments.length > 0) {
      return payments.map((p, idx) => {
        const amount = Number(p.soTienThanhToan || 0);
        const rawStatus = (p.trangThaiTT || '').toUpperCase();
        let status: 'PAID' | 'PENDING' | 'FAILED' = 'PAID';
        if (rawStatus.includes('CHO') || rawStatus.includes('PENDING')) {
          status = 'PENDING';
        } else if (
          rawStatus.includes('LOI') ||
          rawStatus.includes('HUY') ||
          rawStatus.includes('FAIL')
        ) {
          status = 'FAILED';
        }

        return {
          id: p.maThanhToan,
          transactionCode: p.maGiaoDichDoiTac || `#VN-${10284 - idx}`,
          companyName:
            p.muaQuangCao?.nhaTuyenDung?.congTy?.tenCongTy || 'Doanh nghiệp IT',
          companyLogo: p.muaQuangCao?.nhaTuyenDung?.congTy?.logoUrl || null,
          packageName:
            p.muaQuangCao?.goiQuangCao?.tieuDe ||
            p.muaQuangCao?.tieuDe ||
            'Gói Dịch Vụ',
          amount,
          formattedAmount: `${amount.toLocaleString('en-US')} VNĐ`,
          paidAt: p.ngayThanhToan,
          status,
        };
      });
    }

    const campaigns = await this.prisma.muaQuangCao.findMany({
      take: 5,
      orderBy: { ngayMua: 'desc' },
      include: {
        goiQuangCao: true,
        nhaTuyenDung: { include: { congTy: true } },
      },
    });

    return campaigns.map((c, idx) => {
      const amount = Number(c.giaTaiThoiDiemMua || 0);
      const rawStatus = (c.trangThai || '').toUpperCase();
      return {
        id: c.maMua,
        transactionCode: `#VN-${10284 - idx}`,
        companyName: c.nhaTuyenDung?.congTy?.tenCongTy || 'Doanh nghiệp IT',
        companyLogo: c.nhaTuyenDung?.congTy?.logoUrl || null,
        packageName: c.goiQuangCao?.tieuDe || c.tieuDe || 'Gói Tuyển Dụng',
        amount,
        formattedAmount: `${amount.toLocaleString('en-US')} VNĐ`,
        paidAt: c.ngayMua,
        status: rawStatus.includes('CHO') ? 'PENDING' : 'PAID',
      };
    });
  }

  async getRevenueBreakdown(): Promise<AdminRevenueBreakdownResponse> {
    const now = new Date();
    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    const [payments, campaigns] = await Promise.all([
      this.prisma.thanhToan.findMany({
        include: {
          muaQuangCao: { include: { goiQuangCao: true } },
        },
      }),
      this.prisma.muaQuangCao.findMany({
        include: { goiQuangCao: true },
      }),
    ]);

    const packageMap = new Map<string, number>();
    let totalRevenue = 0;
    let thisMonthRevenue = 0;
    let lastMonthRevenue = 0;

    if (payments.length > 0) {
      for (const p of payments) {
        if (!this.isSuccessfulTransactionStatus(p.trangThaiTT)) continue;
        const pkgName =
          p.muaQuangCao?.goiQuangCao?.tieuDe ||
          p.muaQuangCao?.tieuDe ||
          'Gói Tiêu Chuẩn';
        const price = Number(p.soTienThanhToan || 0);
        totalRevenue += price;
        packageMap.set(pkgName, (packageMap.get(pkgName) || 0) + price);
        if (p.ngayThanhToan >= startOfThisMonth) {
          thisMonthRevenue += price;
        } else if (
          p.ngayThanhToan >= startOfLastMonth &&
          p.ngayThanhToan < startOfThisMonth
        ) {
          lastMonthRevenue += price;
        }
      }
    } else {
      for (const item of campaigns) {
        if (!this.isSuccessfulTransactionStatus(item.trangThai)) continue;
        const pkgName =
          item.goiQuangCao?.tieuDe || item.tieuDe || 'Gói Tiêu Chuẩn';
        const price = Number(item.giaTaiThoiDiemMua || 0);
        totalRevenue += price;
        packageMap.set(pkgName, (packageMap.get(pkgName) || 0) + price);
        if (item.ngayMua >= startOfThisMonth) {
          thisMonthRevenue += price;
        } else if (
          item.ngayMua >= startOfLastMonth &&
          item.ngayMua < startOfThisMonth
        ) {
          lastMonthRevenue += price;
        }
      }
    }

    const palette = ['#60A5FA', '#2563EB', '#0F172A', '#10B981', '#8B5CF6'];
    const packages = Array.from(packageMap.entries()).map(
      ([packageName, amount], idx) => ({
        packageName,
        amount,
        formattedAmount: `${amount.toLocaleString('en-US')} VNĐ`,
        percentage:
          totalRevenue > 0 ? Math.round((amount / totalRevenue) * 100) : 0,
        color: palette[idx % palette.length],
      }),
    );

    const shortTotalRevenue =
      totalRevenue >= 1_000_000
        ? `${Math.round(totalRevenue / 1_000_000)}M`
        : `${totalRevenue.toLocaleString('en-US')}`;

    const monthYearLabel = now.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });

    return {
      totalRevenue,
      formattedTotalRevenue: `${totalRevenue.toLocaleString('en-US')} VNĐ`,
      shortTotalRevenue,
      growthPercent: calcDashboardGrowth(thisMonthRevenue, lastMonthRevenue),
      periodLabel: `${monthYearLabel} · Doanh thu thực nhận`,
      packages,
    };
  }
}
