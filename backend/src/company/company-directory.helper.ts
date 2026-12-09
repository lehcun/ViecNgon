import { Prisma } from '@prisma/client';
import type {
  CompanyDirectoryItem,
  CompanyDirectoryResponse,
  SitemapSlugItem,
} from '@viecngon/types';
import { PrismaService } from 'src/prisma/prisma.service';
import { canonicalCityKey, formatCityLabel } from './company.mapper';
import { QueryCompaniesDto } from './dto/query-companies.dto';

const ACTIVE_JOB_STATUSES = ['DA_DUYET', 'Đang tuyển', 'ACTIVE'];

function buildCityFilter(thanhPho: string): Prisma.CongTyWhereInput {
  const key = canonicalCityKey(thanhPho);
  const patterns =
    key === 'hcm'
      ? ['Hồ Chí Minh', 'HCM']
      : key === 'hanoi'
        ? ['Hà Nội', 'Ha Noi']
        : key === 'danang'
          ? ['Đà Nẵng', 'Da Nang']
          : [thanhPho.trim()];

  return {
    OR: patterns.flatMap((pattern) => [
      { thanhPho: { contains: pattern } },
      { chiNhanhs: { some: { thanhPho: { contains: pattern } } } },
    ]),
  };
}

export async function getCompanyDirectoryHelper(
  prisma: PrismaService,
  query: QueryCompaniesDto,
): Promise<CompanyDirectoryResponse> {
  const now = new Date();
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(48, Math.max(1, Number(query.limit) || 12));
  const skip = (page - 1) * limit;

  const activeJobWhere: Prisma.CongViecWhereInput = {
    trangThai: { in: ACTIVE_JOB_STATUSES },
    deletedAt: null,
    OR: [{ ngayHetHan: null }, { ngayHetHan: { gte: now } }],
  };

  const andConditions: Prisma.CongTyWhereInput[] = [
    { deletedAt: null },
    { trangThaiXacThuc: { not: 'BI_DINH_CHI' } },
    {
      OR: [
        { trangThaiXacThuc: 'DA_XAC_THUC' },
        {
          nhaTuyenDungs: {
            some: { taiKhoan: { trangThai: 'HOATDONG', deletedAt: null } },
          },
        },
      ],
    },
  ];

  if (query.q?.trim()) {
    const keyword = query.q.trim();
    andConditions.push({
      OR: [
        { tenCongTy: { contains: keyword } },
        { chuyenMon: { contains: keyword } },
        { linhVuc: { contains: keyword } },
      ],
    });
  }

  if (query.thanhPho?.trim()) {
    andConditions.push(buildCityFilter(query.thanhPho));
  }

  if (query.moHinhCongTy?.trim()) {
    andConditions.push({
      moHinhCongTy: { contains: query.moHinhCongTy.trim() },
    });
  }

  if (query.hasActiveJobs) {
    andConditions.push({
      nhaTuyenDungs: {
        some: { congViecs: { some: activeJobWhere } },
      },
    });
  }

  const where: Prisma.CongTyWhereInput = { AND: andConditions };

  const [total, companies] = await Promise.all([
    prisma.congTy.count({ where }),
    prisma.congTy.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ ngayCapNhat: 'desc' }, { tenCongTy: 'asc' }],
      select: {
        maCongTy: true,
        tenCongTy: true,
        slug: true,
        logoUrl: true,
        thanhPho: true,
        quocGia: true,
        moHinhCongTy: true,
        quyMo: true,
        chuyenMon: true,
        linhVuc: true,
        trangThaiXacThuc: true,
        nhaTuyenDungs: {
          select: {
            _count: {
              select: { congViecs: { where: activeJobWhere } },
            },
          },
        },
      },
    }),
  ]);

  const companyIds = companies.map((c) => c.maCongTy);
  const reviewMap = new Map<
    string,
    { avgRating: number | null; count: number }
  >();

  if (companyIds.length > 0 && prisma.danhGia?.groupBy) {
    const grouped =
      (await prisma.danhGia.groupBy({
        by: ['maDoiTuongDuocDanhGia'],
        where: {
          maDoiTuongDuocDanhGia: { in: companyIds },
          loaiDoiTuong: 'CONGTY',
          trangThai: 'DA_DUYET',
          deletedAt: null,
        },
        _avg: { rating: true },
        _count: { _all: true },
      })) ?? [];

    for (const row of grouped) {
      if (!row.maDoiTuongDuocDanhGia) continue;
      const count = row._count._all;
      const avg = row._avg.rating !== null ? Number(row._avg.rating) : null;
      reviewMap.set(row.maDoiTuongDuocDanhGia, {
        avgRating: avg !== null ? Math.round(avg * 10) / 10 : null,
        count,
      });
    }
  }

  const data: CompanyDirectoryItem[] = companies.map((company) => {
    const jobCount = company.nhaTuyenDungs.reduce(
      (sum, hr) => sum + hr._count.congViecs,
      0,
    );
    const reviewStats = reviewMap.get(company.maCongTy);
    const reviewCount = reviewStats?.count ?? 0;

    return {
      maCongTy: company.maCongTy,
      tenCongTy: company.tenCongTy,
      slug: company.slug,
      logoUrl: company.logoUrl,
      thanhPho: company.thanhPho ? formatCityLabel(company.thanhPho) : null,
      quocGia: company.quocGia,
      moHinhCongTy: company.moHinhCongTy,
      quyMo: company.quyMo,
      chuyenMon: company.chuyenMon,
      linhVuc: company.linhVuc,
      jobCount,
      rating: reviewCount > 0 ? (reviewStats?.avgRating ?? null) : null,
      reviewCount,
      verified: company.trangThaiXacThuc === 'DA_XAC_THUC',
      isVerified: company.trangThaiXacThuc === 'DA_XAC_THUC',
    };
  });

  return {
    data,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getCompanySitemapSlugsHelper(
  prisma: PrismaService,
): Promise<SitemapSlugItem[]> {
  const now = new Date();
  const companies = await prisma.congTy.findMany({
    where: {
      deletedAt: null,
      trangThaiXacThuc: { not: 'BI_DINH_CHI' },
      OR: [
        { trangThaiXacThuc: 'DA_XAC_THUC' },
        {
          nhaTuyenDungs: {
            some: { taiKhoan: { trangThai: 'HOATDONG', deletedAt: null } },
          },
        },
      ],
    },
    select: { slug: true, ngayCapNhat: true, ngayTao: true },
    orderBy: { ngayCapNhat: 'desc' },
    take: 5000,
  });

  return companies.map((company) => ({
    slug: company.slug,
    updatedAt: (company.ngayCapNhat ?? company.ngayTao ?? now).toISOString(),
  }));
}
