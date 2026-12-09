import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type {
  AdminSkillActionResponse,
  AdminSkillItem,
  AdminSkillsListResponse,
  DeleteAdminSkillResponse,
} from '@viecngon/types';
import { AuditLogService } from '../../audit/audit-log.service';
import { PrismaService } from '../../prisma/prisma.service';
import type { CreateAdminSkillAliasDto } from './dto/create-admin-skill-alias.dto';
import type { CreateAdminSkillDto } from './dto/create-admin-skill.dto';
import type { MergeAdminSkillDto } from './dto/merge-admin-skill.dto';
import type { QueryAdminSkillsDto } from './dto/query-admin-skills.dto';
import type { UpdateAdminSkillDto } from './dto/update-admin-skill.dto';

const SKILL_SELECT = {
  maKyNang: true,
  tenKyNang: true,
  trangThai: true,
  nguonTao: true,
  aliases: {
    select: {
      maAlias: true,
      tenAlias: true,
      ngayTao: true,
    },
    orderBy: { tenAlias: 'asc' },
  },
  _count: {
    select: {
      congViecKyNangs: true,
      ungViens: true,
    },
  },
} satisfies Prisma.KyNangSelect;

type SkillRow = Prisma.KyNangGetPayload<{ select: typeof SKILL_SELECT }>;

