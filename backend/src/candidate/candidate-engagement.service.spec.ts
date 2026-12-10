import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock } from 'src/test/prisma-mock.util';
import { CandidateEngagementService } from './candidate-engagement.service';
import { CandidateService } from './candidate.service';

describe('CandidateEngagementService', () => {
  let service: CandidateEngagementService;
  let prisma: ReturnType<typeof createPrismaMock>;

  beforeEach(async () => {
    prisma = createPrismaMock();
    prisma.ungVien.findUnique.mockResolvedValue({
      maUngVien: 'uv-1',
      maTaiKhoan: 'tk-1',
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CandidateEngagementService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: CandidateService,
          useValue: {
            getCandidateByUserId: jest
              .fn()
              .mockResolvedValue({ maUngVien: 'uv-1', maTaiKhoan: 'tk-1' }),
          },
        },
      ],
    }).compile();

    service = module.get<CandidateEngagementService>(
      CandidateEngagementService,
    );
  });

  it('replaceSkills chuẩn hóa, loại trùng không phân biệt hoa thường và tạo mới trong transaction', async () => {
    prisma.kyNang.findMany.mockResolvedValue([
      { maKyNang: 'sk-react', tenKyNang: 'ReactJS' },
    ]);
    prisma.kyNang.create.mockResolvedValue({
      maKyNang: 'sk-docker',
      tenKyNang: 'Docker',
    });

    const result = await service.replaceSkills('tk-1', {
      skills: [
        { name: ' ReactJS ', level: 'Nâng cao' },
        { name: 'reactjs', level: 'Cơ bản' },
        { name: 'Docker' },
      ],
    });

    expect(result).toHaveLength(2);
    expect(result.map((r) => r.skillName)).toEqual(['ReactJS', 'Docker']);
    expect(prisma.ungVienKyNang.deleteMany).toHaveBeenCalledWith({
      where: { maUngVien: 'uv-1' },
    });
    expect(prisma.ungVienKyNang.createMany).toHaveBeenCalledWith({
      data: [
        { maUngVien: 'uv-1', maKyNang: 'sk-react', mucDo: 'Nâng cao' },
        { maUngVien: 'uv-1', maKyNang: 'sk-docker', mucDo: null },
      ],
    });
  });

  it('updateLanguage / deleteLanguage ném NotFoundException nếu không thuộc ứng viên', async () => {
    prisma.ngoaiNgu.findFirst.mockResolvedValue(null);

    await expect(
      service.updateLanguage('tk-1', 'lang-other', { proficiency: 'N2' }),
    ).rejects.toThrow(NotFoundException);
    await expect(service.deleteLanguage('tk-1', 'lang-other')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('toggleSavedJob hỗ trợ lưu/bỏ lưu cả 2 chiều và chặn job đã xóa', async () => {
    prisma.congViecDaLuu.findUnique.mockResolvedValueOnce(null);
    prisma.congViec.findFirst.mockResolvedValueOnce({ maCongViec: 'job-1' });
    const savedRes = await service.toggleSavedJob('tk-1', 'job-1');
    expect(savedRes.saved).toBe(true);
    expect(prisma.congViecDaLuu.create).toHaveBeenCalled();

    prisma.congViecDaLuu.findUnique.mockResolvedValueOnce({
      maUngVien: 'uv-1',
      maCongViec: 'job-1',
    });
    const unsavedRes = await service.toggleSavedJob('tk-1', 'job-1');
    expect(unsavedRes.saved).toBe(false);
    expect(prisma.congViecDaLuu.delete).toHaveBeenCalled();

    prisma.congViecDaLuu.findUnique.mockResolvedValueOnce(null);
    prisma.congViec.findFirst.mockResolvedValueOnce(null);
    await expect(service.toggleSavedJob('tk-1', 'job-deleted')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('getFollowedCompanies trả về danh sách công ty kèm số tin đang tuyển', async () => {
    const now = new Date('2026-12-01T00:00:00.000Z');
    prisma.theoDoiCongTy.findMany.mockResolvedValue([
      {
        ngayTheoDoi: now,
        congTy: {
          maCongTy: 'ct-1',
          tenCongTy: 'ViecNgon Tech',
          slug: 'viecngon-tech',
          logoUrl: null,
          thanhPho: 'TP.HCM',
          nhaTuyenDungs: [
            { _count: { congViecs: 2 } },
            { _count: { congViecs: 1 } },
          ],
        },
      },
    ]);

    const res = await service.getFollowedCompanies('tk-1');
    expect(res).toEqual([
      {
        companyId: 'ct-1',
        name: 'ViecNgon Tech',
        slug: 'viecngon-tech',
        logo: null,
        city: 'TP.HCM',
        activeJobCount: 3,
        followedAt: now.toISOString(),
      },
    ]);
  });

  it('setDefaultCvFile cập nhật cvUrl và loaiCvMacDinh theo nguồn file', async () => {
    prisma.fileCv.findFirst.mockResolvedValue({
      maFileCv: 'cv-2',
      fileUrl: 'https://cdn/generated.pdf',
      loaiFile: 'GENERATED',
      maUngVien: 'uv-1',
    });

    const res = await service.setDefaultCvFile('tk-1', 'cv-2');
    expect(res.defaultCvType).toBe('ONLINE');
    expect(prisma.ungVien.update).toHaveBeenCalledWith({
      where: { maUngVien: 'uv-1' },
      data: {
        maFileCvMacDinh: 'cv-2',
        cvUrl: 'https://cdn/generated.pdf',
        loaiCvMacDinh: 'ONLINE',
      },
    });
  });

  it('replaceSkills khử trùng khi gửi 2 alias trỏ cùng 1 kỹ năng và xử lý P2002 khi tạo đồng thời', async () => {
    prisma.kyNang.findMany.mockResolvedValue([
      { maKyNang: 'sk-react', tenKyNang: 'ReactJS' },
    ]);
    prisma.skillAlias.findMany.mockResolvedValue([
      {
        tenAlias: 'React',
        kyNang: { maKyNang: 'sk-react', tenKyNang: 'ReactJS' },
      },
    ]);
    prisma.kyNang.create.mockRejectedValueOnce({ code: 'P2002' });
    prisma.kyNang.findUnique.mockResolvedValueOnce({
      maKyNang: 'sk-rust',
      tenKyNang: 'Rust',
    });

    const res = await service.replaceSkills('tk-1', {
      skills: [
        { name: 'ReactJS', level: 'Nâng cao' },
        { name: 'React', level: 'Cơ bản' },
        { name: 'Rust', level: 'Trung bình' },
      ],
    });

    expect(res.map((r) => r.skillId)).toEqual(['sk-react', 'sk-rust']);
    expect(prisma.ungVienKyNang.createMany).toHaveBeenCalledWith({
      data: [
        { maUngVien: 'uv-1', maKyNang: 'sk-react', mucDo: 'Nâng cao' },
        { maUngVien: 'uv-1', maKyNang: 'sk-rust', mucDo: 'Trung bình' },
      ],
    });
  });

  it('toggleSavedJob xử lý idempotent khi đụng P2002 hoặc P2025 lúc double-click', async () => {
    prisma.congViecDaLuu.findUnique.mockResolvedValueOnce(null);
    prisma.congViec.findFirst.mockResolvedValueOnce({ maCongViec: 'job-1' });
    prisma.congViecDaLuu.create.mockRejectedValueOnce({ code: 'P2002' });
    await expect(service.toggleSavedJob('tk-1', 'job-1')).resolves.toEqual({
      saved: true,
      message: 'Đã lưu việc làm',
    });

    prisma.congViecDaLuu.findUnique.mockResolvedValueOnce({
      maUngVien: 'uv-1',
      maCongViec: 'job-1',
    });
    prisma.congViecDaLuu.delete.mockRejectedValueOnce({ code: 'P2025' });
    await expect(service.toggleSavedJob('tk-1', 'job-1')).resolves.toEqual({
      saved: false,
      message: 'Đã bỏ lưu việc làm',
    });
  });
});
