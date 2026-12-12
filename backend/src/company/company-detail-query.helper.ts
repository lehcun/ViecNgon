import { PrismaService } from 'src/prisma/prisma.service';
import type { CompanyDetailRecord } from './company.mapper';

export async function fetchCompanyDetailRecord(
  prisma: PrismaService,
  slug: string,
  now: Date,
): Promise<CompanyDetailRecord | null> {
  return prisma.congTy.findFirst({
    where: {
      slug,
      deletedAt: null,
      trangThaiXacThuc: { not: 'BI_DINH_CHI' },
      OR: [
        { trangThaiXacThuc: 'DA_XAC_THUC' },
        {
          nhaTuyenDungs: {
            some: {
              taiKhoan: { trangThai: 'HOATDONG', deletedAt: null },
            },
          },
        },
      ],
    },
    select: {
      maCongTy: true,
      tenCongTy: true,
      logoUrl: true,
      diaChi: true,
      website: true,
      slug: true,
      moTa: true,
      phucLoi: true,
      chuyenMon: true,
      aboutMe: true,
      quocGia: true,
      thanhPho: true,
      moHinhCongTy: true,
      linhVuc: true,
      quyMo: true,
      thoiGianLamViec: true,
      chinhSachOT: true,
      giaiThuong: true,
      hinhAnhCongTyJson: true,
      trangThaiXacThuc: true,
      chiNhanhs: {
        orderBy: { thanhPho: 'asc' },
        select: {
          maChiNhanh: true,
          thanhPho: true,
          diaChi: true,
          mapUrl: true,
          viDo: true,
          kinhDo: true,
        },
      },
      baiViets: {
        where: { trangThai: 'HIEN_THI' },
        orderBy: { ngayDang: 'desc' },
        take: 20,
        select: {
          maBaiViet: true,
          tieuDe: true,
          anhBiaUrl: true,
          noiDung: true,
          ngayDang: true,
        },
      },
      _count: {
        select: {
          nguoiTheoDois: true,
          baiViets: { where: { trangThai: 'HIEN_THI' } },
        },
      },
      nhaTuyenDungs: {
        select: {
          congViecs: {
            where: {
              trangThai: 'DA_DUYET',
              deletedAt: null,
              OR: [{ ngayHetHan: null }, { ngayHetHan: { gte: now } }],
            },
            orderBy: [{ doUuTien: 'desc' }, { ngayDang: 'desc' }],
            select: {
              maCongViec: true,
              tenCongViec: true,
              slug: true,
              mucLuongToiThieu: true,
              mucLuongToiDa: true,
              hinhThucLamViec: true,
              phucLoi: true,
              thanhPho: true,
              ngayDang: true,
              capBac: true,
              doUuTien: true,
              nhanQuangCao: true,
              congViecKyNangs: { include: { kyNang: true } },
            },
          },
        },
      },
    },
  });
}
