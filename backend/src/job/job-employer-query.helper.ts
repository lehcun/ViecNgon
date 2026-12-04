import { NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type {
  EmployerJobDetailResponse,
  EmployerJobListItem,
} from '@viecngon/types';
import {
  assertCanAccessEmployerJob,
  getEmployerContext,
  resolveEffectiveEmployerScope,
} from 'src/common/utils/employer-scope.helper';
import { PrismaService } from 'src/prisma/prisma.service';
import { GetEmployerJobsQueryDto } from './dto/get-employer-jobs-query.dto';
import {
  formatEmployerJobDetail,
  formatEmployerJobListItem,
} from './job.mapper';

export async function requireEmployerByUserId(
  prisma: PrismaService,
  userId: string,
) {
  return getEmployerContext(prisma, userId);
}

export async function requireOwnedEmployerJob(
  prisma: PrismaService,
  userId: string,
  jobId: string,
  forbiddenMessage: string,
) {
  const ctx = await getEmployerContext(prisma, userId);
  const job = await prisma.congViec.findFirst({
    where: { maCongViec: jobId, deletedAt: null },
    include: { nhaTuyenDung: true },
  });

  if (!job) {
    throw new NotFoundException(
      `Không tìm thấy tin tuyển dụng với ID: ${jobId}`,
    );
  }

  assertCanAccessEmployerJob(
    ctx,
    {
      maNTD: job.maNTD,
      maCongTy: job.nhaTuyenDung.maCongTy,
      ownerHrName: job.nhaTuyenDung.hoTen,
    },
    'WRITE',
    forbiddenMessage,
  );

  return { nhaTuyenDung: ctx, job };
}

function buildEmployerStatusCounts(
  allCompanyJobs: Array<{ trangThai: string; ngayHetHan: Date | null }>,
  now: Date,
) {
  const countsByStatus = {
    ALL: allCompanyJobs.length,
    DA_DUYET: 0,
    CHO_DUYET: 0,
    TU_CHOI: 0,
    TU_CHUOI: 0,
    NHAP: 0,
    HET_HAN: 0,
    DA_AN: 0,
  };

  allCompanyJobs.forEach((j) => {
    const isExpired = j.ngayHetHan ? new Date(j.ngayHetHan) < now : false;
    const st = j.trangThai?.trim();

    if (isExpired || st === 'HET_HAN' || st === 'Hết hạn') {
      countsByStatus.HET_HAN++;
    } else if (st === 'CHO_DUYET' || st === 'Chờ duyệt') {
      countsByStatus.CHO_DUYET++;
    } else if (st === 'DA_AN' || st === 'Đã ẩn' || st === 'Đã đóng') {
      countsByStatus.DA_AN++;
    } else if (st === 'TU_CHOI' || st === 'TU_CHUOI' || st === 'Từ chối') {
      countsByStatus.TU_CHOI++;
      countsByStatus.TU_CHUOI++;
    } else if (st === 'NHAP' || st === 'Nháp') {
      countsByStatus.NHAP++;
    } else {
      countsByStatus.DA_DUYET++;
    }
  });

  return countsByStatus;
}

export async function getEmployerJobsList(
  prisma: PrismaService,
  userId: string,
  query: GetEmployerJobsQueryDto,
) {
  const { search, status = 'ALL', sortBy = 'newest' } = query;
  const pageNum = Math.max(1, Number(query.page) || 1);
  const limitNum = Math.max(1, Math.min(100, Number(query.limit) || 10));
  const skip = (pageNum - 1) * limitNum;

  const ctx = await getEmployerContext(prisma, userId);
  const scope = resolveEffectiveEmployerScope(ctx, query.scope);
  const targetOwnerHrId =
    ctx.isOwner && scope === 'company'
      ? query.ownerHrId?.trim() || undefined
      : undefined;
  const now = new Date();
  const baseScopeWhere: Prisma.CongViecWhereInput =
    scope === 'company'
      ? {
          deletedAt: null,
          nhaTuyenDung: { maCongTy: ctx.maCongTy },
          ...(targetOwnerHrId ? { maNTD: targetOwnerHrId } : {}),
        }
      : { maNTD: ctx.maNTD, deletedAt: null };

  const allScopedJobs = await prisma.congViec.findMany({
    where: baseScopeWhere,
    select: { maCongViec: true, trangThai: true, ngayHetHan: true },
  });

  const countsByStatus = buildEmployerStatusCounts(allScopedJobs, now);
  const andFilters: Prisma.CongViecWhereInput[] = [baseScopeWhere];

  if (search?.trim()) {
    const term = search.trim();
    andFilters.push({
      OR: [
        { tenCongViec: { contains: term } },
        { thanhPho: { contains: term } },
        { capBac: { contains: term } },
      ],
    });
  }

  if (status && status !== 'ALL') {
    const upperStatus = status.toUpperCase();
    if (upperStatus === 'HET_HAN') {
      andFilters.push({
        OR: [
          { trangThai: { in: ['HET_HAN', 'Hết hạn'] } },
          { ngayHetHan: { lt: now } },
        ],
      });
    } else if (upperStatus === 'DA_DUYET' || upperStatus === 'DANG_TUYEN') {
      andFilters.push({
        trangThai: { in: ['DA_DUYET', 'DANG_TUYEN', 'Đang tuyển'] },
      });
      andFilters.push({
        OR: [{ ngayHetHan: null }, { ngayHetHan: { gte: now } }],
      });
    } else if (upperStatus === 'CHO_DUYET') {
      andFilters.push({ trangThai: { in: ['CHO_DUYET', 'Chờ duyệt'] } });
    } else if (upperStatus === 'DA_AN') {
      andFilters.push({ trangThai: { in: ['DA_AN', 'Đã ẩn', 'Đã đóng'] } });
    } else if (upperStatus === 'TU_CHOI' || upperStatus === 'TU_CHUOI') {
      andFilters.push({
        trangThai: { in: ['TU_CHOI', 'TU_CHUOI', 'Từ chối'] },
      });
    } else if (upperStatus === 'NHAP') {
      andFilters.push({ trangThai: { in: ['NHAP', 'Nháp'] } });
    }
  }

  const whereCondition: Prisma.CongViecWhereInput = { AND: andFilters };

  let orderBy: Prisma.CongViecOrderByWithRelationInput = { ngayDang: 'desc' };
  if (sortBy === 'expiring_soon') {
    orderBy = { ngayHetHan: 'asc' };
  } else if (sortBy === 'most_viewed') {
    orderBy = { luotXem: 'desc' };
  }

  const [total, jobs] = await Promise.all([
    prisma.congViec.count({ where: whereCondition }),
    prisma.congViec.findMany({
      where: whereCondition,
      skip,
      take: limitNum,
      orderBy,
      include: {
        nhaTuyenDung: {
          select: {
            maNTD: true,
            hoTen: true,
            taiKhoan: { select: { email: true } },
          },
        },
        chiNhanh: true,
        congViecKyNangs: { include: { kyNang: true } },
        _count: { select: { donXinViecs: true } },
      },
    }),
  ]);

  const formattedJobs: EmployerJobListItem[] = jobs.map((job) =>
    formatEmployerJobListItem(job, now, ctx.maNTD),
  );

  return {
    data: formattedJobs,
    meta: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
    countsByStatus,
    companyRole: ctx.vaiTroTrongCongTy,
    scope,
  };
}

export async function getEmployerJobDetail(
  prisma: PrismaService,
  userId: string,
  jobId: string,
): Promise<EmployerJobDetailResponse> {
  const ctx = await getEmployerContext(prisma, userId);

  const job = await prisma.congViec.findFirst({
    where: { maCongViec: jobId, deletedAt: null },
    include: {
      nhaTuyenDung: {
        include: { taiKhoan: { select: { email: true } } },
      },
      chiNhanh: true,
      congViecKyNangs: { include: { kyNang: true } },
      _count: { select: { donXinViecs: true } },
    },
  });

  if (!job) {
    throw new NotFoundException(
      `Không tìm thấy tin tuyển dụng với ID: ${jobId}`,
    );
  }

  assertCanAccessEmployerJob(
    ctx,
    {
      maNTD: job.maNTD,
      maCongTy: job.nhaTuyenDung.maCongTy,
      ownerHrName: job.nhaTuyenDung.hoTen,
    },
    'READ',
    'Bạn không có quyền truy cập tin tuyển dụng này.',
  );

  return formatEmployerJobDetail(job, ctx.maNTD);
}