@Injectable()
export class AdminSkillsService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly auditLog?: AuditLogService,
  ) {}

  private normalizeName(raw: string): string {
    return raw.trim().replace(/\s+/g, ' ').slice(0, 100);
  }

  private mapSkill(row: SkillRow): AdminSkillItem {
    const jobsCount = row._count.congViecKyNangs;
    const candidatesCount = row._count.ungViens;
    return {
      maKyNang: row.maKyNang,
      tenKyNang: row.tenKyNang,
      trangThai: row.trangThai === 'CHO_DUYET' ? 'CHO_DUYET' : 'DA_DUYET',
      nguonTao: row.nguonTao || 'ADMIN',
      aliases: (row.aliases ?? []).map((a) => ({
        maAlias: a.maAlias,
        tenAlias: a.tenAlias,
        ngayTao: a.ngayTao.toISOString(),
      })),
      jobsCount,
      candidatesCount,
      totalUsage: jobsCount + candidatesCount,
    };
  }

  private async ensureUniqueSkillOrAliasName(
    name: string,
    excludeSkillId?: string,
  ): Promise<void> {
    const [existingSkills, existingAliases] = await Promise.all([
      this.prisma.kyNang.findMany({
        where: excludeSkillId ? { maKyNang: { not: excludeSkillId } } : undefined,
        select: { tenKyNang: true },
      }),
      this.prisma.skillAlias.findMany({
        select: { tenAlias: true, kyNang: { select: { tenKyNang: true } } },
      }),
    ]);

    const lower = name.toLowerCase();
    const dupSkill = existingSkills.find(
      (s) => s.tenKyNang.trim().toLowerCase() === lower,
    );
    if (dupSkill) {
      throw new ConflictException(
        `Kỹ năng "${dupSkill.tenKyNang}" đã tồn tại trong từ điển.`,
      );
    }

    const dupAlias = existingAliases.find(
      (a) => a.tenAlias.trim().toLowerCase() === lower,
    );
    if (dupAlias) {
      throw new ConflictException(
        `"${dupAlias.tenAlias}" đã là từ đồng nghĩa (Alias) của kỹ năng "${dupAlias.kyNang.tenKyNang}".`,
      );
    }
  }

  async findAll(query: QueryAdminSkillsDto): Promise<AdminSkillsListResponse> {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 15));
    const keyword = query.q?.trim();
    const usage = query.usage ?? 'ALL';
    const statusFilter = query.status ?? 'ALL';
    const sortBy = query.sortBy ?? 'tenKyNang';
    const sortOrder = query.sortOrder ?? 'asc';

    const where: Prisma.KyNangWhereInput = keyword
      ? {
          OR: [
            { tenKyNang: { contains: keyword } },
            { aliases: { some: { tenAlias: { contains: keyword } } } },
          ],
        }
      : {};

    const rows = await this.prisma.kyNang.findMany({
      where,
      select: SKILL_SELECT,
    });

    const mapped = rows.map((row) => this.mapSkill(row));
    const afterUsage = mapped.filter((item) => {
      if (usage === 'IN_USE') return item.totalUsage > 0;
      if (usage === 'UNUSED') return item.totalUsage === 0;
      return true;
    });

    const filtered = afterUsage.filter((item) => {
      if (statusFilter === 'ALL') return true;
      return item.trangThai === statusFilter;
    });

    const dir = sortOrder === 'desc' ? -1 : 1;
    filtered.sort((a, b) => {
      if (sortBy === 'jobsCount') return (a.jobsCount - b.jobsCount) * dir;
      if (sortBy === 'candidatesCount') {
        return (a.candidatesCount - b.candidatesCount) * dir;
      }
      return a.tenKyNang.localeCompare(b.tenKyNang, 'vi') * dir;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;
    const items = filtered.slice(start, start + limit);

    return {
      items,
      pagination: { page: safePage, limit, total, totalPages },
      summary: {
        total: afterUsage.length,
        inUse: afterUsage.filter((i) => i.totalUsage > 0).length,
        unused: afterUsage.filter((i) => i.totalUsage === 0).length,
        pending: afterUsage.filter((i) => i.trangThai === 'CHO_DUYET').length,
      },
    };
  }

  async create(dto: CreateAdminSkillDto): Promise<AdminSkillActionResponse> {
    const normalized = this.normalizeName(dto.tenKyNang);
    if (!normalized) {
      throw new BadRequestException('Vui lòng nhập tên kỹ năng hợp lệ.');
    }

    await this.ensureUniqueSkillOrAliasName(normalized);

    const created = await this.prisma.kyNang.create({
      data: {
        tenKyNang: normalized,
        trangThai: 'DA_DUYET',
        nguonTao: 'ADMIN',
      },
      select: SKILL_SELECT,
    });

    void this.auditLog?.record({
      action: 'ADMIN_CREATE_SKILL',
      module: 'SYSTEM',
      entityType: 'KY_NANG',
      entityId: created.maKyNang,
      actorRole: 'ADMIN',
      summary: `Admin thêm kỹ năng chuẩn "${created.tenKyNang}" vào từ điển.`,
    });

    return {
      message: `Đã thêm kỹ năng "${created.tenKyNang}" vào từ điển.`,
      skill: this.mapSkill(created),
    };
  }

  async update(
    id: string,
    dto: UpdateAdminSkillDto,
  ): Promise<AdminSkillActionResponse> {
    const normalized = this.normalizeName(dto.tenKyNang);
    if (!normalized) {
      throw new BadRequestException('Vui lòng nhập tên kỹ năng hợp lệ.');
    }

    const target = await this.prisma.kyNang.findUnique({
      where: { maKyNang: id },
      select: { maKyNang: true, tenKyNang: true },
    });
    if (!target) {
      throw new NotFoundException('Không tìm thấy kỹ năng trong từ điển.');
    }

    await this.ensureUniqueSkillOrAliasName(normalized, id);

    const updated = await this.prisma.kyNang.update({
      where: { maKyNang: id },
      data: { tenKyNang: normalized },
      select: SKILL_SELECT,
    });

    void this.auditLog?.record({
      action: 'ADMIN_UPDATE_SKILL',
      module: 'SYSTEM',
      entityType: 'KY_NANG',
      entityId: updated.maKyNang,
      actorRole: 'ADMIN',
      summary: `Admin đổi tên kỹ năng "${target.tenKyNang}" thành "${updated.tenKyNang}".`,
    });

    return {
      message: `Đã đổi tên kỹ năng thành "${updated.tenKyNang}".`,
      skill: this.mapSkill(updated),
    };
  }

  async approve(id: string): Promise<AdminSkillActionResponse> {
    const existing = await this.prisma.kyNang.findUnique({
      where: { maKyNang: id },
      select: { maKyNang: true, tenKyNang: true },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy kỹ năng trong từ điển.');
    }

    const updated = await this.prisma.kyNang.update({
      where: { maKyNang: id },
      data: { trangThai: 'DA_DUYET' },
      select: SKILL_SELECT,
    });

    void this.auditLog?.record({
      action: 'ADMIN_APPROVE_SKILL',
      module: 'SYSTEM',
      entityType: 'KY_NANG',
      entityId: updated.maKyNang,
      actorRole: 'ADMIN',
      summary: `Admin duyệt kỹ năng "${updated.tenKyNang}" thành kỹ năng chuẩn công khai.`,
    });

    return {
      message: `Đã duyệt kỹ năng "${updated.tenKyNang}" thành chuẩn hệ thống.`,
      skill: this.mapSkill(updated),
    };
  }

  async addAlias(
    skillId: string,
    dto: CreateAdminSkillAliasDto,
  ): Promise<AdminSkillActionResponse> {
    const cleanAlias = this.normalizeName(dto.tenAlias);
    if (!cleanAlias) {
      throw new BadRequestException('Vui lòng nhập tên từ đồng nghĩa hợp lệ.');
    }

    const skill = await this.prisma.kyNang.findUnique({
      where: { maKyNang: skillId },
      select: { maKyNang: true, tenKyNang: true },
    });
    if (!skill) {
      throw new NotFoundException('Không tìm thấy kỹ năng.');
    }

    await this.ensureUniqueSkillOrAliasName(cleanAlias);

    await this.prisma.skillAlias.create({
      data: {
        tenAlias: cleanAlias,
        maKyNang: skillId,
      },
    });

    const refreshed = await this.prisma.kyNang.findUnique({
      where: { maKyNang: skillId },
      select: SKILL_SELECT,
    });

    void this.auditLog?.record({
      action: 'ADMIN_ADD_SKILL_ALIAS',
      module: 'SYSTEM',
      entityType: 'KY_NANG',
      entityId: skillId,
      actorRole: 'ADMIN',
      summary: `Admin thêm alias "${cleanAlias}" cho kỹ năng "${skill.tenKyNang}".`,
    });

    return {
      message: `Đã thêm từ đồng nghĩa "${cleanAlias}" cho "${skill.tenKyNang}".`,
      skill: this.mapSkill(refreshed as SkillRow),
    };
  }

  async removeAlias(
    skillId: string,
    aliasId: string,
  ): Promise<AdminSkillActionResponse> {
    const alias = await this.prisma.skillAlias.findFirst({
      where: { maAlias: aliasId, maKyNang: skillId },
      select: { maAlias: true, tenAlias: true },
    });
    if (!alias) {
      throw new NotFoundException('Không tìm thấy từ đồng nghĩa cần xóa.');
    }

    await this.prisma.skillAlias.delete({ where: { maAlias: aliasId } });
    const refreshed = await this.prisma.kyNang.findUnique({
      where: { maKyNang: skillId },
      select: SKILL_SELECT,
    });

    void this.auditLog?.record({
      action: 'ADMIN_REMOVE_SKILL_ALIAS',
      module: 'SYSTEM',
      entityType: 'KY_NANG',
      entityId: skillId,
      actorRole: 'ADMIN',
      summary: `Admin xóa alias "${alias.tenAlias}" khỏi kỹ năng "${refreshed?.tenKyNang ?? skillId}".`,
    });

    return {
      message: `Đã xóa từ đồng nghĩa "${alias.tenAlias}".`,
      skill: this.mapSkill(refreshed as SkillRow),
    };
  }

  async merge(
    sourceId: string,
    dto: MergeAdminSkillDto,
  ): Promise<AdminSkillActionResponse> {
    const targetId = dto.targetSkillId.trim();
    if (sourceId === targetId) {
      throw new BadRequestException('Không thể gộp kỹ năng vào chính nó.');
    }

    const mergedTarget = await this.prisma.$transaction(async (tx) => {
      const [source, target] = await Promise.all([
        tx.kyNang.findUnique({
          where: { maKyNang: sourceId },
          select: { maKyNang: true, tenKyNang: true },
        }),
        tx.kyNang.findUnique({
          where: { maKyNang: targetId },
          select: { maKyNang: true, tenKyNang: true },
        }),
      ]);

      if (!source) {
        throw new NotFoundException('Không tìm thấy kỹ năng nguồn cần gộp.');
      }
      if (!target) {
        throw new NotFoundException('Không tìm thấy kỹ năng đích.');
      }

      const [sourceCandidateLinks, targetCandidateLinks] = await Promise.all([
        tx.ungVienKyNang.findMany({
          where: { maKyNang: sourceId },
          select: { maUngVien: true, mucDo: true },
        }),
        tx.ungVienKyNang.findMany({
          where: { maKyNang: targetId },
          select: { maUngVien: true },
        }),
      ]);

      const existingCandidateIds = new Set(
        targetCandidateLinks.map((item) => item.maUngVien),
      );
      const candidateLinksToCreate = sourceCandidateLinks
        .filter((item) => !existingCandidateIds.has(item.maUngVien))
        .map((item) => ({
          maUngVien: item.maUngVien,
          maKyNang: targetId,
          mucDo: item.mucDo,
        }));

      if (candidateLinksToCreate.length > 0) {
        await tx.ungVienKyNang.createMany({ data: candidateLinksToCreate });
      }

      const [sourceJobLinks, targetJobLinks] = await Promise.all([
        tx.congViecKyNang.findMany({
          where: { maKyNang: sourceId },
          select: { maCongViec: true },
        }),
        tx.congViecKyNang.findMany({
          where: { maKyNang: targetId },
          select: { maCongViec: true },
        }),
      ]);

      const existingJobIds = new Set(targetJobLinks.map((i) => i.maCongViec));
      const jobLinksToCreate = sourceJobLinks
        .filter((item) => !existingJobIds.has(item.maCongViec))
        .map((item) => ({ maCongViec: item.maCongViec, maKyNang: targetId }));

      if (jobLinksToCreate.length > 0) {
        await tx.congViecKyNang.createMany({ data: jobLinksToCreate });
      }

      // Chuyển toàn bộ Alias của kỹ năng nguồn sang kỹ năng đích
      await tx.skillAlias.updateMany({
        where: { maKyNang: sourceId },
        data: { maKyNang: targetId },
      });

      // Xóa kỹ năng nguồn và chuyển kỹ năng đích thành DA_DUYET
      await tx.kyNang.delete({ where: { maKyNang: sourceId } });
      await tx.kyNang.update({
        where: { maKyNang: targetId },
        data: { trangThai: 'DA_DUYET' },
      });

      // Lưu tên kỹ năng nguồn làm SkillAlias cho kỹ năng đích để AI Parser tự map lần sau
      const aliasConflict = await tx.skillAlias.findFirst({
        where: { tenAlias: source.tenKyNang },
        select: { maAlias: true },
      });
      if (
        !aliasConflict &&
        source.tenKyNang.trim().toLowerCase() !==
          target.tenKyNang.trim().toLowerCase()
      ) {
        await tx.skillAlias.create({
          data: { tenAlias: source.tenKyNang, maKyNang: targetId },
        });
      }

      const refreshedTarget = await tx.kyNang.findUnique({
        where: { maKyNang: targetId },
        select: SKILL_SELECT,
      });

      return {
        sourceName: source.tenKyNang,
        targetRow: refreshedTarget as SkillRow,
      };
    });

    void this.auditLog?.record({
      action: 'ADMIN_MERGE_SKILL',
      module: 'SYSTEM',
      entityType: 'KY_NANG',
      entityId: targetId,
      actorRole: 'ADMIN',
      severity: 'WARN',
      summary: `Admin gộp kỹ năng "${mergedTarget.sourceName}" thành alias của "${mergedTarget.targetRow.tenKyNang}".`,
      metadata: { sourceId, sourceName: mergedTarget.sourceName },
    });

    return {
      message: `Đã gộp "${mergedTarget.sourceName}" thành từ đồng nghĩa của "${mergedTarget.targetRow.tenKyNang}".`,
      skill: this.mapSkill(mergedTarget.targetRow),
    };
  }

  async remove(id: string): Promise<DeleteAdminSkillResponse> {
    const deletedName = await this.prisma.$transaction(async (tx) => {
      const target = await tx.kyNang.findUnique({
        where: { maKyNang: id },
        select: SKILL_SELECT,
      });

      if (!target) {
        throw new NotFoundException('Không tìm thấy kỹ năng trong từ điển.');
      }

      const jobsCount = target._count.congViecKyNangs;
      const candidatesCount = target._count.ungViens;

      if (jobsCount > 0 || candidatesCount > 0) {
        throw new BadRequestException(
          `Không thể xóa "${target.tenKyNang}" vì đang được gắn trên ${jobsCount} tin tuyển dụng và ${candidatesCount} hồ sơ ứng viên. Hãy dùng chức năng Gộp kỹ năng nếu muốn chuẩn hóa.`,
        );
      }

      await tx.kyNang.delete({ where: { maKyNang: id } });
      return target.tenKyNang;
    });

    void this.auditLog?.record({
      action: 'ADMIN_DELETE_SKILL',
      module: 'SYSTEM',
      entityType: 'KY_NANG',
      entityId: id,
      actorRole: 'ADMIN',
      severity: 'WARN',
      summary: `Admin xóa kỹ năng "${deletedName}" khỏi từ điển.`,
    });

    return {
      message: `Đã xóa kỹ năng "${deletedName}" khỏi từ điển.`,
      deletedId: id,
    };
  }
}
