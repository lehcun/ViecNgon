import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock } from 'src/test/prisma-mock.util';
import { CompanyProfileService } from './company-profile.service';

describe('CompanyProfileService', () => {
  let service: CompanyProfileService;
  let prisma: ReturnType<typeof createPrismaMock>;

  beforeEach(async () => {
    prisma = createPrismaMock();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CompanyProfileService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<CompanyProfileService>(CompanyProfileService);
  });

  const mockProfileRead = () => {
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'ntd-1',
      maTaiKhoan: 'tk-1',
      maCongTy: 'ct-1',
      hoTen: 'HR Lead',
      chucVu: 'Manager',
      soDienThoai: '0901234567',
      vaiTroTrongCongTy: 'OWNER',
      taiKhoan: { email: 'hr@acme.vn', tenNguoiDung: 'HR Lead' },
      congTy: {
        maCongTy: 'ct-1',
        tenCongTy: 'Acme Corp',
        tenPhapLy: null,
        slug: 'acme-corp',
        moTa: null,
        phucLoi: null,
        chuyenMon: null,
        aboutMe: null,
        logoUrl: null,
        website: null,
        thanhPho: 'Hà Nội',
        diaChi: 'Cầu Giấy',
        moHinhCongTy: null,
        linhVuc: null,
        quyMo: null,
        quocGia: null,
        thoiGianLamViec: null,
        chinhSachOT: null,
        giaiThuong: null,
        hinhAnhCongTyJson: null,
        trangThaiXacThuc: 'DA_XAC_THUC',
        lyDoDinhChi: null,
        chiNhanhs: [],
        baiViets: [],
        _count: { nguoiTheoDois: 0, baiViets: 0 },
      },
    });
    prisma.danhGia.aggregate.mockResolvedValue({
      _avg: { rating: null },
      _count: { _all: 0 },
    });
    prisma.danhGia.count.mockResolvedValue(0);
    prisma.congViec.count.mockResolvedValue(0);
  };

  it('chặn RECRUITER sửa thông tin công ty/chi nhánh nhưng cho phép tự cập nhật thông tin HR cá nhân', async () => {
    prisma.nhaTuyenDung.findUnique.mockResolvedValueOnce({
      maNTD: 'ntd-hr',
      maTaiKhoan: 'tk-hr',
      maCongTy: 'ct-1',
      hoTen: 'HR 2',
      vaiTroTrongCongTy: 'RECRUITER',
    });

    await expect(
      service.updateCompanyProfile('tk-hr', {
        company: { tenCongTy: 'Hack Name' },
      }),
    ).rejects.toThrow(ForbiddenException);

    prisma.nhaTuyenDung.findUnique.mockResolvedValueOnce({
      maNTD: 'ntd-hr',
      maTaiKhoan: 'tk-hr',
      maCongTy: 'ct-1',
      hoTen: 'HR 2',
      vaiTroTrongCongTy: 'RECRUITER',
    });
    mockProfileRead();

    const res = await service.updateCompanyProfile('tk-hr', {
      hr: { hoTen: 'HR Mới' },
    });

    expect(prisma.nhaTuyenDung.update).toHaveBeenCalledWith({
      where: { maNTD: 'ntd-hr' },
      data: { hoTen: 'HR Mới' },
    });
    expect(res.data.company.tenCongTy).toBe('Acme Corp');
  });

  it('đồng bộ chi nhánh gỡ khóa ngoại congViec.maChiNhanh trước khi xóa chi nhánh cũ', async () => {
    prisma.nhaTuyenDung.findUnique.mockResolvedValueOnce({
      maNTD: 'ntd-owner',
      maTaiKhoan: 'tk-owner',
      maCongTy: 'ct-1',
      hoTen: 'Owner',
      vaiTroTrongCongTy: 'OWNER',
    });
    prisma.chiNhanh.findMany.mockResolvedValue([
      { maChiNhanh: 'cn-keep' },
      { maChiNhanh: 'cn-old' },
    ]);
    mockProfileRead();

    await service.updateCompanyProfile('tk-owner', {
      branches: [
        {
          maChiNhanh: 'cn-keep',
          thanhPho: 'Hà Nội',
          diaChi: 'Cầu Giấy',
          mapUrl: 'https://maps.google.com/?q=hanoi',
        },
        {
          thanhPho: 'Đà Nẵng',
          diaChi: 'Hải Châu',
        },
      ],
    });

    expect(prisma.congViec.updateMany).toHaveBeenCalledWith({
      where: { maChiNhanh: { in: ['cn-old'] } },
      data: { maChiNhanh: null },
    });
    expect(prisma.chiNhanh.deleteMany).toHaveBeenCalledWith({
      where: { maCongTy: 'ct-1', maChiNhanh: { in: ['cn-old'] } },
    });
    expect(prisma.chiNhanh.update).toHaveBeenCalledTimes(1);
    expect(prisma.chiNhanh.create).toHaveBeenCalledTimes(1);
  });

  it('createCompanyPost và deleteCompanyPost chỉ cho OWNER và chặn xóa bài viết công ty khác', async () => {
    prisma.nhaTuyenDung.findUnique.mockResolvedValueOnce({
      maNTD: 'ntd-hr',
      maTaiKhoan: 'tk-hr',
      maCongTy: 'ct-1',
      vaiTroTrongCongTy: 'RECRUITER',
    });

    await expect(
      service.createCompanyPost('tk-hr', {
        tieuDe: 'Bài viết mới',
        noiDung: 'Nội dung',
      }),
    ).rejects.toThrow(ForbiddenException);

    prisma.nhaTuyenDung.findUnique.mockResolvedValueOnce({
      maNTD: 'ntd-owner',
      maTaiKhoan: 'tk-owner',
      maCongTy: 'ct-1',
      vaiTroTrongCongTy: 'OWNER',
    });
    prisma.baiViet.findFirst.mockResolvedValueOnce(null);

    await expect(
      service.deleteCompanyPost('tk-owner', 'post-other-company'),
    ).rejects.toThrow(NotFoundException);
  });
});
