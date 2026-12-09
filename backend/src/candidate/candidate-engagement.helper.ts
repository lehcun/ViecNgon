import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { CandidateSkillItem, FollowedCompanyItem } from '@viecngon/types';
import { PrismaService } from 'src/prisma/prisma.service';
import { truncateText } from './candidate.mapper';
import {
  CreateLanguageDto,
  ReplaceCandidateSkillsDto,
  UpdateLanguageDto,
} from './dto/skills-languages.dto';

const ACTIVE_JOB_STATUSES = ['DA_DUYET', 'Đang tuyển', 'ACTIVE'];

export async function replaceCandidateSkillsHelper(
  prisma: PrismaService,
  maUngVien: string,
  dto: ReplaceCandidateSkillsDto,
): Promise<CandidateSkillItem[]> {
  const uniqueMap = new Map<string, { name: string; level: string | null }>();
  for (const raw of dto.skills ?? []) {
    const cleanName = truncateText(raw.name, 100);
    if (!cleanName) {
      throw new BadRequestException('Tên kỹ năng không hợp lệ.');
    }
    const key = cleanName.toLowerCase();
    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, {
        name: cleanName,
        level: truncateText(raw.level, 50),
      });
    }
  }

  const normalized = Array.from(uniqueMap.values());

  return prisma.$transaction(async (tx) => {
    const resolved: Array<{
      maKyNang: string;
      tenKyNang: string;
      mucDo: string | null;
    }> = [];

    if (normalized.length > 0) {
      const [allSkills, allAliases] = await Promise.all([
        tx.kyNang.findMany({
          select: { maKyNang: true, tenKyNang: true },
        }),
        tx.skillAlias.findMany({
          select: {
            tenAlias: true,
            maKyNang: true,
            kyNang: { select: { maKyNang: true, tenKyNang: true } },
          },
        }),
      ]);
      const lookup = new Map<string, { maKyNang: string; tenKyNang: string }>(
        allSkills.map((s) => [s.tenKyNang.trim().toLowerCase(), s]),
      );
      for (const alias of allAliases) {
        const key = alias.tenAlias.trim().toLowerCase();
        if (!lookup.has(key) && alias.kyNang) {
          lookup.set(key, alias.kyNang);
        }
      }

      for (const item of normalized) {
        let skillRow = lookup.get(item.name.toLowerCase());
        if (!skillRow) {
          const created = await tx.kyNang.create({
            data: {
              tenKyNang: item.name,
              trangThai: 'CHO_DUYET',
              nguonTao: 'CANDIDATE',
            },
            select: { maKyNang: true, tenKyNang: true },
          });
          skillRow = created;
          lookup.set(item.name.toLowerCase(), skillRow);
        }
        resolved.push({
          maKyNang: skillRow.maKyNang,
          tenKyNang: skillRow.tenKyNang,
          mucDo: item.level,
        });
      }
    }

    await tx.ungVienKyNang.deleteMany({ where: { maUngVien } });

    if (resolved.length > 0) {
      await tx.ungVienKyNang.createMany({
        data: resolved.map((item) => ({
          maUngVien,
          maKyNang: item.maKyNang,
          mucDo: item.mucDo,
        })),
      });
    }

    return resolved.map((item) => ({
      skillId: item.maKyNang,
      skillName: item.tenKyNang,
      level: item.mucDo,
    }));
  });
}

export async function createCandidateLanguageHelper(
  prisma: PrismaService,
  maUngVien: string,
  dto: CreateLanguageDto,
) {
  const tenNgoaiNgu = truncateText(dto.name, 50);
  const trinhDo = truncateText(dto.proficiency, 50);
  if (!tenNgoaiNgu || !trinhDo) {
    throw new BadRequestException('Vui lòng nhập đầy đủ ngoại ngữ và trình độ.');
  }
  const created = await prisma.ngoaiNgu.create({
    data: { maUngVien, tenNgoaiNgu, trinhDo },
  });
  return {
    id: created.maNgoaiNgu,
    name: created.tenNgoaiNgu,
    proficiency: created.trinhDo,
  };
}

