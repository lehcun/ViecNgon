import { NotFoundException } from '@nestjs/common';
import type {
  JobWithRelations,
  SavedJobItem,
  ToggleSavedJobResponse,
} from '@viecngon/types';
import { formatJobData } from 'src/job/job.mapper';
import { PrismaService } from 'src/prisma/prisma.service';

const PUBLIC_JOB_STATUSES = new Set(['DA_DUYET', 'Đang tuyển', 'ACTIVE']);

export async function getSavedJobsHelper(
  prisma: PrismaService,
  maUngVien: string,
): Promise<SavedJobItem[]> {
  const now = new Date();
  const rows = await prisma.congViecDaLuu.findMany({
    where: {
      maUngVien,
      congViec: { deletedAt: null },
    },
    orderBy: { ngayLuu: 'desc' },
    include: {
      congViec: {
        include: {
          nhaTuyenDung: { include: { congTy: true } },
          chiNhanh: true,
          congViecKyNangs: { include: { kyNang: true } },
        },
      },
    },
  });

  return rows.map((row) => {
    const job = row.congViec;
    const isNotExpired = !job.ngayHetHan || new Date(job.ngayHetHan) >= now;
    const isActive =
      !job.deletedAt && PUBLIC_JOB_STATUSES.has(job.trangThai) && isNotExpired;

    return {
      savedAt: row.ngayLuu.toISOString(),
      isActive,
      job: formatJobData(job as unknown as JobWithRelations),
    };
  });
}

export async function getSavedJobIdsHelper(
  prisma: PrismaService,
  maUngVien: string,
): Promise<string[]> {
  const rows = await prisma.congViecDaLuu.findMany({
    where: {
      maUngVien,
      congViec: { deletedAt: null },
    },
    select: { maCongViec: true },
  });
  return rows.map((r) => r.maCongViec);
}

export async function toggleSavedJobHelper(
  prisma: PrismaService,
  maUngVien: string,
  jobId: string,
): Promise<ToggleSavedJobResponse> {
  const key = { maUngVien, maCongViec: jobId };
  const existing = await prisma.congViecDaLuu.findUnique({
    where: { maUngVien_maCongViec: key },
  });

  if (existing) {
    await prisma.congViecDaLuu.delete({
      where: { maUngVien_maCongViec: key },
    });
    return { saved: false, message: 'Đã bỏ lưu việc làm' };
  }

  const job = await prisma.congViec.findFirst({
    where: { maCongViec: jobId, deletedAt: null },
    select: { maCongViec: true },
  });
  if (!job) {
    throw new NotFoundException('Không tìm thấy việc làm này.');
  }

  await prisma.congViecDaLuu.create({ data: key });
  return { saved: true, message: 'Đã lưu việc làm' };
}
