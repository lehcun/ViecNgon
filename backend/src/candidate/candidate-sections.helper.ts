import { BadRequestException, NotFoundException } from '@nestjs/common';
import { sanitizeRichText } from 'src/common/utils/sanitize-html.util';
import { PrismaService } from 'src/prisma/prisma.service';
import { parseSafeDate } from './candidate.mapper';
import {
  CreateCertificateDto,
  UpdateCertificateDto,
} from './dto/certificate.dto';
import { CreateEducationDto, UpdateEducationDto } from './dto/education.dto';
import { CreateExperienceDto, UpdateExperienceDto } from './dto/experience.dto';
import { CreatePortfolioDto, UpdatePortfolioDto } from './dto/portfolio.dto';

function assertFound<T>(record: T | null, message: string): T {
  if (!record) throw new NotFoundException(message);
  return record;
}

function parseSectionDate(raw: string, label: string): Date;
function parseSectionDate(
  raw: string | null | undefined,
  label: string,
  optional: true,
): Date | null;
function parseSectionDate(
  raw: string | null | undefined,
  label: string,
  optional = false,
): Date | null {
  if (optional && (!raw || !raw.trim())) return null;
  const parsed = parseSafeDate(raw);
  if (!parsed) throw new BadRequestException(`${label} không hợp lệ.`);
  return parsed;
}

export async function createCandidateExperience(
  prisma: PrismaService,
  maUngVien: string,
  dto: CreateExperienceDto,
) {
  const data = await prisma.kinhNghiem.create({
    data: {
      tenCongTy: dto.companyName,
      viTri: dto.position,
      ngayBatDau: parseSectionDate(dto.startDate, 'Ngày bắt đầu'),
      ngayKetThuc: parseSectionDate(dto.endDate, 'Ngày kết thúc', true),
      moTaChiTiet: dto.description ? sanitizeRichText(dto.description) : null,
      maUngVien,
    },
  });
  return { message: 'Thêm kinh nghiệm làm việc thành công', data };
}

export async function updateCandidateExperience(
  prisma: PrismaService,
  maUngVien: string,
  id: string,
  dto: UpdateExperienceDto,
) {
  assertFound(
    await prisma.kinhNghiem.findFirst({
      where: { maKinhNghiem: id, maUngVien },
    }),
    'Không tìm thấy mục kinh nghiệm làm việc này hoặc bạn không có quyền chỉnh sửa.',
  );
  const data = await prisma.kinhNghiem.update({
    where: { maKinhNghiem: id },
    data: {
      tenCongTy: dto.companyName,
      viTri: dto.position,
      ngayBatDau: dto.startDate
        ? parseSectionDate(dto.startDate, 'Ngày bắt đầu')
        : undefined,
      ngayKetThuc:
        dto.endDate !== undefined
          ? parseSectionDate(dto.endDate, 'Ngày kết thúc', true)
          : undefined,
      moTaChiTiet:
        dto.description !== undefined
          ? sanitizeRichText(dto.description)
          : undefined,
    },
  });
  return { message: 'Cập nhật kinh nghiệm làm việc thành công', data };
}

export async function deleteCandidateExperience(
  prisma: PrismaService,
  maUngVien: string,
  id: string,
) {
  assertFound(
    await prisma.kinhNghiem.findFirst({
      where: { maKinhNghiem: id, maUngVien },
    }),
    'Không tìm thấy mục kinh nghiệm làm việc này hoặc bạn không có quyền xóa.',
  );
  await prisma.kinhNghiem.delete({ where: { maKinhNghiem: id } });
  return { message: 'Xóa kinh nghiệm làm việc thành công' };
}

export async function createCandidateEducation(
  prisma: PrismaService,
  maUngVien: string,
  dto: CreateEducationDto,
) {
  const data = await prisma.hocVan.create({
    data: {
      tenTruong: dto.schoolName,
      nganhHoc: dto.major,
      ngayBatDau: parseSectionDate(dto.startDate, 'Ngày bắt đầu'),
      ngayTotNghiep: parseSectionDate(dto.endDate, 'Ngày tốt nghiệp', true),
      gpa: dto.gpa || null,
      maUngVien,
    },
  });
  return { message: 'Thêm học vấn thành công', data };
}

