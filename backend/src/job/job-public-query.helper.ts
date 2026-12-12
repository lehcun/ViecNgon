import { NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type {
  JobDetailResponse,
  JobWithRelations,
  SitemapSlugItem,
} from '@viecngon/types';
import { resolveCandidateJobApplicationStates } from 'src/applications/company-application-lock.helper';
import { PrismaService } from 'src/prisma/prisma.service';
import { JobSortBy, SearchJobsDto } from './dto/search-jobs.dto';
import {
  buildPublicJobsWhere,
  PUBLIC_ACTIVE_COMPANY_WHERE,
  PUBLIC_ACTIVE_JOB_STATUSES,
} from './job-public-where.helper';
import { formatJobData } from './job.mapper';

export async function getPublicJobs(
  prisma: PrismaService,
  filters: SearchJobsDto,
  userId?: string,
) {
  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(filters.limit) || 10));
  const skip = (page - 1) * limit;
  const sortBy = filters.sortBy ?? JobSortBy.NEWEST;
  const whereCondition = buildPublicJobsWhere(filters, new Date());

  let orderBy: Prisma.CongViecOrderByWithRelationInput[] = [
    { doUuTien: 'desc' },
    { lastRefreshedAt: 'desc' },
    { ngayDang: 'desc' },
  ];
  if (sortBy === JobSortBy.SALARY_DESC) {
    orderBy = [
      { mucLuongToiDa: 'desc' },
      { mucLuongToiThieu: 'desc' },
      { ngayDang: 'desc' },
    ];
  } else if (sortBy === JobSortBy.MOST_VIEWED) {
    orderBy = [{ luotXem: 'desc' }, { ngayDang: 'desc' }];
  }

  const [jobs, total] = await Promise.all([
    prisma.congViec.findMany({
      where: whereCondition,
      skip,
      take: limit,
      orderBy,
      include: {
        nhaTuyenDung: { include: { congTy: true } },
        chiNhanh: true,
        congViecKyNangs: { include: { kyNang: true } },
      },
    }),
    prisma.congViec.count({ where: whereCondition }),
  ]);

  const appStates = await resolveCandidateJobApplicationStates(
    prisma,
    userId,
    jobs.map((job) => ({
      maCongViec: job.maCongViec,
      maCongTy: job.nhaTuyenDung?.maCongTy,
    })),
  );

  const totalPages = Math.ceil(total / limit) || 1;
  return {
    data: jobs.map((job) =>
      formatJobData(
        job as unknown as JobWithRelations,
        appStates.get(job.maCongViec),
      ),
    ),
    meta: { total, page, limit, totalPages },
    total,
    page,
    totalPages,
  };
}

export async function getPublicJobDetail(
  prisma: PrismaService,
  slugOrId: string,
  userId?: string,
): Promise<JobDetailResponse> {
  const job = await prisma.congViec.findFirst({
    where: {
      deletedAt: null,
      trangThai: { in: [...PUBLIC_ACTIVE_JOB_STATUSES] },
      nhaTuyenDung: PUBLIC_ACTIVE_COMPANY_WHERE,
      OR: [{ slug: slugOrId }, { maCongViec: slugOrId }],
    },
    include: {
      nhaTuyenDung: { include: { congTy: true } },
      congViecKyNangs: { include: { kyNang: true } },
      chiNhanh: true,
    },
  });
  if (!job) throw new NotFoundException('Không tìm thấy tin tuyển dụng này');

  void prisma.congViec
    .update({
      where: { maCongViec: job.maCongViec },
      data: { luotXem: { increment: 1 } },
    })
    .catch(() => undefined);
  job.luotXem += 1;

  const appStates = await resolveCandidateJobApplicationStates(prisma, userId, [
    {
      maCongViec: job.maCongViec,
      maCongTy: job.nhaTuyenDung?.maCongTy,
    },
  ]);
  return formatJobData(job, appStates.get(job.maCongViec));
}

export async function getPublicRelatedJobs(
  prisma: PrismaService,
  slugOrId: string,
): Promise<JobDetailResponse[]> {
  const now = new Date();
  const job = await prisma.congViec.findFirst({
    where: {
      deletedAt: null,
      trangThai: { in: [...PUBLIC_ACTIVE_JOB_STATUSES] },
      nhaTuyenDung: PUBLIC_ACTIVE_COMPANY_WHERE,
      OR: [{ slug: slugOrId }, { maCongViec: slugOrId }],
    },
    include: { nhaTuyenDung: true, congViecKyNangs: true },
  });
  if (!job) return [];

  const skillIds = job.congViecKyNangs.map((k) => k.maKyNang);
  const relatedJobs = await prisma.congViec.findMany({
    where: {
      maCongViec: { not: job.maCongViec },
      deletedAt: null,
      trangThai: { in: [...PUBLIC_ACTIVE_JOB_STATUSES] },
      nhaTuyenDung: PUBLIC_ACTIVE_COMPANY_WHERE,
      AND: [
        { OR: [{ ngayHetHan: null }, { ngayHetHan: { gte: now } }] },
        {
          OR: [
            { nhaTuyenDung: { maCongTy: job.nhaTuyenDung.maCongTy } },
            ...(skillIds.length > 0
              ? [{ congViecKyNangs: { some: { maKyNang: { in: skillIds } } } }]
              : []),
            ...(job.thanhPho ? [{ thanhPho: job.thanhPho }] : []),
          ],
        },
      ],
    },
    take: 4,
    orderBy: { ngayDang: 'desc' },
    include: {
      nhaTuyenDung: { include: { congTy: true } },
      chiNhanh: true,
      congViecKyNangs: { include: { kyNang: true } },
    },
  });
  return relatedJobs.map((j) =>
    formatJobData(j as unknown as JobWithRelations),
  );
}

export async function getPublicJobSitemapSlugs(
  prisma: PrismaService,
): Promise<SitemapSlugItem[]> {
  const now = new Date();
  const jobs = await prisma.congViec.findMany({
    where: {
      deletedAt: null,
      trangThai: { in: [...PUBLIC_ACTIVE_JOB_STATUSES] },
      nhaTuyenDung: PUBLIC_ACTIVE_COMPANY_WHERE,
      OR: [{ ngayHetHan: null }, { ngayHetHan: { gte: now } }],
    },
    select: { slug: true, ngayCapNhat: true, ngayDang: true },
    orderBy: { ngayDang: 'desc' },
    take: 5000,
  });

  return jobs.map((job) => ({
    slug: job.slug,
    updatedAt: (job.ngayCapNhat ?? job.ngayDang ?? now).toISOString(),
  }));
}
