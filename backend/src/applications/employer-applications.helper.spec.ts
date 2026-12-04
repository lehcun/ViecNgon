import type { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock } from 'src/test/prisma-mock.util';
import { fetchCandidatesForEmployer } from './employer-applications.helper';

describe('fetchCandidatesForEmployer', () => {
  let prisma: ReturnType<typeof createPrismaMock>;

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-04T05:00:00.000Z')); // 12:00 UTC+7
    prisma = createPrismaMock();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('cô lập RECRUITER về mine dù yêu cầu scope=company và gắn đúng các field mở rộng', async () => {
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'hr-1',
      maTaiKhoan: 'tk-hr-1',
      maCongTy: 'ct-1',
      hoTen: 'Lê Thảo HR',
      vaiTroTrongCongTy: 'RECRUITER',
    });

    prisma.donXinViec.findMany.mockResolvedValue([
      {
        maDon: 'don-1',
        ngayNop: new Date('2026-12-04T03:00:00.000Z'),
        trangThai: 'CHO_DUYET',
        fileCvUrl: 'https://cdn/cv1.pdf',
        aiMatchScore: 92,
        ungVien: {
          maUngVien: 'uv-1',
          tenUngVien: 'Nguyễn Minh Tuấn',
          avatarUrl: null,
          cvUrl: null,
          taiKhoan: { email: 'tuan@gmail.com', sdt: '0901234567' },
          hocVans: [
            {
              tenTruong: 'ĐH Bách Khoa',
              nganhHoc: 'Kỹ thuật phần mềm',
              ngayTotNghiep: new Date('2027-06-01T00:00:00.000Z'),
            },
          ],
          kyNangs: [
            { kyNang: { tenKyNang: 'NestJS' } },
            { kyNang: { tenKyNang: 'TypeScript' } },
          ],
        },
        congViec: {
          maCongViec: 'job-1',
          tenCongViec: 'Backend NestJS',
          trangThai: 'DANG_TUYEN',
          ngayHetHan: new Date('2026-12-20T00:00:00.000Z'),
          deletedAt: null,
          maNTD: 'hr-1',
          nhaTuyenDung: { hoTen: 'Lê Thảo HR', taiKhoan: { email: 'hr@vn.com' } },
        },
        lichPhongVans: [
          {
            thoiGian: new Date('2026-12-04T07:00:00.000Z'),
            hinhThuc: 'ONLINE',
            linkMeeting: 'https://meet.google.com/abc',
            trangThaiLich: 'Đã lên lịch',
          },
        ],
      },
    ]);

    const items = await fetchCandidatesForEmployer(
      prisma as unknown as PrismaService,
      'tk-hr-1',
      'company',
    );

    expect(prisma.donXinViec.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { deletedAt: null, congViec: { maNTD: 'hr-1' } },
      }),
    );
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      applicationId: 'don-1',
      isJobActive: true,
      graduationStatus: 'CHUA_TOT_NGHIEP',
      educationLabel: 'ĐH Bách Khoa • Kỹ thuật phần mềm',
      skills: ['NestJS', 'TypeScript'],
      todayInterview: {
        time: '14:00',
        isOnline: true,
        linkMeeting: 'https://meet.google.com/abc',
      },
      isOwnedByCurrentHr: true,
    });
  });

  it('phân biệt tin hết hạn/đóng, học vấn Đã tốt nghiệp / Chưa cập nhật và bỏ qua lịch PV đã hủy', async () => {
    prisma.nhaTuyenDung.findUnique.mockResolvedValue({
      maNTD: 'hr-owner',
      maTaiKhoan: 'tk-owner',
      maCongTy: 'ct-1',
      hoTen: 'Trần Owner',
      vaiTroTrongCongTy: 'OWNER',
    });

    prisma.donXinViec.findMany.mockResolvedValue([
      {
        maDon: 'don-2',
        ngayNop: new Date('2026-12-01T00:00:00.000Z'),
        trangThai: 'PHONG_VAN',
        fileCvUrl: null,
        aiMatchScore: null,
        ungVien: {
          maUngVien: 'uv-2',
          tenUngVien: 'Trần Thu Hà',
          avatarUrl: null,
          cvUrl: 'https://cdn/cv2.pdf',
          taiKhoan: { email: 'ha@gmail.com', sdt: null },
          hocVans: [
            {
              tenTruong: 'ĐH FPT',
              nganhHoc: 'CNTT',
              ngayTotNghiep: new Date('2024-06-01T00:00:00.000Z'),
            },
          ],
          kyNangs: [],
        },
        congViec: {
          maCongViec: 'job-closed',
          tenCongViec: 'UI/UX Designer',
          trangThai: 'HET_HAN',
          ngayHetHan: new Date('2026-11-30T00:00:00.000Z'),
          deletedAt: null,
          maNTD: 'hr-other',
          nhaTuyenDung: { hoTen: 'HR Khác', taiKhoan: { email: 'other@vn.com' } },
        },
        lichPhongVans: [
          {
            thoiGian: new Date('2026-12-04T09:00:00.000Z'),
            hinhThuc: 'OFFLINE',
            linkMeeting: null,
            trangThaiLich: 'Đã hủy',
          },
        ],
      },
      {
        maDon: 'don-3',
        ngayNop: new Date('2026-12-02T00:00:00.000Z'),
        trangThai: 'DA_XEM',
        fileCvUrl: null,
        aiMatchScore: 75,
        ungVien: {
          maUngVien: 'uv-3',
          tenUngVien: 'Lê Hoàng Nam',
          avatarUrl: null,
          cvUrl: null,
          taiKhoan: { email: 'nam@gmail.com', sdt: null },
          hocVans: [],
          kyNangs: [],
        },
        congViec: {
          maCongViec: 'job-expired-date',
          tenCongViec: 'QA Engineer',
          trangThai: 'DA_DUYET',
          ngayHetHan: new Date('2026-12-01T00:00:00.000Z'),
          deletedAt: null,
          maNTD: 'hr-owner',
          nhaTuyenDung: { hoTen: 'Trần Owner', taiKhoan: { email: 'owner@vn.com' } },
        },
        lichPhongVans: [],
      },
    ]);

    const items = await fetchCandidatesForEmployer(
      prisma as unknown as PrismaService,
      'tk-owner',
      'company',
    );

    expect(prisma.donXinViec.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { deletedAt: null, congViec: { nhaTuyenDung: { maCongTy: 'ct-1' } } },
      }),
    );
    expect(items[0]).toMatchObject({
      applicationId: 'don-2',
      isJobActive: false,
      graduationStatus: 'DA_TOT_NGHIEP',
      todayInterview: null,
      isOwnedByCurrentHr: false,
      ownerHrName: 'HR Khác',
    });
    expect(items[1]).toMatchObject({
      applicationId: 'don-3',
      isJobActive: false,
      graduationStatus: 'CHUA_CAP_NHAT',
      educationLabel: null,
    });
  });
});
