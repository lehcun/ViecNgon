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

async function fetchEmployerStatusCounts(
  prisma: PrismaService,
  baseScopeWhere: Prisma.CongViecWhereInput,
  now: Date,
) {
  const notExpiredWhere: Prisma.CongViecWhereInput = {
    AND: [
      { OR: [{ ngayHetHan: null }, { ngayHetHan: { gte: now } }] },
      { trangThai: { notIn: ['HET_HAN', 'Hết hạn'] } },
    ],
  };

  const [allCount, hetHanCount, choDuyetCount, daAnCount, tuChoiCount, nhapCount] =
    await Promise.all([
      prisma.congViec.count({ where: baseScopeWhere }),
      prisma.congViec.count({
        where: {
          AND: [
            baseScopeWhere,
            {
              OR: [
                { trangThai: { in: ['HET_HAN', 'Hết hạn'] } },
                { ngayHetHan: { lt: now } },
              ],
            },
          ],
        },
      }),
      prisma.congViec.count({
        where: {
          AND: [
            baseScopeWhere,
            notExpiredWhere,
            { trangThai: { in: ['CHO_DUYET', 'Chờ duyệt'] } },
          ],
        },
      }),
      prisma.congViec.count({
        where: {
          AND: [
            baseScopeWhere,
            notExpiredWhere,
            { trangThai: { in: ['DA_AN', 'Đã ẩn', 'Đã đóng'] } },
          ],
        },
      }),
      prisma.congViec.count({
        where: {
          AND: [
            baseScopeWhere,
            notExpiredWhere,
            { trangThai: { in: ['TU_CHOI', 'TU_CHUOI', 'Từ chối'] } },
          ],
        },
      }),
      prisma.congViec.count({
        where: {
          AND: [
            baseScopeWhere,
            notExpiredWhere,
            { trangThai: { in: ['NHAP', 'Nháp'] } },
          ],
        },
      }),
    ]);

  const daDuyetCount = Math.max(
    0,
    allCount -
      hetHanCount -
      choDuyetCount -
      daAnCount -
      tuChoiCount -
      nhapCount,
  );

  return {
    ALL: allCount,
    DA_DUYET: daDuyetCount,
    CHO_DUYET: choDuyetCount,
    TU_CHOI: tuChoiCount,
    TU_CHUOI: tuChoiCount,
    NHAP: nhapCount,
    HET_HAN: hetHanCount,
    DA_AN: daAnCount,
  };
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

  const countsByStatus = await fetchEmployerStatusCounts(
    prisma,
    baseScopeWhere,
    now,
  );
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
