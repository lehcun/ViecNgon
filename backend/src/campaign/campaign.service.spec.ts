import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock } from 'src/test/prisma-mock.util';
import { CampaignService } from './campaign.service';

describe('CampaignService', () => {
  let service: CampaignService;
  let prisma: ReturnType<typeof createPrismaMock>;

  beforeEach(async () => {
    prisma = createPrismaMock();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CampaignService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<CampaignService>(CampaignService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('purchasePackage chặn RECRUITER không phải OWNER và chặn công ty bị đình chỉ', async () => {
    prisma.nhaTuyenDung.findUnique.mockResolvedValueOnce({
      maNTD: 'ntd-rec',
      maTaiKhoan: 'tk-rec',
      maCongTy: 'ct-1',
      hoTen: 'Recruiter',
      vaiTroTrongCongTy: 'RECRUITER',
    });

    await expect(
      service.purchasePackage('tk-rec', 'goi-vip'),
    ).rejects.toThrow(ForbiddenException);

    prisma.nhaTuyenDung.findUnique.mockResolvedValueOnce({
      maNTD: 'ntd-owner',
      maTaiKhoan: 'tk-owner',
      maCongTy: 'ct-1',
      hoTen: 'Owner',
      vaiTroTrongCongTy: 'OWNER',
    });
    prisma.congTy.findUnique.mockResolvedValueOnce({
      trangThaiXacThuc: 'BI_DINH_CHI',
      lyDoDinhChi: 'Spam tin tuyển dụng',
    });

    await expect(
      service.purchasePackage('tk-owner', 'goi-vip'),
    ).rejects.toThrow(ForbiddenException);
  });

  it('purchasePackage từ chối gói không tồn tại hoặc đã ngừng cung cấp', async () => {
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'ntd-owner',
      maTaiKhoan: 'tk-owner',
      maCongTy: 'ct-1',
      hoTen: 'Owner',
      vaiTroTrongCongTy: 'OWNER',
    });
    prisma.congTy.findUnique.mockResolvedValue({
      trangThaiXacThuc: 'DA_XAC_THUC',
      lyDoDinhChi: null,
    });

    prisma.goiQuangCao.findUnique.mockResolvedValueOnce(null);
    await expect(
      service.purchasePackage('tk-owner', 'missing-pkg'),
    ).rejects.toThrow(NotFoundException);

    prisma.goiQuangCao.findUnique.mockResolvedValueOnce({
      maGoi: 'goi-old',
      tieuDe: 'Gói Cũ',
      trangThai: 'DA_AN',
    });
    await expect(
      service.purchasePackage('tk-owner', 'goi-old'),
    ).rejects.toThrow(BadRequestException);
  });

  it('purchasePackage tạo chiến dịch, hóa đơn thanh toán và thông báo khi hợp lệ', async () => {
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'ntd-owner',
      maTaiKhoan: 'tk-owner',
      maCongTy: 'ct-1',
      hoTen: 'Owner',
      vaiTroTrongCongTy: 'OWNER',
    });
    prisma.congTy.findUnique.mockResolvedValue({
      trangThaiXacThuc: 'DA_XAC_THUC',
      lyDoDinhChi: null,
    });
    prisma.goiQuangCao.findUnique.mockResolvedValue({
      maGoi: 'goi-vip',
      tieuDe: 'Gói VIP Đẩy Tin',
      loaiQuangCao: 'SUPER_HOT',
      gia: 3500000,
      thoiGianHieuLuc: 45,
      soLuotDangTin: 5,
      capDoUuTien: 3,
      loaiHuyHieu: 'SUPER_HOT',
      trangThai: 'HOATDONG',
    });
    prisma.muaQuangCao.create.mockResolvedValue({ maMua: 'cam-1' });
    prisma.thanhToan.create.mockResolvedValue({ maThanhToan: 'tt-1' });
    prisma.thongBao.create.mockResolvedValue({ maThongBao: 'tb-1' });
    prisma.taiKhoan.findMany.mockResolvedValue([{ maTaiKhoan: 'admin-1' }]);
    prisma.thongBao.createMany.mockResolvedValue({ count: 1 });

    const res = await service.purchasePackage('tk-owner', 'goi-vip');

    expect(res).toEqual({
      message: 'Thanh toán và kích hoạt gói thành công!',
      campaignId: 'cam-1',
      priorityLevel: 3,
      badgeType: 'SUPER_HOT',
    });
    expect(prisma.muaQuangCao.create).toHaveBeenCalledTimes(1);
    expect(prisma.thanhToan.create).toHaveBeenCalledTimes(1);
    expect(prisma.thongBao.create).toHaveBeenCalledTimes(1);
    expect(prisma.thongBao.createMany).toHaveBeenCalledTimes(1);
  });
});