export async function updateCandidateLanguageHelper(
  prisma: PrismaService,
  maUngVien: string,
  id: string,
  dto: UpdateLanguageDto,
) {
  const existing = await prisma.ngoaiNgu.findFirst({
    where: { maNgoaiNgu: id, maUngVien },
  });
  if (!existing) {
    throw new NotFoundException('Không tìm thấy thông tin ngoại ngữ này.');
  }
  const tenNgoaiNgu =
    dto.name !== undefined ? truncateText(dto.name, 50) : existing.tenNgoaiNgu;
  const trinhDo =
    dto.proficiency !== undefined
      ? truncateText(dto.proficiency, 50)
      : existing.trinhDo;

  if (!tenNgoaiNgu || !trinhDo) {
    throw new BadRequestException('Tên ngoại ngữ và trình độ không được trống.');
  }

  const updated = await prisma.ngoaiNgu.update({
    where: { maNgoaiNgu: id },
    data: { tenNgoaiNgu, trinhDo },
  });
  return {
    id: updated.maNgoaiNgu,
    name: updated.tenNgoaiNgu,
    proficiency: updated.trinhDo,
  };
}

export async function deleteCandidateLanguageHelper(
  prisma: PrismaService,
  maUngVien: string,
  id: string,
) {
  const existing = await prisma.ngoaiNgu.findFirst({
    where: { maNgoaiNgu: id, maUngVien },
  });
  if (!existing) {
    throw new NotFoundException('Không tìm thấy thông tin ngoại ngữ này.');
  }
  await prisma.ngoaiNgu.delete({ where: { maNgoaiNgu: id } });
  return { message: 'Xóa ngoại ngữ thành công' };
}

export async function setDefaultCvFileHelper(
  prisma: PrismaService,
  maUngVien: string,
  id: string,
) {
  const fileCv = await prisma.fileCv.findFirst({
    where: { maFileCv: id, maUngVien },
  });
  if (!fileCv) {
    throw new NotFoundException('Không tìm thấy file CV này trong thư viện.');
  }

  const nextCvType = fileCv.loaiFile === 'GENERATED' ? 'ONLINE' : 'PDF';
  await prisma.ungVien.update({
    where: { maUngVien },
    data: {
      maFileCvMacDinh: fileCv.maFileCv,
      cvUrl: fileCv.fileUrl,
      loaiCvMacDinh: nextCvType,
    },
  });

  return {
    message: 'Đã đặt làm CV mặc định',
    defaultCvFileId: fileCv.maFileCv,
    defaultCvType: nextCvType,
    cvUrl: fileCv.fileUrl,
  };
}

export async function getFollowedCompaniesHelper(
  prisma: PrismaService,
  maUngVien: string,
): Promise<FollowedCompanyItem[]> {
  const now = new Date();
  const rows = await prisma.theoDoiCongTy.findMany({
    where: { maUngVien, congTy: { deletedAt: null } },
    orderBy: { ngayTheoDoi: 'desc' },
    include: {
      congTy: {
        select: {
          maCongTy: true,
          tenCongTy: true,
          slug: true,
          logoUrl: true,
          thanhPho: true,
          nhaTuyenDungs: {
            select: {
              _count: {
                select: {
                  congViecs: {
                    where: {
                      trangThai: { in: ACTIVE_JOB_STATUSES },
                      deletedAt: null,
                      OR: [{ ngayHetHan: null }, { ngayHetHan: { gte: now } }],
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  return rows.map((row) => ({
    companyId: row.congTy.maCongTy,
    name: row.congTy.tenCongTy,
    slug: row.congTy.slug,
    logo: row.congTy.logoUrl,
    city: row.congTy.thanhPho,
    activeJobCount: (row.congTy.nhaTuyenDungs ?? []).reduce(
      (sum, hr) => sum + hr._count.congViecs,
      0,
    ),
    followedAt: row.ngayTheoDoi.toISOString(),
  }));
}
