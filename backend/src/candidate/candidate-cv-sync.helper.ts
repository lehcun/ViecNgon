import { BadRequestException, NotFoundException } from '@nestjs/common';
import { sanitizeRichText } from 'src/common/utils/sanitize-html.util';
import { PrismaService } from 'src/prisma/prisma.service';
import { ApplyParsedCvDto } from './dto/apply-parsed-cv.dto';
import { CreateCvFileDto } from './dto/cv-file.dto';
import { parseSafeDate, truncateText } from './candidate.mapper';

export const MAX_CANDIDATE_CV_FILES = 5;

export async function createCandidateCvFile(
  prisma: PrismaService,
  maUngVien: string,
  dto: CreateCvFileDto,
) {
  const existingCount = await prisma.fileCv.count({ where: { maUngVien } });
  if (existingCount >= MAX_CANDIDATE_CV_FILES) {
    throw new BadRequestException(
      'Thư viện CV đã đủ 5 bản. Vui lòng xóa bớt CV cũ trước khi tải lên.',
    );
  }

  return prisma.$transaction(async (tx) => {
    const safeUrl = truncateText(dto.fileUrl, 255) || dto.fileUrl;
    const safeName = truncateText(dto.fileName, 255) || 'CV_ViecNgon.pdf';
    const newFileCv = await tx.fileCv.create({
      data: {
        tenFile: safeName,
        fileUrl: safeUrl,
        loaiFile: 'UPLOAD',
        maUngVien,
      },
    });
    if (dto.isDefault) {
      await tx.ungVien.update({
        where: { maUngVien },
        data: {
          maFileCvMacDinh: newFileCv.maFileCv,
          loaiCvMacDinh: 'PDF',
          cvUrl: safeUrl,
        },
      });
    }
    return { message: 'Thêm file CV thành công', data: newFileCv };
  });
}

export async function deleteCandidateCvFile(
  prisma: PrismaService,
  maUngVien: string,
  maFileCvMacDinh: string | null,
  id: string,
) {
  const existing = await prisma.fileCv.findFirst({
    where: { maFileCv: id, maUngVien },
  });
  if (!existing) {
    throw new NotFoundException(
      'Không tìm thấy file CV này hoặc bạn không có quyền xóa.',
    );
  }
  return prisma.$transaction(async (tx) => {
    await tx.donXinViec.updateMany({
      where: { maFileCv: id },
      data: { maFileCv: null },
    });
    await tx.fileCv.delete({ where: { maFileCv: id } });

    if (maFileCvMacDinh === id) {
      const nextDefault = await tx.fileCv.findFirst({
        where: { maUngVien },
        orderBy: { ngayTaiLen: 'desc' },
      });
      await tx.ungVien.update({
        where: { maUngVien },
        data: nextDefault
          ? {
              maFileCvMacDinh: nextDefault.maFileCv,
              cvUrl: nextDefault.fileUrl,
              loaiCvMacDinh:
                nextDefault.loaiFile === 'GENERATED' ? 'ONLINE' : 'PDF',
            }
          : {
              maFileCvMacDinh: null,
              cvUrl: null,
              loaiCvMacDinh: 'ONLINE',
            },
      });
    }
    return { message: 'Xóa file CV thành công' };
  });
}

