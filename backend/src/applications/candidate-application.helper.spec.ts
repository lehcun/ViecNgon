import { BadRequestException } from '@nestjs/common';
import { createPrismaMock } from 'src/test/prisma-mock.util';
import {
  assertCanReapply,
  resolveApplicationCv,
} from './candidate-application.helper';
import {
  respondToInterviewHelper,
  withdrawApplicationHelper,
} from './candidate-application-actions.helper';

describe('CandidateApplicationHelpers', () => {
  it('resolveApplicationCv miễn rào cản 70% với file UPLOAD nhưng chặn file GENERATED khi hồ sơ < 70%', () => {
    const lowCandidate = {
      maUngVien: 'uv-1',
      tenUngVien: 'Nguyễn Văn A',
      chuyenMon: null,
      ngaySinh: null,
      diaChi: null,
      gioiThieuBanThan: null,
      cvUrl: 'https://cdn/gen.pdf',
      taiKhoan: { tenNguoiDung: 'Nguyễn Văn A', sdt: null },
      kinhNghiems: [],
      hocVans: [],
      kyNangs: [],
      chungChis: [],
      ngoaiNgus: [],
      portfolios: [],
      danhSachFileCv: [
        {
          maFileCv: 'cv-upload',
          tenFile: 'my-cv.pdf',
          fileUrl: 'https://cdn/upload.pdf',
          loaiFile: 'UPLOAD',
          ngayTaiLen: new Date(),
        },
        {
          maFileCv: 'cv-gen',
          tenFile: 'gen.pdf',
          fileUrl: 'https://cdn/gen.pdf',
          loaiFile: 'GENERATED',
          ngayTaiLen: new Date(),
        },
      ],
    } as any;

    const uploadRes = resolveApplicationCv(lowCandidate, {
      maCongViec: 'job-1',
      maCvFile: 'cv-upload',
    });
    expect(uploadRes).toEqual({
      finalCvUrl: 'https://cdn/upload.pdf',
      maFileCv: 'cv-upload',
      identityCheckJson: JSON.stringify({
        status: 'UNVERIFIED',
        mismatches: [],
      }),
    });

    expect(() =>
      resolveApplicationCv(lowCandidate, {
        maCongViec: 'job-1',
        maCvFile: 'cv-gen',
      }),
    ).toThrow(BadRequestException);

    expect(() =>
      resolveApplicationCv(lowCandidate, {
        maCongViec: 'job-1',
        maCvFile: 'cv-not-found',
      }),
    ).toThrow(BadRequestException);
  });

  it('assertCanReapply chặn khi đơn đang mở, chặn trong cooldown 30 ngày và cho phép sau 30 ngày', async () => {
    const prisma = createPrismaMock();
    const now = new Date('2026-12-06T00:00:00.000Z');

    prisma.donXinViec.findFirst.mockResolvedValueOnce({
      trangThai: 'PHONG_VAN',
      ngayNop: new Date('2026-11-01T00:00:00.000Z'),
    });
    await expect(
      assertCanReapply(prisma as any, 'uv-1', 'job-1', now),
    ).rejects.toThrow('Bạn đã nộp hồ sơ cho công việc này rồi.');

    prisma.donXinViec.findFirst.mockResolvedValueOnce({
      trangThai: 'BI_LOAI',
      ngayNop: new Date('2026-11-26T00:00:00.000Z'),
      ngayCapNhat: new Date('2026-11-26T00:00:00.000Z'),
    });
    await expect(
      assertCanReapply(prisma as any, 'uv-1', 'job-1', now),
    ).rejects.toThrow('Bạn có thể ứng tuyển lại vị trí này từ ngày');

    prisma.donXinViec.findFirst.mockResolvedValueOnce({
      trangThai: 'BI_LOAI',
      ngayNop: new Date('2026-11-01T00:00:00.000Z'),
      ngayCapNhat: new Date('2026-11-05T00:00:00.000Z'),
    });
    await expect(
      assertCanReapply(prisma as any, 'uv-1', 'job-1', now),
    ).resolves.toBeUndefined();
  });

  it('withdrawApplicationHelper cho phép rút từ CHO_DUYET kèm thông báo HR và chặn từ PHONG_VAN', async () => {
    const prisma = createPrismaMock();
    prisma.ungVien.findUnique.mockResolvedValue({
      maUngVien: 'uv-1',
      tenUngVien: 'Trần Thị B',
      taiKhoan: { tenNguoiDung: 'Trần Thị B' },
    });

    prisma.donXinViec.findFirst.mockResolvedValueOnce({
      maDon: 'don-1',
      trangThai: 'CHO_DUYET',
      congViec: {
        tenCongViec: 'Backend NestJS',
        nhaTuyenDung: { maTaiKhoan: 'hr-tk-1' },
      },
    });
    const res = await withdrawApplicationHelper(
      prisma as any,
      'tk-uv-1',
      'don-1',
      'Đã nhận offer khác',
    );
    expect(res.applicationStatus).toBe('DA_RUT');
    expect(prisma.donXinViec.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { maDon: 'don-1' },
        data: expect.objectContaining({
          trangThai: 'DA_RUT',
          lyDoRut: 'Đã nhận offer khác',
        }),
      }),
    );
    expect(prisma.thongBao.create).toHaveBeenCalledTimes(1);

    prisma.donXinViec.findFirst.mockResolvedValueOnce({
      maDon: 'don-2',
      trangThai: 'PHONG_VAN',
      congViec: {
        tenCongViec: 'Backend NestJS',
        nhaTuyenDung: { maTaiKhoan: 'hr-tk-1' },
      },
    });
    await expect(
      withdrawApplicationHelper(prisma as any, 'tk-uv-1', 'don-2'),
    ).rejects.toThrow(BadRequestException);
  });

  it('respondToInterviewHelper yêu cầu lý do khi từ chối và cập nhật DA_XAC_NHAN khi xác nhận', async () => {
    const prisma = createPrismaMock();
    prisma.ungVien.findUnique.mockResolvedValue({
      maUngVien: 'uv-1',
      tenUngVien: 'Lê Văn C',
      taiKhoan: { tenNguoiDung: 'Lê Văn C' },
    });
    prisma.lichPhongVan.findFirst.mockResolvedValue({
      maLich: 'iv-1',
      maDon: 'don-1',
      thoiGian: new Date(Date.now() + 86_400_000),
      trangThaiLich: 'Đã lên lịch',
      donXinViec: {
        congViec: {
          tenCongViec: 'Fullstack TS',
          nhaTuyenDung: { maTaiKhoan: 'hr-tk-1' },
        },
      },
    });

    await expect(
      respondToInterviewHelper(prisma as any, 'tk-uv-1', 'don-1', 'iv-1', {
        action: 'DECLINE',
      }),
    ).rejects.toThrow('Vui lòng nhập lý do từ chối phỏng vấn');

    const ok = await respondToInterviewHelper(
      prisma as any,
      'tk-uv-1',
      'don-1',
      'iv-1',
      { action: 'CONFIRM' },
    );
    expect(ok.status).toBe('DA_XAC_NHAN');
    expect(prisma.lichPhongVan.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { maLich: 'iv-1' },
        data: expect.objectContaining({ trangThaiLich: 'DA_XAC_NHAN' }),
      }),
    );
    expect(prisma.thongBao.create).toHaveBeenCalledTimes(1);
  });
});
