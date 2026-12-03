import { ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { JobDeleteCheckResponse } from '@viecngon/types';
import { sanitizeRichText } from 'src/common/utils/sanitize-html.util';
import { PrismaService } from 'src/prisma/prisma.service';
import { RepostJobDto } from './dto/repost-job.dto';
import { UpdateJobDto } from './dto/update-job.dto';
import { evaluateJobDeleteConstraints } from './job-delete-guard.helper';
import { requireOwnedEmployerJob } from './job-employer-query.helper';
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

  const { kyNangs, ...fields } = dto;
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

  const isCriticalFieldChanged =
    (fields.tenCongViec && fields.tenCongViec !== existingJob.tenCongViec) ||
    (fields.moTa && fields.moTa !== existingJob.moTa) ||
    (fields.yeuCauCongViec &&
      fields.yeuCauCongViec !== existingJob.yeuCauCongViec);

  if (fields.trangThai) {
    dataToUpdate.trangThai = fields.trangThai;
  } else if (
    (existingJob.trangThai === 'DA_DUYET' ||
      existingJob.trangThai === 'Đang tuyển') &&
    isCriticalFieldChanged
  ) {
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
  await requireOwnedEmployerJob(
    prisma,
    userId,
    jobId,
    'Bạn không có quyền đăng lại tin tuyển dụng này.',
  );

  const newDeadline = dto.ngayHetHanMoi
    ? new Date(dto.ngayHetHanMoi)
    : (() => {
        const d = new Date();
        d.setDate(d.getDate() + 30);
        return d;
      })();

  return prisma.congViec.update({
    where: { maCongViec: jobId },
    data: {
      ngayDang: new Date(),
      ngayHetHan: newDeadline,
      trangThai: 'DA_DUYET',
      ngayCapNhat: new Date(),
    },
    include: {
      chiNhanh: true,
      congViecKyNangs: { include: { kyNang: true } },
    },
  });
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

  const isCurrentlyHidden =
    job.trangThai === 'DA_AN' ||
    job.trangThai === 'Đã đóng' ||
    job.trangThai === 'Đã ẩn';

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
