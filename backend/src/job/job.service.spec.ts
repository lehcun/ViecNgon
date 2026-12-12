import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock } from 'src/test/prisma-mock.util';
import { JobService } from './job.service';

describe('JobService', () => {
  let service: JobService;
  let prisma: ReturnType<typeof createPrismaMock>;

  beforeEach(async () => {
    prisma = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [JobService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<JobService>(JobService);
  });

  it('getJobs xử lý bộ lọc yeuCauKinhNghiem hợp lệ và bỏ qua NaN', async () => {
    prisma.congViec.findMany.mockResolvedValue([]);
    prisma.congViec.count.mockResolvedValue(0);

    await service.getJobs({
      yeuCauKinhNghiem: 'invalid-number' as unknown as number,
    });
    expect(prisma.congViec.findMany).toHaveBeenCalledTimes(1);

    await service.getJobs({ yeuCauKinhNghiem: 0 });
    await service.getJobs({ yeuCauKinhNghiem: 3 });
    expect(prisma.congViec.findMany).toHaveBeenCalledTimes(3);
  });

  it('getEmployerJobs đếm trạng thái và map chi nhánh chính xác', async () => {
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'hr-1',
      maCongTy: 'ct-1',
    });
    prisma.congViec.count
      .mockResolvedValueOnce(2) // ALL
      .mockResolvedValueOnce(0) // HET_HAN
      .mockResolvedValueOnce(1) // CHO_DUYET
      .mockResolvedValueOnce(0) // DA_AN
      .mockResolvedValueOnce(0) // TU_CHOI
      .mockResolvedValueOnce(0) // NHAP
      .mockResolvedValueOnce(1); // total page count
    prisma.congViec.findMany.mockResolvedValueOnce([
      {
        maCongViec: 'j-1',
        tenCongViec: 'Backend Developer',
        slug: 'backend-developer',
        capBac: 'Senior',
        loaiHinh: 'Full-time',
        hinhThucLamViec: 'Hybrid',
        thanhPho: 'Hà Nội',
        diaChiChiTiet: 'Cầu Giấy',
        mucLuongToiThieu: 25000000,
        mucLuongToiDa: 40000000,
        yeuCauKinhNghiem: 3,
        trangThai: 'DA_DUYET',
        ngayDang: new Date('2026-01-01'),
        ngayHetHan: new Date('2099-01-01'),
        ngayCapNhat: new Date('2026-01-02'),
        luotXem: 100,
        doUuTien: 2,
        nhanQuangCao: 'HOT',
        congViecKyNangs: [
          { kyNang: { maKyNang: 'kn-1', tenKyNang: 'NestJS' } },
        ],
        chiNhanh: {
          maChiNhanh: 'cn-1',
          thanhPho: 'Hà Nội',
          diaChi: 'Số 1 Duy Tân',
        },
        _count: { donXinViecs: 5 },
      },
    ]);

    const res = await service.getEmployerJobs('tk-hr', {
      page: 1,
      limit: 10,
      status: 'ALL',
    });

    expect(res.countsByStatus.ALL).toBe(2);
    expect(res.countsByStatus.DA_DUYET).toBe(1);
    expect(res.countsByStatus.CHO_DUYET).toBe(1);
    expect(res.data[0].branch?.id).toBe('cn-1');
  });

  it('create trừ 1 lượt gói quảng cáo, ép ngayDang là hiện tại và tạo tin trong transaction', async () => {
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'hr-1',
      maCongTy: 'ct-1',
    });
    prisma.chiNhanh.findFirst.mockResolvedValue({ maChiNhanh: 'cn-1' });
    prisma.muaQuangCao.findFirst.mockResolvedValue({
      maMua: 'mua-1',
      goiQuangCao: {
        capDoUuTien: 3,
        loaiHuyHieu: null,
        loaiQuangCao: 'SUPER_HOT',
        thoiGianHieuLuc: 30,
      },
    });
    prisma.muaQuangCao.updateMany.mockResolvedValue({ count: 1 });
    prisma.congViec.create.mockResolvedValue({ maCongViec: 'job-new' });

    const created = await service.create({
      maTaiKhoan: 'tk-hr',
      tenCongViec: 'Senior ReactJS',
      loaiHinh: 'Full-time',
      ngayDang: '2020-01-01T00:00:00.000Z',
      moTa: '<p>Mô tả</p>',
      yeuCauCongViec: '<p>Yêu cầu</p>',
      phucLoi: '<p>Phúc lợi</p>',
      maChiNhanh: 'cn-1',
      kyNangs: ['kn-1'],
    } as any);

    expect(created.maCongViec).toBe('job-new');
    expect(prisma.muaQuangCao.updateMany).toHaveBeenCalledTimes(1);
    const createCall = prisma.congViec.create.mock.calls[0][0] as {
      data: { ngayDang: Date };
    };
    expect(createCall.data.ngayDang).toBeInstanceOf(Date);
    expect(createCall.data.ngayDang.getFullYear()).toBeGreaterThanOrEqual(2026);
  });

  it('removeEmployerJob chặn HR công ty khác xóa tin', async () => {
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'hr-other',
      maCongTy: 'ct-other',
    });
    prisma.congViec.findFirst.mockResolvedValue({
      maCongViec: 'j-1',
      maNTD: 'hr-1',
      nhaTuyenDung: { maCongTy: 'ct-1' },
    });

    await expect(service.removeEmployerJob('tk-other', 'j-1')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('getEmployerJobById trả về chi tiết tin cùng chi nhánh hoặc branch null', async () => {
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'hr-1',
      maCongTy: 'ct-1',
    });
    prisma.congViec.findFirst.mockResolvedValue({
      maCongViec: 'j-1',
      maNTD: 'hr-1',
      nhaTuyenDung: { maCongTy: 'ct-1' },
      tenCongViec: 'Senior NestJS',
      slug: 'senior-nestjs',
      moTa: '<p>Mo ta</p>',
      yeuCauCongViec: '<p>Yeu cau</p>',
      phucLoi: '<p>Phuc loi</p>',
      mucLuongToiThieu: 20000000,
      mucLuongToiDa: 35000000,
      yeuCauKinhNghiem: 2,
      capBac: 'Senior',
      thanhPho: 'Hà Nội',
      loaiHinh: 'Fulltime',
      hinhThucLamViec: 'Hybrid',
      ngayDang: new Date('2026-01-01'),
      ngayHetHan: new Date('2099-01-01'),
      ngayCapNhat: new Date('2026-01-02'),
      luotXem: 10,
      trangThai: 'DA_DUYET',
      maChiNhanh: 'cn-1',
      congViecKyNangs: [
        { maKyNang: 'kn-1', kyNang: { maKyNang: 'kn-1', tenKyNang: 'NestJS' } },
      ],
      chiNhanh: {
        maChiNhanh: 'cn-1',
        thanhPho: 'Hà Nội',
        diaChi: 'Số 1 Duy Tân',
      },
      _count: { donXinViecs: 3 },
    });

    const detail = await service.getEmployerJobById('tk-hr', 'j-1');
    expect(detail.branch?.id).toBe('cn-1');
    expect(detail.applicationsCount).toBe(3);
  });

  it('removeEmployerJob chặn xóa (ConflictException 409) khi tin đang có đơn ứng tuyển chưa kết thúc và xóa mềm khi sạch ràng buộc', async () => {
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'ntd-1',
      maCongTy: 'ct-1',
    });
    prisma.congViec.findFirst.mockResolvedValue({
      maCongViec: 'j-1',
      maNTD: 'ntd-1',
      trangThai: 'DA_DUYET',
      deletedAt: null,
      nhaTuyenDung: { maCongTy: 'ct-1' },
    });
    prisma.donXinViec.findMany.mockResolvedValue([{ trangThai: 'PHONG_VAN' }]);
    prisma.lichPhongVan.findMany.mockResolvedValue([]);

    await expect(service.removeEmployerJob('tk-hr', 'j-1')).rejects.toThrow(
      'Đang có 1 hồ sơ ứng tuyển',
    );
    expect(prisma.congViec.update).not.toHaveBeenCalled();

    prisma.donXinViec.findMany.mockResolvedValue([
      { trangThai: 'BI_LOAI' },
      { trangThai: 'DA_RUT' },
    ]);
    prisma.congViec.update.mockResolvedValue({ maCongViec: 'j-1' });

    const ok = await service.removeEmployerJob('tk-hr', 'j-1');
    expect(ok.message).toContain('Xóa tin tuyển dụng thành công');
    expect(prisma.congViec.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { maCongViec: 'j-1' },
        data: expect.objectContaining({ trangThai: 'DA_AN' }),
      }),
    );
  });

  it('getEmployerJobs cho phép OWNER lọc theo ownerHrId trong phạm vi công ty và bỏ qua với RECRUITER', async () => {
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'hr-owner',
      maTaiKhoan: 'tk-owner',
      maCongTy: 'ct-1',
      hoTen: 'Owner',
      vaiTroTrongCongTy: 'OWNER',
    });
    prisma.congViec.findMany.mockResolvedValue([]);
    prisma.congViec.count.mockResolvedValue(0);

    await service.getEmployerJobs('tk-owner', {
      scope: 'company',
      ownerHrId: 'hr-member-1',
    });

    expect(prisma.congViec.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          AND: [
            {
              deletedAt: null,
              nhaTuyenDung: { maCongTy: 'ct-1' },
              maNTD: 'hr-member-1',
            },
          ],
        },
      }),
    );

    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'hr-member-1',
      maTaiKhoan: 'tk-member',
      maCongTy: 'ct-1',
      hoTen: 'HR Member',
      vaiTroTrongCongTy: 'RECRUITER',
    });

    await service.getEmployerJobs('tk-member', {
      scope: 'company',
      ownerHrId: 'hr-owner',
    });

    expect(prisma.congViec.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: { AND: [{ maNTD: 'hr-member-1', deletedAt: null }] },
      }),
    );
  });

  it('create chặn đăng tin khi hết lượt gói trả phí và đã dùng hết 2 tin cơ bản miễn phí trong tháng', async () => {
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'hr-1',
      maCongTy: 'ct-1',
    });
    prisma.muaQuangCao.findFirst.mockResolvedValue(null);
    prisma.congViec.count.mockResolvedValue(2);

    await expect(
      service.create({
        maTaiKhoan: 'tk-hr',
        tenCongViec: 'Backend Node.js',
        loaiHinh: 'Full-time',
        kyNangs: [],
        ngayDang: new Date().toISOString(),
        trangThai: 'Đang tuyển',
      } as any),
    ).rejects.toThrow('đã sử dụng hết 2 lượt đăng tin cơ bản miễn phí');
  });

  it('updateEmployerJob ép về CHO_DUYET khi sửa nội dung quan trọng dù client cố gửi trangThai=DA_DUYET', async () => {
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'hr-1',
      maTaiKhoan: 'tk-hr',
      maCongTy: 'ct-1',
      vaiTroTrongCongTy: 'OWNER',
    });
    prisma.congViec.findFirst.mockResolvedValue({
      maCongViec: 'j-1',
      maNTD: 'hr-1',
      tenCongViec: 'Cũ',
      moTa: '<p>Cũ</p>',
      yeuCauCongViec: '<p>Cũ</p>',
      mucLuongToiThieu: 10000000,
      mucLuongToiDa: 20000000,
      trangThai: 'DA_DUYET',
      deletedAt: null,
      nhaTuyenDung: { maCongTy: 'ct-1' },
    });
    prisma.congViec.findUnique.mockResolvedValue({
      congViecKyNangs: [],
    });
    prisma.congViec.update.mockResolvedValue({ maCongViec: 'j-1' });

    await service.updateEmployerJob('tk-hr', 'j-1', {
      tenCongViec: 'Mới thay đổi',
      trangThai: 'DA_DUYET',
    });

    expect(prisma.congViec.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          trangThai: 'CHO_DUYET',
        }),
      }),
    );
  });

  it('getJobs lọc theo skills, moHinhCongTy và postedWithin cùng với điều kiện mặc định', async () => {
    prisma.congViec.findMany.mockResolvedValue([]);
    prisma.congViec.count.mockResolvedValue(0);

    await service.getJobs({
      skills: 'React,TypeScript',
      moHinhCongTy: 'Product',
      postedWithin: '7d',
      page: 1,
      limit: 12,
    });

    expect(prisma.congViec.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          AND: expect.arrayContaining([
            {
              OR: [
                { congViecKyNangs: { some: { kyNang: { tenKyNang: { contains: 'React' } } } } },
                { congViecKyNangs: { some: { kyNang: { tenKyNang: { contains: 'TypeScript' } } } } },
              ],
            },
            {
              nhaTuyenDung: {
                congTy: {
                  deletedAt: null,
                  trangThaiXacThuc: { not: 'BI_DINH_CHI' },
                },
              },
            },
            {
              nhaTuyenDung: {
                congTy: { moHinhCongTy: { contains: 'Product' } },
              },
            },
            expect.objectContaining({
              ngayDang: expect.objectContaining({ gte: expect.any(Date) }),
            }),
          ]),
        },
      }),
    );
  });

  it('getSitemapSlugs trả về danh sách slug và updatedAt chuẩn ISO cho job đang tuyển', async () => {
    const updated = new Date('2026-12-01T10:00:00.000Z');
    prisma.congViec.findMany.mockResolvedValue([
      { slug: 'senior-react-dev-123', ngayCapNhat: updated, ngayDang: updated },
    ]);

    const res = await service.getSitemapSlugs();
    expect(res).toEqual([
      { slug: 'senior-react-dev-123', updatedAt: '2026-12-01T10:00:00.000Z' },
    ]);
  });
});
