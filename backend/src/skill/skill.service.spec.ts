import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock } from 'src/test/prisma-mock.util';
import { SkillService } from './skill.service';

describe('SkillService', () => {
  let service: SkillService;
  let prisma: ReturnType<typeof createPrismaMock>;

  beforeEach(async () => {
    prisma = createPrismaMock();
    const module: TestingModule = await Test.createTestingModule({
      providers: [SkillService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<SkillService>(SkillService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('findAll lọc kỹ năng DA_DUYET, sắp xếp tăng dần và map { id, name }', async () => {
    prisma.kyNang.findMany.mockResolvedValue([
      { maKyNang: 'sk-1', tenKyNang: 'NestJS' },
      { maKyNang: 'sk-2', tenKyNang: 'TypeScript' },
    ]);

    const res = await service.findAll();

    expect(prisma.kyNang.findMany).toHaveBeenCalledWith({
      where: { trangThai: 'DA_DUYET' },
      orderBy: { tenKyNang: 'asc' },
    });
    expect(res).toEqual([
      { id: 'sk-1', name: 'NestJS' },
      { id: 'sk-2', name: 'TypeScript' },
    ]);
  });
});
