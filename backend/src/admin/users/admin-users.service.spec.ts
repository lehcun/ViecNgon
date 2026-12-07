import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { PrismaService } from '../../prisma/prisma.service';
import { AdminUsersService } from './admin-users.service';

describe('AdminUsersService', () => {
  let service: AdminUsersService;
  let prismaMock: {
    taiKhoan: {
      findMany: jest.Mock;
      findFirst: jest.Mock;
      findUniqueOrThrow: jest.Mock;
      count: jest.Mock;
      update: jest.Mock;
    };
    nhaTuyenDung: {
      findMany: jest.Mock;
      count: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
    };
    congTy: {
      update: jest.Mock;
    };
    congViec: {
      findMany: jest.Mock;
      updateMany: jest.Mock;
    };
    donXinViec: {
      findMany: jest.Mock;
    };
    lichPhongVan: {
      findMany: jest.Mock;
    };
    muaQuangCao: {
      findMany: jest.Mock;
    };
    passwordResetToken: {
      updateMany: jest.Mock;
    };
    emailVerificationToken: {
      updateMany: jest.Mock;
    };
    thongBao: {
      create: jest.Mock;
    };
    $transaction: jest.Mock;
  };
  let mailerMock: { sendMail: jest.Mock };

  const sampleRow = {
    maTaiKhoan: 'user-1',
    email: 'candidate@viecngon.vn',
    tenNguoiDung: 'Nguyen Van A',
    sdt: '0901234567',
    provider: 'LOCAL',
    vaiTro: 'UNGVIEN',
    trangThai: 'HOATDONG',
    ngayTao: new Date('2026-01-01T00:00:00.000Z'),
    ngayCapNhat: new Date('2026-01-02T00:00:00.000Z'),
    ungVien: { avatarUrl: null },
    nhaTuyenDung: null,
  };

  beforeEach(() => {
    prismaMock = {
      taiKhoan: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        findUniqueOrThrow: jest.fn(),
        count: jest.fn(),
        update: jest.fn(),
      },
      nhaTuyenDung: {
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
        update: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
      congTy: {
        update: jest.fn(),
      },
      congViec: {
        findMany: jest.fn().mockResolvedValue([]),
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
      donXinViec: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      lichPhongVan: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      muaQuangCao: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      passwordResetToken: {
        updateMany: jest.fn(),
      },
      emailVerificationToken: {
        updateMany: jest.fn(),
      },
      thongBao: {
        create: jest.fn(),
      },
      $transaction: jest.fn((cb: (tx: typeof prismaMock) => unknown) =>
        Promise.resolve(cb(prismaMock)),
      ),
    };

    mailerMock = {
      sendMail: jest.fn().mockResolvedValue(undefined),
    };

    service = new AdminUsersService(
      prismaMock as unknown as PrismaService,
      mailerMock as unknown as MailerService,
    );
  });

  it('trả về danh sách phân trang và summary đúng chuẩn 3 trạng thái tiếng Việt', async () => {
    prismaMock.taiKhoan.findMany.mockResolvedValue([sampleRow]);
    prismaMock.taiKhoan.count
      .mockResolvedValueOnce(10) // total (filtered)
      .mockResolvedValueOnce(7) // HOATDONG
      .mockResolvedValueOnce(2) // KHOA
      .mockResolvedValueOnce(1) // CHUAKICHHOAT
      .mockResolvedValueOnce(1) // ADMIN
      .mockResolvedValueOnce(6) // UNGVIEN
      .mockResolvedValueOnce(3); // NHATUYENDUNG

    const res = await service.findAll({ page: 1, limit: 12, q: 'candidate' });

    expect(res.items).toHaveLength(1);
    expect(res.items[0].trangThai).toBe('HOATDONG');
    expect(res.summary).toEqual({
      total: 10,
      active: 7,
      locked: 2,
      unactivated: 1,
      admins: 1,
      candidates: 6,
      recruiters: 3,
    });
  });

  it('ném NotFoundException khi xem chi tiết tài khoản không tồn tại', async () => {
    prismaMock.taiKhoan.findFirst.mockResolvedValue(null);

    await expect(service.findOne('missing-id')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('chặn Admin tự khóa chính tài khoản của mình', async () => {
    await expect(
      service.updateStatus(
        'admin-1',
        { trangThai: 'KHOA', reason: 'test' },
        'admin-1',
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('chặn khóa tài khoản ADMIN hoạt động cuối cùng', async () => {
    prismaMock.taiKhoan.findFirst.mockResolvedValue({
      maTaiKhoan: 'admin-2',
      email: 'last-admin@viecngon.vn',
      tenNguoiDung: 'Last Admin',
      vaiTro: 'ADMIN',
      trangThai: 'HOATDONG',
    });
    prismaMock.taiKhoan.count.mockResolvedValue(1);

    await expect(
      service.updateStatus('admin-2', { trangThai: 'KHOA' }, 'admin-1'),
    ).rejects.toThrow(BadRequestException);
  });

  it('khóa tài khoản vi phạm: cập nhật KHOA, vô hiệu hóa token reset và ghi ThongBao', async () => {
    prismaMock.taiKhoan.findFirst.mockResolvedValue({
      maTaiKhoan: 'user-1',
      email: 'candidate@viecngon.vn',
      tenNguoiDung: 'Nguyen Van A',
      vaiTro: 'UNGVIEN',
      trangThai: 'HOATDONG',
    });
    prismaMock.taiKhoan.update.mockResolvedValue({
      ...sampleRow,
      trangThai: 'KHOA',
    });

    const result = await service.updateStatus(
      'user-1',
      { trangThai: 'KHOA', reason: 'Spam tin tuyển dụng giả mạo' },
      'admin-1',
    );

    expect(result.user.trangThai).toBe('KHOA');
    expect(prismaMock.passwordResetToken.updateMany).toHaveBeenCalledTimes(1);
    const thongBaoCall = prismaMock.thongBao.create.mock.calls[0] as [
      { data: { maTaiKhoan: string; trangThai: string } },
    ];
    expect(thongBaoCall[0].data.maTaiKhoan).toBe('user-1');
    expect(thongBaoCall[0].data.trangThai).toBe('CHUA_DOC');
  });

  it('kích hoạt tài khoản từ CHUAKICHHOAT sang HOATDONG', async () => {
    prismaMock.taiKhoan.findFirst.mockResolvedValue({
      maTaiKhoan: 'user-2',
      email: 'new@viecngon.vn',
      tenNguoiDung: 'New User',
      vaiTro: 'UNGVIEN',
      trangThai: 'CHUAKICHHOAT',
    });
    prismaMock.taiKhoan.update.mockResolvedValue({
      ...sampleRow,
      maTaiKhoan: 'user-2',
      email: 'new@viecngon.vn',
      trangThai: 'HOATDONG',
    });

    const result = await service.updateStatus(
      'user-2',
      { trangThai: 'HOATDONG' },
      'admin-1',
    );

    expect(result.user.trangThai).toBe('HOATDONG');
    expect(prismaMock.passwordResetToken.updateMany).not.toHaveBeenCalled();
  });

  it('chặn Admin tự thay đổi chức vụ của chính mình', async () => {
    await expect(
      service.updateRole(
        'admin-1',
        { vaiTroTrongCongTy: 'RECRUITER' },
        'admin-1',
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('chặn đổi chức vụ cho tài khoản Ứng viên (không phải Nhà tuyển dụng)', async () => {
    prismaMock.taiKhoan.findFirst.mockResolvedValue({
      maTaiKhoan: 'user-1',
      email: 'candidate@viecngon.vn',
      vaiTro: 'UNGVIEN',
      trangThai: 'HOATDONG',
      nhaTuyenDung: null,
    });

    await expect(
      service.updateRole('user-1', { vaiTroTrongCongTy: 'OWNER' }, 'admin-1'),
    ).rejects.toThrow(BadRequestException);
  });

  it('đổi chức vụ Nhà tuyển dụng từ RECRUITER lên OWNER thành công', async () => {
    prismaMock.taiKhoan.findFirst.mockResolvedValue({
      maTaiKhoan: 'hr-1',
      email: 'hr@fpt.com',
      vaiTro: 'NHATUYENDUNG',
      trangThai: 'HOATDONG',
      nhaTuyenDung: {
        maNTD: 'ntd-1',
        vaiTroTrongCongTy: 'RECRUITER',
        congTy: { tenCongTy: 'FPT Software' },
      },
    });
    prismaMock.nhaTuyenDung.update.mockResolvedValue({});
    prismaMock.taiKhoan.findUniqueOrThrow.mockResolvedValue({
      ...sampleRow,
      maTaiKhoan: 'hr-1',
      email: 'hr@fpt.com',
      vaiTro: 'NHATUYENDUNG',
      nhaTuyenDung: {
        vaiTroTrongCongTy: 'OWNER',
        congTy: {
          tenCongTy: 'FPT Software',
          slug: 'fpt-software',
          logoUrl: null,
        },
      },
    });

    const result = await service.updateRole(
      'hr-1',
      { vaiTroTrongCongTy: 'OWNER' },
      'admin-1',
    );

    expect(result.user.vaiTro).toBe('NHATUYENDUNG');
    expect(result.user.companyRole).toBe('OWNER');
    expect(prismaMock.nhaTuyenDung.update).toHaveBeenCalledWith({
      where: { maNTD: 'ntd-1' },
      data: { vaiTroTrongCongTy: 'OWNER' },
    });
    expect(prismaMock.thongBao.create).toHaveBeenCalledTimes(1);
  });

  it('chặn Admin tự xóa chính tài khoản của mình', async () => {
    await expect(
      service.softDelete('admin-1', { reason: 'test' }, 'admin-1'),
    ).rejects.toThrow(BadRequestException);
  });

  it('xóa mềm tài khoản vi phạm: đặt deletedAt, chuyển KHOA và vô hiệu hóa token reset', async () => {
    prismaMock.taiKhoan.findFirst.mockResolvedValue({
      maTaiKhoan: 'user-1',
      email: 'candidate@viecngon.vn',
      vaiTro: 'UNGVIEN',
      trangThai: 'HOATDONG',
    });
    prismaMock.taiKhoan.update.mockResolvedValue({});

    const result = await service.softDelete(
      'user-1',
      { reason: 'Tài khoản giả mạo' },
      'admin-1',
    );

    expect(result.deletedId).toBe('user-1');
    const updateCall = prismaMock.taiKhoan.update.mock.calls[0] as [
      {
        where: { maTaiKhoan: string };
        data: { trangThai: string; deletedAt: Date };
      },
    ];
    expect(updateCall[0].where.maTaiKhoan).toBe('user-1');
    expect(updateCall[0].data.trangThai).toBe('KHOA');
    expect(updateCall[0].data.deletedAt).toBeInstanceOf(Date);
    expect(prismaMock.passwordResetToken.updateMany).toHaveBeenCalledTimes(1);
    expect(prismaMock.thongBao.create).toHaveBeenCalledTimes(1);
  });

  it('chặn xóa HR (ConflictException 409) khi có tin đang mở, đơn chờ, lịch phỏng vấn, chiến dịch và là Owner duy nhất', async () => {
    prismaMock.taiKhoan.findFirst.mockResolvedValue({
      maTaiKhoan: 'hr-owner-1',
      email: 'owner@fpt.com',
      vaiTro: 'NHATUYENDUNG',
      trangThai: 'HOATDONG',
      ungVien: null,
      nhaTuyenDung: {
        maNTD: 'ntd-1',
        maCongTy: 'ct-1',
        vaiTroTrongCongTy: 'OWNER',
      },
    });
    prismaMock.congViec.findMany.mockResolvedValue([
      {
        trangThai: 'DANG_TUYEN',
        ngayHetHan: new Date(Date.now() + 86_400_000),
      },
      { trangThai: 'DA_DUYET', ngayHetHan: null },
    ]);
    prismaMock.donXinViec.findMany.mockResolvedValue([
      { trangThai: 'PHONG_VAN' },
    ]);
    prismaMock.lichPhongVan.findMany.mockResolvedValue([
      { trangThaiLich: 'Đã lên lịch' },
    ]);
    prismaMock.muaQuangCao.findMany.mockResolvedValue([
      {
        trangThai: 'DANG_CHAY',
        ngayKetThuc: new Date(Date.now() + 86_400_000),
        thanhToans: [],
      },
    ]);
    prismaMock.nhaTuyenDung.findMany.mockResolvedValue([
      { vaiTroTrongCongTy: 'RECRUITER' },
    ]);

    const check = await service.checkDeleteConstraints('hr-owner-1', 'admin-1');
    expect(check.canDelete).toBe(false);
    expect(check.suggestLock).toBe(true);
    expect(check.blockers.map((b) => b.code)).toEqual([
      'HR_ACTIVE_JOBS',
      'HR_PENDING_APPLICATIONS',
      'HR_UPCOMING_INTERVIEWS',
      'HR_ACTIVE_CAMPAIGNS_OR_PAYMENTS',
      'HR_SOLE_COMPANY_OWNER',
    ]);
    expect(check.blockers[0].count).toBe(2);

    await expect(
      service.softDelete('hr-owner-1', { reason: 'Test' }, 'admin-1'),
    ).rejects.toThrow(ConflictException);
    expect(prismaMock.taiKhoan.update).not.toHaveBeenCalled();
  });

  it('chặn xóa Ứng viên (ConflictException 409) khi có đơn đang xử lý, trúng tuyển hoặc lịch phỏng vấn', async () => {
    prismaMock.taiKhoan.findFirst.mockResolvedValue({
      maTaiKhoan: 'uv-1',
      email: 'uv@viecngon.vn',
      vaiTro: 'UNGVIEN',
      trangThai: 'HOATDONG',
      ungVien: { maUngVien: 'uv-profile-1' },
      nhaTuyenDung: null,
    });
    prismaMock.donXinViec.findMany.mockResolvedValue([
      { trangThai: 'DUOC_NHAN' },
      { trangThai: 'DA_XEM' },
    ]);
    prismaMock.lichPhongVan.findMany.mockResolvedValue([
      { trangThaiLich: 'Đã lên lịch' },
    ]);

    const check = await service.checkDeleteConstraints('uv-1', 'admin-1');
    expect(check.canDelete).toBe(false);
    expect(check.blockers.map((b) => b.code)).toEqual([
      'CANDIDATE_EMPLOYED_OR_PENDING_RESIGN',
      'CANDIDATE_ACTIVE_APPLICATIONS',
      'CANDIDATE_UPCOMING_INTERVIEWS',
    ]);

    await expect(
      service.softDelete('uv-1', { reason: 'Test' }, 'admin-1'),
    ).rejects.toThrow(ConflictException);
  });

  it('cho phép xóa HR khi chỉ có tin đã đóng và đơn đã kết thúc', async () => {
    prismaMock.taiKhoan.findFirst.mockResolvedValue({
      maTaiKhoan: 'hr-clean',
      email: 'hr-clean@fpt.com',
      vaiTro: 'NHATUYENDUNG',
      trangThai: 'HOATDONG',
      ungVien: null,
      nhaTuyenDung: {
        maNTD: 'ntd-clean',
        maCongTy: 'ct-1',
        vaiTroTrongCongTy: 'RECRUITER',
      },
    });
    prismaMock.congViec.findMany.mockResolvedValue([
      { trangThai: 'DA_DONG', ngayHetHan: null },
    ]);
    prismaMock.donXinViec.findMany.mockResolvedValue([
      { trangThai: 'TU_CHOI' },
      { trangThai: 'DA_NGHI_VIEC' },
    ]);
    prismaMock.taiKhoan.update.mockResolvedValue({});

    const check = await service.checkDeleteConstraints('hr-clean', 'admin-1');
    expect(check.canDelete).toBe(true);
    expect(check.blockers).toEqual([]);

    const deleted = await service.softDelete(
      'hr-clean',
      { reason: 'Nghỉ việc' },
      'admin-1',
    );
    expect(deleted.deletedId).toBe('hr-clean');
  });

  it('chặn hạ quyền Owner duy nhất đang hoạt động của doanh nghiệp xuống RECRUITER', async () => {
    prismaMock.taiKhoan.findFirst.mockResolvedValue({
      maTaiKhoan: 'hr-owner-only',
      email: 'owner@viecngon.vn',
      vaiTro: 'NHATUYENDUNG',
      trangThai: 'HOATDONG',
      nhaTuyenDung: {
        maNTD: 'ntd-owner-1',
        maCongTy: 'ct-1',
        vaiTroTrongCongTy: 'OWNER',
        congTy: { tenCongTy: 'ViecNgon Corp' },
      },
    });
    prismaMock.nhaTuyenDung.count.mockResolvedValue(0);

    await expect(
      service.updateRole(
        'hr-owner-only',
        { vaiTroTrongCongTy: 'RECRUITER' },
        'admin-1',
      ),
    ).rejects.toThrow(BadRequestException);
    expect(prismaMock.nhaTuyenDung.update).not.toHaveBeenCalled();
  });

  it('khóa tài khoản HR tự động ẩn các tin đang tuyển và ghi rõ số lượng vào thông báo', async () => {
    prismaMock.taiKhoan.findFirst.mockResolvedValue({
      maTaiKhoan: 'hr-active-1',
      email: 'hr@viecngon.vn',
      tenNguoiDung: 'HR Vi Pham',
      vaiTro: 'NHATUYENDUNG',
      trangThai: 'HOATDONG',
      nhaTuyenDung: { maNTD: 'ntd-1' },
    });
    prismaMock.taiKhoan.update.mockResolvedValue({
      ...sampleRow,
      maTaiKhoan: 'hr-active-1',
      email: 'hr@viecngon.vn',
      vaiTro: 'NHATUYENDUNG',
      trangThai: 'KHOA',
    });
    prismaMock.congViec.updateMany.mockResolvedValue({ count: 3 });

    const res = await service.updateStatus(
      'hr-active-1',
      { trangThai: 'KHOA', reason: 'Vi phạm chính sách' },
      'admin-1',
    );

    expect(prismaMock.congViec.updateMany).toHaveBeenCalledTimes(1);
    const hideJobsCall = prismaMock.congViec.updateMany.mock.calls[0] as [
      {
        where: { maNTD: string; deletedAt: null };
        data: { trangThai: string };
      },
    ];
    expect(hideJobsCall[0].where.maNTD).toBe('ntd-1');
    expect(hideJobsCall[0].data.trangThai).toBe('DA_AN');
    expect(res.message).toContain('tự động ẩn 3 tin tuyển dụng');
    const thongBaoCall = prismaMock.thongBao.create.mock.calls[0] as [
      { data: { noiDung: string } },
    ];
    expect(thongBaoCall[0].data.noiDung).toContain('3 tin tuyển dụng');
  });

  it('duyệt và từ chối KYB doanh nghiệp cập nhật đúng CongTy và TaiKhoan', async () => {
    prismaMock.taiKhoan.findFirst.mockResolvedValue({
      maTaiKhoan: 'hr-pending-1',
      email: 'owner@acme.vn',
      tenNguoiDung: 'Owner Acme',
      vaiTro: 'NHATUYENDUNG',
      nhaTuyenDung: {
        maNTD: 'ntd-1',
        maCongTy: 'ct-1',
        congTy: { maCongTy: 'ct-1', tenCongTy: 'Acme VN' },
      },
    });
    prismaMock.taiKhoan.update.mockResolvedValue({
      ...sampleRow,
      maTaiKhoan: 'hr-pending-1',
      email: 'owner@acme.vn',
      vaiTro: 'NHATUYENDUNG',
      trangThai: 'HOATDONG',
    });

    await service.moderateKyb('hr-pending-1', { action: 'APPROVE' }, 'admin-1');
    expect(prismaMock.congTy.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { maCongTy: 'ct-1' },
        data: expect.objectContaining({
          trangThaiXacThuc: 'DA_XAC_THUC',
          lyDoTuChoiKyb: null,
        }),
      }),
    );

    await expect(
      service.moderateKyb('hr-pending-1', { action: 'REJECT', reason: '  ' }, 'admin-1'),
    ).rejects.toThrow(BadRequestException);

    prismaMock.taiKhoan.update.mockResolvedValue({
      ...sampleRow,
      maTaiKhoan: 'hr-pending-1',
      email: 'owner@acme.vn',
      vaiTro: 'NHATUYENDUNG',
      trangThai: 'CHUAKICHHOAT',
    });
    await service.moderateKyb(
      'hr-pending-1',
      { action: 'REJECT', reason: 'Ảnh GPKD bị mờ' },
      'admin-1',
    );
    expect(prismaMock.congTy.update).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: { maCongTy: 'ct-1' },
        data: expect.objectContaining({
          trangThaiXacThuc: 'TU_CHOI',
          lyDoTuChoiKyb: 'Ảnh GPKD bị mờ',
        }),
      }),
    );
  });
});
