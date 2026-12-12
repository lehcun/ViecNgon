import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { JobDeleteCheckResponse } from '@viecngon/types';
import { sanitizeRichText } from 'src/common/utils/sanitize-html.util';
import { PrismaService } from 'src/prisma/prisma.service';
import { RepostJobDto } from './dto/repost-job.dto';
import { UpdateJobDto } from './dto/update-job.dto';
import { evaluateJobDeleteConstraints } from './job-delete-guard.helper';
import { requireOwnedEmployerJob } from './job-employer-query.helper';
import { consumeJobPostingQuota } from './job-quota.helper';
import { buildUniqueJobSlug } from './job.mapper';

export async function updateEmployerJobRecord(
  prisma: PrismaService,
  userId: string,
  jobId: string,
  dto: UpdateJobDto,
) {
  const { nhaTuyenDung, job: existingJob } = await requireOwnedEmployerJob(
    prisma,
    userId,
    jobId,
    'Bạn không có quyền chỉnh sửa tin tuyển dụng này.',
  );

  const existingWithSkills = await prisma.congViec.findUnique({
    where: { maCongViec: jobId },
    select: {
      congViecKyNangs: { select: { maKyNang: true } },
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { kyNangs, trangThai: _ignoredStatus, ...fields } = dto;
  const dataToUpdate: Prisma.CongViecUpdateInput = {};

  if (fields.moTa !== undefined) {
    dataToUpdate.moTa = sanitizeRichText(fields.moTa);
  }
  if (fields.yeuCauCongViec !== undefined) {
    dataToUpdate.yeuCauCongViec = sanitizeRichText(fields.yeuCauCongViec);
  }
  if (fields.phucLoi !== undefined) {
    dataToUpdate.phucLoi = sanitizeRichText(fields.phucLoi);
  }

  if (fields.tenCongViec && fields.tenCongViec.trim() !== '') {
    dataToUpdate.tenCongViec = fields.tenCongViec.trim();
    if (fields.tenCongViec.trim() !== existingJob.tenCongViec) {
      dataToUpdate.slug = buildUniqueJobSlug(fields.tenCongViec);
    }
  }

  if (fields.capBac !== undefined) dataToUpdate.capBac = fields.capBac;
  if (fields.loaiHinh !== undefined) dataToUpdate.loaiHinh = fields.loaiHinh;
  if (fields.hinhThucLamViec !== undefined) {
    dataToUpdate.hinhThucLamViec = fields.hinhThucLamViec;
  }
  if (fields.thanhPho !== undefined) {
    dataToUpdate.thanhPho = fields.thanhPho?.trim() || null;
  }
  if (fields.yeuCauKinhNghiem !== undefined) {
    dataToUpdate.yeuCauKinhNghiem = fields.yeuCauKinhNghiem;
  }
  if (fields.mucLuongToiThieu !== undefined) {
    dataToUpdate.mucLuongToiThieu = fields.mucLuongToiThieu;
  }
  if (fields.mucLuongToiDa !== undefined) {
    dataToUpdate.mucLuongToiDa = fields.mucLuongToiDa;
  }
  if (fields.ngayHetHan !== undefined) {
    dataToUpdate.ngayHetHan = fields.ngayHetHan
      ? new Date(fields.ngayHetHan)
      : null;
  }

  if ('maChiNhanh' in fields) {
    const rawBranch = fields.maChiNhanh?.trim();
    if (
      rawBranch &&
      rawBranch !== '' &&
      rawBranch !== 'null' &&
      rawBranch !== 'undefined' &&
      fields.hinhThucLamViec !== 'Remote'
    ) {
      const branch = await prisma.chiNhanh.findFirst({
        where: { maChiNhanh: rawBranch, maCongTy: nhaTuyenDung.maCongTy },
      });
      dataToUpdate.chiNhanh = branch
        ? { connect: { maChiNhanh: branch.maChiNhanh } }
        : { disconnect: true };
    } else {
      dataToUpdate.chiNhanh = { disconnect: true };
    }
  }

  const previousSkillIds = (existingWithSkills?.congViecKyNangs ?? [])
    .map((k) => k.maKyNang)
    .sort();
  const nextSkillIds = Array.isArray(kyNangs) ? [...kyNangs].sort() : null;
  const skillsChanged =
    nextSkillIds !== null &&
    (nextSkillIds.length !== previousSkillIds.length ||
      nextSkillIds.some((id, idx) => id !== previousSkillIds[idx]));

  const isCriticalFieldChanged =
    (fields.tenCongViec !== undefined &&
      fields.tenCongViec.trim() !== existingJob.tenCongViec) ||
    (fields.moTa !== undefined && dataToUpdate.moTa !== existingJob.moTa) ||
    (fields.yeuCauCongViec !== undefined &&
      dataToUpdate.yeuCauCongViec !== existingJob.yeuCauCongViec) ||
    (fields.mucLuongToiThieu !== undefined &&
      Number(fields.mucLuongToiThieu ?? 0) !==
        Number(existingJob.mucLuongToiThieu ?? 0)) ||
    (fields.mucLuongToiDa !== undefined &&
      Number(fields.mucLuongToiDa ?? 0) !==
        Number(existingJob.mucLuongToiDa ?? 0)) ||
    skillsChanged;

  const isCurrentlyLive =
    existingJob.trangThai === 'DA_DUYET' ||
    existingJob.trangThai === 'Đang tuyển' ||
    existingJob.trangThai === 'DANG_TUYEN' ||
    existingJob.trangThai === 'ACTIVE';

  const isCurrentlyRejected =
    existingJob.trangThai === 'TU_CHOI' ||
    existingJob.trangThai === 'TU_CHUOI' ||
    existingJob.trangThai === 'Từ chối';

  if (isCurrentlyLive && isCriticalFieldChanged) {
    dataToUpdate.trangThai = 'CHO_DUYET';
  } else if (isCurrentlyRejected) {
    dataToUpdate.trangThai = 'CHO_DUYET';
  }

  dataToUpdate.ngayCapNhat = new Date();

  return prisma.$transaction(async (tx) => {
    if (Array.isArray(kyNangs)) {
      await tx.congViecKyNang.deleteMany({ where: { maCongViec: jobId } });
      if (kyNangs.length > 0) {
        await tx.congViecKyNang.createMany({
          data: kyNangs.map((id) => ({ maCongViec: jobId, maKyNang: id })),
        });
      }
    }

    return tx.congViec.update({
      where: { maCongViec: jobId },
      data: dataToUpdate,
      include: {
        chiNhanh: true,
        congViecKyNangs: { include: { kyNang: true } },
      },
    });
  });
}

export async function repostEmployerJobRecord(
  prisma: PrismaService,
  userId: string,
  jobId: string,
  dto: RepostJobDto,
) {
  const { nhaTuyenDung, job } = await requireOwnedEmployerJob(
    prisma,
    userId,
    jobId,
    'Bạn không có quyền đăng lại tin tuyển dụng này.',
  );

  const company = await prisma.congTy.findUnique({
    where: { maCongTy: nhaTuyenDung.maCongTy },
    select: { trangThaiXacThuc: true, lyDoDinhChi: true },
  });
  if (company?.trangThaiXacThuc === 'BI_DINH_CHI') {
    throw new ForbiddenException(
      `Doanh nghiệp hiện đang bị tạm đình chỉ hoạt động (${company.lyDoDinhChi || 'vi phạm chính sách'}), không thể đăng lại tin tuyển dụng.`,
    );
  }

  if (job.anBoiAdmin) {
    throw new BadRequestException(
      'Tin tuyển dụng này đã bị Quản trị viên ẩn do vi phạm chính sách, không thể đăng lại.',
    );
  }

  const now = new Date();
  const isExpiredByDate = job.ngayHetHan
    ? new Date(job.ngayHetHan) < now
    : false;
  const canRepostStatus =
    isExpiredByDate ||
    job.trangThai === 'HET_HAN' ||
    job.trangThai === 'Hết hạn' ||
    job.trangThai === 'DA_AN' ||
    job.trangThai === 'Đã ẩn' ||
    job.trangThai === 'Đã đóng';

  if (!canRepostStatus) {
    throw new BadRequestException(
      'Chỉ có thể đăng lại các tin tuyển dụng đã hết hạn hoặc đang tạm ẩn.',
    );
  }

  return prisma.$transaction(
    async (tx) => {
      const quota = await consumeJobPostingQuota(tx, nhaTuyenDung.maCongTy, now);

      const newDeadline = dto.ngayHetHanMoi
        ? new Date(dto.ngayHetHanMoi)
        : (() => {
            const d = new Date(now);
            d.setDate(d.getDate() + (quota.defaultDurationDays || 30));
            return d;
          })();

      return tx.congViec.update({
        where: { maCongViec: jobId },
        data: {
          ngayDang: now,
          ngayHetHan: newDeadline,
          lastRefreshedAt: now,
          trangThai: 'CHO_DUYET',
          doUuTien: quota.priorityLevel,
          nhanQuangCao: quota.promotionBadge,
          maMua: quota.maMua,
          ngayCapNhat: now,
        },
        include: {
          chiNhanh: true,
          congViecKyNangs: { include: { kyNang: true } },
        },
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

export async function toggleEmployerJobVisibility(
  prisma: PrismaService,
  userId: string,
  jobId: string,
) {
  const { job } = await requireOwnedEmployerJob(
    prisma,
    userId,
    jobId,
    'Bạn không có quyền thao tác tin tuyển dụng này.',
  );

  if (job.anBoiAdmin) {
    throw new BadRequestException(
      'Tin tuyển dụng này đã bị Quản trị viên ẩn do vi phạm, không thể tự bật hiển thị lại.',
    );
  }

  const isCurrentlyHidden =
    job.trangThai === 'DA_AN' ||
    job.trangThai === 'Đã đóng' ||
    job.trangThai === 'Đã ẩn';

  const isCurrentlyVisible =
    job.trangThai === 'DA_DUYET' ||
    job.trangThai === 'Đang tuyển' ||
    job.trangThai === 'DANG_TUYEN' ||
    job.trangThai === 'ACTIVE';

  if (!isCurrentlyHidden && !isCurrentlyVisible) {
    throw new BadRequestException(
      'Chỉ có thể ẩn hoặc hiện lại tin tuyển dụng đã được Quản trị viên phê duyệt.',
    );
  }

  return prisma.congViec.update({
    where: { maCongViec: jobId },
    data: {
      trangThai: isCurrentlyHidden ? 'DA_DUYET' : 'DA_AN',
      ngayCapNhat: new Date(),
    },
  });
}

export async function checkEmployerJobDelete(
  prisma: PrismaService,
  userId: string,
  jobId: string,
): Promise<JobDeleteCheckResponse> {
  const { job } = await requireOwnedEmployerJob(
    prisma,
    userId,
    jobId,
    'Bạn không có quyền kiểm tra xóa tin tuyển dụng này.',
  );

  return evaluateJobDeleteConstraints(prisma, job);
}

export async function removeEmployerJobRecord(
  prisma: PrismaService,
  userId: string,
  jobId: string,
) {
  const { job } = await requireOwnedEmployerJob(
    prisma,
    userId,
    jobId,
    'Bạn không có quyền xóa tin tuyển dụng này.',
  );

  await prisma.$transaction(async (tx) => {
    const check = await evaluateJobDeleteConstraints(tx, job);
    if (!check.canDelete) {
      throw new ConflictException({
        statusCode: 409,
        code: 'JOB_DELETE_BLOCKED',
        message: check.blockers.map((b) => b.detail).join(' '),
        blockers: check.blockers,
        suggestHide: check.suggestHide,
      });
    }

    const now = new Date();
    await tx.congViec.update({
      where: { maCongViec: jobId },
      data: { trangThai: 'DA_AN', deletedAt: now, ngayCapNhat: now },
    });
  });

  return { message: 'Xóa tin tuyển dụng thành công.' };
}