export async function updateCandidateEducation(
  prisma: PrismaService,
  maUngVien: string,
  id: string,
  dto: UpdateEducationDto,
) {
  assertFound(
    await prisma.hocVan.findFirst({ where: { maHocVan: id, maUngVien } }),
    'Không tìm thấy thông tin học vấn này hoặc bạn không có quyền chỉnh sửa.',
  );
  const data = await prisma.hocVan.update({
    where: { maHocVan: id },
    data: {
      tenTruong: dto.schoolName,
      nganhHoc: dto.major,
      ngayBatDau: dto.startDate
        ? parseSectionDate(dto.startDate, 'Ngày bắt đầu')
        : undefined,
      ngayTotNghiep:
        dto.endDate !== undefined
          ? parseSectionDate(dto.endDate, 'Ngày tốt nghiệp', true)
          : undefined,
      gpa: dto.gpa,
    },
  });
  return { message: 'Cập nhật học vấn thành công', data };
}

export async function deleteCandidateEducation(
  prisma: PrismaService,
  maUngVien: string,
  id: string,
) {
  assertFound(
    await prisma.hocVan.findFirst({ where: { maHocVan: id, maUngVien } }),
    'Không tìm thấy thông tin học vấn này hoặc bạn không có quyền xóa.',
  );
  await prisma.hocVan.delete({ where: { maHocVan: id } });
  return { message: 'Xóa học vấn thành công' };
}

export async function createCandidateCertificate(
  prisma: PrismaService,
  maUngVien: string,
  dto: CreateCertificateDto,
) {
  const data = await prisma.chungChi.create({
    data: {
      tenChungChi: dto.name,
      toChucCap: dto.organization,
      ngayCap: parseSectionDate(dto.issueDate, 'Ngày cấp'),
      ngayHetHan: parseSectionDate(dto.expirationDate, 'Ngày hết hạn', true),
      maUngVien,
    },
  });
  return { message: 'Thêm chứng chỉ thành công', data };
}

export async function updateCandidateCertificate(
  prisma: PrismaService,
  maUngVien: string,
  id: string,
  dto: UpdateCertificateDto,
) {
  assertFound(
    await prisma.chungChi.findFirst({ where: { maChungChi: id, maUngVien } }),
    'Không tìm thấy chứng chỉ này hoặc bạn không có quyền chỉnh sửa.',
  );
  const data = await prisma.chungChi.update({
    where: { maChungChi: id },
    data: {
      tenChungChi: dto.name,
      toChucCap: dto.organization,
      ngayCap: dto.issueDate
        ? parseSectionDate(dto.issueDate, 'Ngày cấp')
        : undefined,
      ngayHetHan:
        dto.expirationDate !== undefined
          ? parseSectionDate(dto.expirationDate, 'Ngày hết hạn', true)
          : undefined,
    },
  });
  return { message: 'Cập nhật chứng chỉ thành công', data };
}

export async function deleteCandidateCertificate(
  prisma: PrismaService,
  maUngVien: string,
  id: string,
) {
  assertFound(
    await prisma.chungChi.findFirst({ where: { maChungChi: id, maUngVien } }),
    'Không tìm thấy chứng chỉ này hoặc bạn không có quyền xóa.',
  );
  await prisma.chungChi.delete({ where: { maChungChi: id } });
  return { message: 'Xóa chứng chỉ thành công' };
}

export async function createCandidatePortfolio(
  prisma: PrismaService,
  maUngVien: string,
  dto: CreatePortfolioDto,
) {
  const data = await prisma.portfolio.create({
    data: {
      tieuDe: dto.title,
      moTa: dto.description || null,
      projectUrl: dto.projectUrl || null,
      maUngVien,
    },
  });
  return { message: 'Thêm dự án nổi bật thành công', data };
}

export async function updateCandidatePortfolio(
  prisma: PrismaService,
  maUngVien: string,
  id: string,
  dto: UpdatePortfolioDto,
) {
  assertFound(
    await prisma.portfolio.findFirst({ where: { maPortfolio: id, maUngVien } }),
    'Không tìm thấy dự án này hoặc bạn không có quyền chỉnh sửa.',
  );
  const data = await prisma.portfolio.update({
    where: { maPortfolio: id },
    data: {
      tieuDe: dto.title,
      moTa: dto.description,
      projectUrl: dto.projectUrl,
    },
  });
  return { message: 'Cập nhật dự án thành công', data };
}

export async function deleteCandidatePortfolio(
  prisma: PrismaService,
  maUngVien: string,
  id: string,
) {
  assertFound(
    await prisma.portfolio.findFirst({ where: { maPortfolio: id, maUngVien } }),
    'Không tìm thấy dự án này hoặc bạn không có quyền xóa.',
  );
  await prisma.portfolio.delete({ where: { maPortfolio: id } });
  return { message: 'Xóa dự án thành công' };
}
