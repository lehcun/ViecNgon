import { Prisma } from '@prisma/client';

export interface NormalizedSkillInput {
  name: string;
  level: string | null;
}

export interface ResolvedCandidateSkill {
  maKyNang: string;
  tenKyNang: string;
  mucDo: string | null;
}

export function isPrismaErrorCode(error: unknown, code: string): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === code
  );
}

/**
 * Đối chiếu danh sách kỹ năng đầu vào với từ điển KYNANG & KYNANG_ALIAS,
 * tạo mới kỹ năng chưa có (xử lý race P2002) và khử trùng theo maKyNang.
 */
export async function resolveCandidateSkills(
  tx: Prisma.TransactionClient,
  items: NormalizedSkillInput[],
  source: 'CANDIDATE' | 'AI_PARSER',
): Promise<ResolvedCandidateSkill[]> {
  if (items.length === 0) return [];

  const names = items.map((item) => item.name);
  const [matchedSkills, matchedAliases] = await Promise.all([
    tx.kyNang.findMany({
      where: { tenKyNang: { in: names } },
      select: { maKyNang: true, tenKyNang: true },
    }),
    tx.skillAlias.findMany({
      where: { tenAlias: { in: names } },
      select: {
        tenAlias: true,
        kyNang: { select: { maKyNang: true, tenKyNang: true } },
      },
    }),
  ]);

  const lookup = new Map<string, { maKyNang: string; tenKyNang: string }>(
    matchedSkills.map((s) => [s.tenKyNang.trim().toLowerCase(), s]),
  );
  for (const alias of matchedAliases) {
    const key = alias.tenAlias.trim().toLowerCase();
    if (!lookup.has(key) && alias.kyNang) {
      lookup.set(key, alias.kyNang);
    }
  }

  const resolvedById = new Map<string, ResolvedCandidateSkill>();

  for (const item of items) {
    const key = item.name.toLowerCase();
    let skillRow = lookup.get(key);
    if (!skillRow) {
      try {
        skillRow = await tx.kyNang.create({
          data: {
            tenKyNang: item.name,
            trangThai: 'CHO_DUYET',
            nguonTao: source,
          },
          select: { maKyNang: true, tenKyNang: true },
        });
      } catch (error) {
        if (!isPrismaErrorCode(error, 'P2002')) throw error;
        const concurrentSkill = await tx.kyNang.findUnique({
          where: { tenKyNang: item.name },
          select: { maKyNang: true, tenKyNang: true },
        });
        if (!concurrentSkill) throw error;
        skillRow = concurrentSkill;
      }
      lookup.set(key, skillRow);
    }

    if (!resolvedById.has(skillRow.maKyNang)) {
      resolvedById.set(skillRow.maKyNang, {
        maKyNang: skillRow.maKyNang,
        tenKyNang: skillRow.tenKyNang,
        mucDo: item.level,
      });
    }
  }

  return Array.from(resolvedById.values());
}