export async function applyParsedCvToCandidate(
  prisma: PrismaService,
  userId: string,
  maUngVien: string,
  dto: ApplyParsedCvDto,
) {
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    const phone = truncateText(dto.phoneNumber, 20);
    const fullName = truncateText(dto.fullName, 100);

    if (phone || fullName) {
      await tx.taiKhoan.update({
        where: { maTaiKhoan: userId },
        data: {
          ...(phone ? { sdt: phone } : {}),
          ...(fullName ? { tenNguoiDung: fullName } : {}),
        },
      });
    }

    const parsedDob = parseSafeDate(dto.dateOfBirth);
    const gender = truncateText(dto.gender, 10);
    const profession = truncateText(dto.profession, 150);
    const address = truncateText(dto.address, 255);
    const aboutMe = dto.aboutMe ? sanitizeRichText(dto.aboutMe) : undefined;

    await tx.ungVien.update({
      where: { maUngVien },
      data: {
        ...(fullName ? { tenUngVien: fullName } : {}),
        ...(parsedDob ? { ngaySinh: parsedDob } : {}),
        ...(gender ? { gioiTinh: gender } : {}),
        ...(dto.yearsOfExperience !== null &&
        dto.yearsOfExperience !== undefined
          ? { soNamKinhNghiem: dto.yearsOfExperience }
          : {}),
        ...(profession ? { chuyenMon: profession } : {}),
        ...(address ? { diaChi: address } : {}),
        ...(aboutMe !== undefined ? { gioiThieuBanThan: aboutMe } : {}),
      },
    });

    if (dto.replaceExisting) {
      await Promise.all([
        tx.kinhNghiem.deleteMany({ where: { maUngVien } }),
        tx.hocVan.deleteMany({ where: { maUngVien } }),
        tx.chungChi.deleteMany({ where: { maUngVien } }),
        tx.ungVienKyNang.deleteMany({ where: { maUngVien } }),
      ]);
    }

    const validExperiences = (dto.experiences ?? [])
      .filter((exp) => exp.companyName?.trim() && exp.position?.trim())
      .map((exp) => ({
        maUngVien,
        tenCongTy: truncateText(exp.companyName, 150) ?? 'Không rõ',
        viTri: truncateText(exp.position, 100) ?? 'Nhân viên',
        ngayBatDau: parseSafeDate(exp.startDate, now) ?? now,
        ngayKetThuc: parseSafeDate(exp.endDate),
        moTaChiTiet: exp.description ? sanitizeRichText(exp.description) : null,
      }));
    if (validExperiences.length > 0) {
      await tx.kinhNghiem.createMany({ data: validExperiences });
    }

    const validEducations = (dto.educations ?? [])
      .filter((edu) => edu.schoolName?.trim() && edu.major?.trim())
      .map((edu) => ({
        maUngVien,
        tenTruong: truncateText(edu.schoolName, 150) ?? 'Không rõ',
        nganhHoc: truncateText(edu.major, 100) ?? 'Chuyên ngành',
        ngayBatDau: parseSafeDate(edu.startDate, now) ?? now,
        ngayTotNghiep: parseSafeDate(edu.endDate),
        gpa: truncateText(edu.gpa, 10),
      }));
    if (validEducations.length > 0) {
      await tx.hocVan.createMany({ data: validEducations });
    }

    const validCertificates = (dto.certificates ?? [])
      .filter((cert) => cert.name?.trim() && cert.organization?.trim())
      .map((cert) => ({
        maUngVien,
        tenChungChi: truncateText(cert.name, 150) ?? 'Chứng chỉ',
        toChucCap: truncateText(cert.organization, 150) ?? 'Tổ chức cấp',
        ngayCap: parseSafeDate(cert.issueDate, now) ?? now,
        ngayHetHan: parseSafeDate(cert.expirationDate),
      }));
    if (validCertificates.length > 0) {
      await tx.chungChi.createMany({ data: validCertificates });
    }

    const uniqueSkillsMap = new Map<
      string,
      { name: string; level: string | null }
    >();
    for (const item of dto.skills ?? []) {
      const cleanName = truncateText(item.skillName, 100);
      if (!cleanName) continue;
      const key = cleanName.toLowerCase();
      if (!uniqueSkillsMap.has(key)) {
        uniqueSkillsMap.set(key, {
          name: cleanName,
          level: truncateText(item.level, 50),
        });
      }
    }

    if (uniqueSkillsMap.size > 0) {
      const [allSkills, allAliases] = await Promise.all([
        tx.kyNang.findMany({
          select: { maKyNang: true, tenKyNang: true },
        }),
        tx.skillAlias.findMany({
          select: { tenAlias: true, maKyNang: true },
        }),
      ]);
      const skillLookup = new Map<string, string>(
        allSkills.map((s) => [s.tenKyNang.trim().toLowerCase(), s.maKyNang]),
      );
      for (const alias of allAliases) {
        const aliasKey = alias.tenAlias.trim().toLowerCase();
        if (!skillLookup.has(aliasKey)) {
          skillLookup.set(aliasKey, alias.maKyNang);
        }
      }

      for (const [key, skillItem] of uniqueSkillsMap.entries()) {
        let maKyNang = skillLookup.get(key);
        if (!maKyNang) {
          const createdSkill = await tx.kyNang.create({
            data: {
              tenKyNang: skillItem.name,
              trangThai: 'CHO_DUYET',
              nguonTao: 'AI_PARSER',
            },
          });
          maKyNang = createdSkill.maKyNang;
          skillLookup.set(key, maKyNang);
        }

        await tx.ungVienKyNang.upsert({
          where: { maUngVien_maKyNang: { maUngVien, maKyNang } },
          update: { ...(skillItem.level ? { mucDo: skillItem.level } : {}) },
          create: { maUngVien, maKyNang, mucDo: skillItem.level },
        });
      }
    }

    const safeFileUrl = truncateText(dto.fileUrl, 255);
    const safeFileName = truncateText(dto.fileName, 255);
    if (safeFileUrl && safeFileName) {
      const createdFileCv = await tx.fileCv.create({
        data: { tenFile: safeFileName, fileUrl: safeFileUrl, maUngVien },
      });
      if (dto.setAsDefaultCv !== false) {
        await tx.ungVien.update({
          where: { maUngVien },
          data: {
            maFileCvMacDinh: createdFileCv.maFileCv,
            loaiCvMacDinh: 'PDF',
            cvUrl: safeFileUrl,
          },
        });
      }
    }
  });
}
