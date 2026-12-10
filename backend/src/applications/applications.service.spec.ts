import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { Test, TestingModule } from '@nestjs/testing';
import { AiMatchService } from 'src/ai/ai-match.service';
import { AuditLogService } from 'src/audit/audit-log.service';
import { GoogleCalendarService } from 'src/calender/google-calendar.service';
import * as sanitizeHtmlUtil from 'src/common/utils/sanitize-html.util';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock } from 'src/test/prisma-mock.util';
import { ApplicationsService } from './applications.service';

describe('ApplicationsService', () => {
  let service: ApplicationsService;
  let prisma: ReturnType<typeof createPrismaMock>;
  let mailerService: { sendMail: jest.Mock };
  let auditLog: { record: jest.Mock };
  let googleCalendarService: { createInterviewEvent: jest.Mock };

  beforeEach(async () => {
    prisma = createPrismaMock();
    mailerService = { sendMail: jest.fn().mockResolvedValue(undefined) };
    auditLog = { record: jest.fn() };
    googleCalendarService = {
      createInterviewEvent: jest.fn().mockResolvedValue({
        hangoutLink: 'https://meet.google.com/abc-defg-hij',
        calendarSynced: true,
      }),
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ApplicationsService,
        { provide: PrismaService, useValue: prisma },
        { provide: MailerService, useValue: mailerService },
        {
          provide: GoogleCalendarService,
          useValue: googleCalendarService,
        },
        {
          provide: AiMatchService,
          useValue: { triggerBackgroundAnalysis: jest.fn() },
        },
        { provide: AuditLogService, useValue: auditLog },
      ],
    }).compile();

    service = module.get<ApplicationsService>(ApplicationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('chặn nộp đơn bằng CV hệ thống khi hồ sơ dưới 70%, chặn thiếu maCvFile và cho phép dùng PDF tải lên', async () => {
    const lowCompletionCandidate = {
      maUngVien: 'uv-1',
      tenUngVien: 'Nguyễn A',
      chuyenMon: null,
      ngaySinh: null,
      diaChi: null,
      gioiThieuBanThan: null,
      maFileCvMacDinh: 'cv-1',
      cvUrl: 'https://cdn/system-cv.pdf',
      taiKhoan: { tenNguoiDung: 'Nguyễn A', sdt: '0901234567' },
      kinhNghiems: [],
      hocVans: [],
      kyNangs: [],
      danhSachFileCv: [
        {
          maFileCv: 'cv-1',
          tenFile: 'system-cv.pdf',
          fileUrl: 'https://cdn/system-cv.pdf',
          loaiFile: 'GENERATED',
          ngayTaiLen: new Date('2026-12-01'),
        },
        {
          maFileCv: 'cv-upload-1',
          tenFile: 'my-upload.pdf',
          fileUrl: 'https://cdn/my-upload.pdf',
          loaiFile: 'UPLOAD',
          ngayTaiLen: new Date('2026-12-02'),
        },
      ],
    };

    prisma.ungVien.findUnique.mockResolvedValue(lowCompletionCandidate);
    prisma.congViec.findUnique.mockResolvedValue({
      maCongViec: 'job-1',
      tenCongViec: 'Frontend React',
      trangThai: 'DA_DUYET',
      deletedAt: null,
      ngayHetHan: null,
      nhaTuyenDung: {
        maTaiKhoan: 'hr-tk-1',
        maCongTy: 'ct-1',
        hoTen: 'HR Test',
        taiKhoan: { email: 'hr@corp.vn', tenNguoiDung: 'HR Test' },
      },
    });
    prisma.donXinViec.findFirst.mockResolvedValue(null);
    prisma.donXinViec.findMany.mockResolvedValue([]);

    await expect(
      service.createApplication(
        {
          maCongViec: 'job-1',
          maCvFile: 'cv-1',
        },
        'tk-1',
      ),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.createApplication(
        {
          maCongViec: 'job-1',
          maCvFile: '',
        },
        'tk-1',
      ),
    ).rejects.toThrow(BadRequestException);

    prisma.donXinViec.create.mockResolvedValue({
      maDon: 'don-upload',
      fileCvUrl: 'https://cdn/my-upload.pdf',
    });

    const uploadRes = await service.createApplication(
      {
        maCongViec: 'job-1',
        maCvFile: 'cv-upload-1',
      },
      'tk-1',
    );
    expect(uploadRes.data.maDon).toBe('don-upload');
  });

  it('cho phép nộp đơn bằng CV hệ thống khi hồ sơ đạt >= 70%', async () => {
    prisma.ungVien.findUnique.mockResolvedValue({
      maUngVien: 'uv-1',
      tenUngVien: 'Nguyễn A',
      chuyenMon: 'Backend Developer',
      ngaySinh: new Date('1998-01-01'),
      diaChi: 'Đà Nẵng',
      gioiThieuBanThan: '<p>Backend NodeJS và NestJS nhiều kinh nghiệm.</p>',
      maFileCvMacDinh: 'cv-1',
      cvUrl: 'https://cdn/system-cv.pdf',
      taiKhoan: { tenNguoiDung: 'Nguyễn A', sdt: '0901234567' },
      kinhNghiems: [{ maKinhNghiem: 'kn-1' }, { maKinhNghiem: 'kn-2' }],
      hocVans: [{ maHocVan: 'hv-1' }],
      portfolios: [{ maPortfolio: 'p-1' }],
      kyNangs: [{ maKyNang: 's-1' }, { maKyNang: 's-2' }],
      chungChis: [],
      danhSachFileCv: [
        {
          maFileCv: 'cv-1',
          tenFile: 'system-cv.pdf',
          fileUrl: 'https://cdn/system-cv.pdf',
          loaiFile: 'GENERATED',
          ngayTaiLen: new Date('2026-12-01'),
        },
      ],
    });
    prisma.congViec.findUnique.mockResolvedValue({
      maCongViec: 'job-1',
      tenCongViec: 'Frontend React',
      trangThai: 'DA_DUYET',
      deletedAt: null,
      ngayHetHan: null,
      nhaTuyenDung: {
        maTaiKhoan: 'hr-tk-1',
        maCongTy: 'ct-1',
        hoTen: 'HR Test',
        taiKhoan: { email: 'hr@corp.vn', tenNguoiDung: 'HR Test' },
      },
    });
    prisma.donXinViec.findFirst.mockResolvedValue(null);
    prisma.donXinViec.findMany.mockResolvedValue([]);
    prisma.donXinViec.create.mockResolvedValue({
      maDon: 'don-sys',
      fileCvUrl: 'https://cdn/system-cv.pdf',
    });

    const res = await service.createApplication(
      {
        maCongViec: 'job-1',
        maCvFile: 'cv-1',
      },
      'tk-1',
    );
    expect(res.data.maDon).toBe('don-sys');
    expect(prisma.thongBao.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          maTaiKhoan: 'hr-tk-1',
          duongDan: '/applications/don-sys',
        }),
      }),
    );
  });

  it('chặn ứng tuyển vào tin nháp/chưa duyệt hoặc đã xóa mềm', async () => {
    prisma.ungVien.findUnique.mockResolvedValue({
      maUngVien: 'uv-1',
      tenUngVien: 'Nguyễn A',
      taiKhoan: { tenNguoiDung: 'Nguyễn A', sdt: '0901234567' },
    });
    prisma.congViec.findUnique.mockResolvedValue({
      maCongViec: 'job-draft',
      trangThai: 'NHAP',
      deletedAt: null,
      ngayHetHan: null,
      nhaTuyenDung: { maTaiKhoan: 'hr-tk-1', taiKhoan: null },
    });

    await expect(
      service.createApplication(
        {
          maCongViec: 'job-draft',
          maCvFile: 'cv-upload-1',
        },
        'tk-1',
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('chặn nộp đơn sang vị trí khác cùng công ty khi đã có đơn đang xử lý hoặc vừa trúng tuyển trong 90 ngày', async () => {
    prisma.ungVien.findUnique.mockResolvedValue({
      maUngVien: 'uv-1',
      tenUngVien: 'Nguyễn A',
      taiKhoan: { tenNguoiDung: 'Nguyễn A', sdt: '0901234567' },
      danhSachFileCv: [
        {
          maFileCv: 'cv-upload-1',
          tenFile: 'my-upload.pdf',
          fileUrl: 'https://cdn/my-upload.pdf',
          loaiFile: 'UPLOAD',
          ngayTaiLen: new Date('2026-12-02'),
        },
      ],
    });
    prisma.congViec.findUnique.mockResolvedValue({
      maCongViec: 'job-b',
      tenCongViec: 'Frontend React',
      trangThai: 'DA_DUYET',
      deletedAt: null,
      ngayHetHan: null,
      nhaTuyenDung: {
        maTaiKhoan: 'hr-tk-2',
        maCongTy: 'ct-1',
        hoTen: 'HR 2',
        taiKhoan: { email: 'hr2@corp.vn', tenNguoiDung: 'HR 2' },
      },
    });
    prisma.donXinViec.findFirst.mockResolvedValue(null);
    prisma.donXinViec.findMany.mockResolvedValueOnce([
      {
        maDon: 'don-a',
        maCongViec: 'job-a',
        trangThai: 'DANG_XEM_XET',
        ngayNop: new Date('2026-12-01'),
        ngayCapNhat: new Date('2026-12-02'),
        congViec: { tenCongViec: 'Backend NestJS', slug: 'backend-nestjs' },
      },
    ]);

    await expect(
      service.createApplication(
        { maCongViec: 'job-b', maCvFile: 'cv-upload-1' },
        'tk-1',
      ),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.donXinViec.create).not.toHaveBeenCalled();

    prisma.donXinViec.findMany.mockResolvedValueOnce([
      {
        maDon: 'don-hired',
        maCongViec: 'job-c',
        trangThai: 'DUOC_NHAN',
        ngayNop: new Date(),
        ngayCapNhat: new Date(),
        congViec: { tenCongViec: 'QA Lead', slug: 'qa-lead' },
      },
    ]);

    await expect(
      service.createApplication(
        { maCongViec: 'job-b', maCvFile: 'cv-upload-1' },
        'tk-1',
      ),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.donXinViec.create).not.toHaveBeenCalled();

    prisma.donXinViec.findMany.mockResolvedValueOnce([
      {
        maDon: 'don-rejected',
        maCongViec: 'job-d',
        trangThai: 'BI_LOAI',
        ngayNop: new Date(),
        ngayCapNhat: new Date(),
        congViec: { tenCongViec: 'Backend Dev', slug: 'backend-dev' },
      },
    ]);

    await expect(
      service.createApplication(
        { maCongViec: 'job-b', maCvFile: 'cv-upload-1' },
        'tk-1',
      ),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.donXinViec.create).not.toHaveBeenCalled();
  });

  describe('updateApplicationStatus', () => {
    const buildApp = (trangThai: string) => ({
      maDon: 'don-1',
      trangThai,
      congViec: {
        tenCongViec: 'Senior NestJS Developer',
        nhaTuyenDung: {
          maTaiKhoan: 'hr-tk-1',
          congTy: { tenCongTy: 'ViecNgon Corp' },
        },
      },
      ungVien: {
        tenUngVien: 'Nguyễn Văn A',
        maTaiKhoan: 'uv-tk-1',
        taiKhoan: { email: 'uv@example.com' },
      },
    });

    it('chuyển CHO_DUYET -> DANG_XEM_XET tạo thông báo web và không gửi email', async () => {
      prisma.donXinViec.findUnique.mockResolvedValue(buildApp('CHO_DUYET'));
      prisma.donXinViec.update.mockResolvedValue({
        maDon: 'don-1',
        trangThai: 'DANG_XEM_XET',
      });

      const res = await service.updateApplicationStatus(
        'don-1',
        { status: 'DANG_XEM_XET' },
        'hr-tk-1',
      );

      expect(res).toEqual({
        maDon: 'don-1',
        trangThai: 'DANG_XEM_XET',
        emailSent: false,
      });
      expect(prisma.thongBao.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          maTaiKhoan: 'uv-tk-1',
          trangThai: 'CHUA_DOC',
          duongDan: '/my-jobs/applied?applicationId=don-1',
        }),
      });
      expect(mailerService.sendMail).not.toHaveBeenCalled();
    });

    it('chặn chuyển thẳng CHO_DUYET -> DUOC_NHAN khi chưa qua vòng phỏng vấn', async () => {
      prisma.donXinViec.findUnique.mockResolvedValue(buildApp('CHO_DUYET'));

      await expect(
        service.updateApplicationStatus(
          'don-1',
          { status: 'DUOC_NHAN' },
          'hr-tk-1',
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('chuyển PHONG_VAN -> DUOC_NHAN tạo thông báo và gửi email chúc mừng', async () => {
      prisma.donXinViec.findUnique.mockResolvedValue(buildApp('PHONG_VAN'));
      prisma.donXinViec.update.mockResolvedValue({
        maDon: 'don-1',
        trangThai: 'DUOC_NHAN',
      });

      const res = await service.updateApplicationStatus(
        'don-1',
        {
          status: 'DUOC_NHAN',
          sendEmail: true,
          emailSubject: 'Offer Letter',
          emailContent: 'Chúc mừng bạn',
        },
        'hr-tk-1',
      );

      expect(res.trangThai).toBe('DUOC_NHAN');
      expect(res.emailSent).toBe(true);
      expect(prisma.thongBao.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          maTaiKhoan: 'uv-tk-1',
          duongDan: '/my-jobs/applied?applicationId=don-1',
        }),
      });
      expect(mailerService.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'uv@example.com',
          subject: 'Offer Letter',
        }),
      );
    });

    it('chặn đổi trạng thái khi hồ sơ đã chốt kết quả DUOC_NHAN', async () => {
      prisma.donXinViec.findUnique.mockResolvedValue(buildApp('DUOC_NHAN'));

      await expect(
        service.updateApplicationStatus(
          'don-1',
          { status: 'BI_LOAI' },
          'hr-tk-1',
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('chặn HR không sở hữu tin tuyển dụng cập nhật đơn', async () => {
      prisma.donXinViec.findUnique.mockResolvedValue(buildApp('CHO_DUYET'));

      await expect(
        service.updateApplicationStatus(
          'don-1',
          { status: 'DANG_XEM_XET' },
          'other-hr',
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('trả về emailSent=false và cảnh báo nếu gửi SMTP lỗi khi chuyển BI_LOAI', async () => {
      prisma.donXinViec.findUnique.mockResolvedValue(buildApp('PHONG_VAN'));
      prisma.donXinViec.update.mockResolvedValue({
        maDon: 'don-1',
        trangThai: 'BI_LOAI',
      });
      mailerService.sendMail.mockRejectedValue(new Error('SMTP timeout'));

      const res = await service.updateApplicationStatus(
        'don-1',
        { status: 'BI_LOAI', sendEmail: true },
        'hr-tk-1',
      );

      expect(res.trangThai).toBe('BI_LOAI');
      expect(res.emailSent).toBe(false);
      expect(res.emailWarning).toBeTruthy();
    });
  });

  describe('multi-HR scope isolation', () => {
    it('getCandidatesForEmployer ép RECRUITER chỉ lọc theo maNTD dù truyền scope=company, còn OWNER xem được toàn công ty', async () => {
      prisma.nhaTuyenDung.findUnique.mockResolvedValue({
        maNTD: 'hr-1',
        maTaiKhoan: 'tk-1',
        maCongTy: 'ct-1',
        hoTen: 'HR Một',
        vaiTroTrongCongTy: 'RECRUITER',
      });
      prisma.donXinViec.findMany.mockResolvedValue([]);

      await service.getCandidatesForEmployer('tk-1', 'company');

      expect(prisma.donXinViec.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { deletedAt: null, congViec: { maNTD: 'hr-1' } },
        }),
      );

      prisma.nhaTuyenDung.findUnique.mockResolvedValue({
        maNTD: 'hr-owner',
        maTaiKhoan: 'tk-owner',
        maCongTy: 'ct-1',
        hoTen: 'HR Owner',
        vaiTroTrongCongTy: 'OWNER',
      });

      await service.getCandidatesForEmployer('tk-owner', 'company');

      expect(prisma.donXinViec.findMany).toHaveBeenLastCalledWith(
        expect.objectContaining({
          where: {
            deletedAt: null,
            congViec: { nhaTuyenDung: { maCongTy: 'ct-1' } },
          },
        }),
      );
    });

    it('getApplicationDetail chặn RECRUITER xem hồ sơ của HR khác cùng công ty nhưng cho phép OWNER xem chế độ chỉ đọc', async () => {
      const memberApp = {
        maDon: 'don-2',
        ngayNop: new Date('2026-12-01T00:00:00Z'),
        trangThai: 'CHO_DUYET',
        chiTiet: 'Cover letter',
        fileCvUrl: 'https://cdn/cv.pdf',
        congViec: {
          maCongViec: 'job-2',
          tenCongViec: 'Backend NestJS',
          maNTD: 'hr-2',
          nhaTuyenDung: {
            maCongTy: 'ct-1',
            hoTen: 'HR Hai',
            taiKhoan: { email: 'hr2@corp.vn' },
            congTy: { tenCongTy: 'ViecNgon Corp' },
          },
        },
        ungVien: {
          maUngVien: 'uv-2',
          tenUngVien: 'Trần B',
          avatarUrl: null,
          chuyenMon: 'Backend',
          gioiThieuBanThan: null,
          cvUrl: 'https://cdn/cv.pdf',
          diaChi: 'HN',
          taiKhoan: { email: 'b@example.com', sdt: '0900000000' },
          kyNangs: [],
          kinhNghiems: [],
          hocVans: [],
        },
      };

      prisma.donXinViec.findUnique.mockResolvedValue(memberApp);
      prisma.nhaTuyenDung.findUnique.mockResolvedValue({
        maNTD: 'hr-1',
        maTaiKhoan: 'tk-1',
        maCongTy: 'ct-1',
        hoTen: 'HR Một',
        vaiTroTrongCongTy: 'RECRUITER',
      });

      await expect(
        service.getApplicationDetail('don-2', 'tk-1'),
      ).rejects.toThrow(ForbiddenException);

      prisma.nhaTuyenDung.findUnique.mockResolvedValue({
        maNTD: 'hr-owner',
        maTaiKhoan: 'tk-owner',
        maCongTy: 'ct-1',
        hoTen: 'HR Owner',
        vaiTroTrongCongTy: 'OWNER',
      });

      const detail = await service.getApplicationDetail('don-2', 'tk-owner');
      expect(detail.ownerHrId).toBe('hr-2');
      expect(detail.ownerHrName).toBe('HR Hai');
      expect(detail.isOwnedByCurrentHr).toBe(false);
    });
  });

  describe('security & data integrity fixes', () => {
    it('chặn nộp đơn vào công ty đã bị đình chỉ hoạt động', async () => {
      prisma.ungVien.findUnique.mockResolvedValue({
        maUngVien: 'uv-1',
        tenUngVien: 'Nguyễn A',
        taiKhoan: { tenNguoiDung: 'Nguyễn A', sdt: '0901234567' },
        danhSachFileCv: [
          {
            maFileCv: 'cv-1',
            tenFile: 'cv.pdf',
            fileUrl: 'https://cdn/cv.pdf',
            loaiFile: 'UPLOAD',
            ngayTaiLen: new Date(),
          },
        ],
      });
      prisma.congViec.findUnique.mockResolvedValue({
        maCongViec: 'job-susp',
        tenCongViec: 'NodeJS',
        trangThai: 'DA_DUYET',
        deletedAt: null,
        ngayHetHan: null,
        nhaTuyenDung: {
          maTaiKhoan: 'hr-1',
          maCongTy: 'ct-susp',
          congTy: { deletedAt: null, trangThaiXacThuc: 'BI_DINH_CHI' },
        },
      });

      await expect(
        service.createApplication(
          { maCongViec: 'job-susp', maCvFile: 'cv-1' } as any,
          'tk-uv-1',
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('từ chối đơn đã xóa mềm ở updateApplicationStatus và sendEmailToCandidate', async () => {
      prisma.donXinViec.findUnique.mockResolvedValue({
        maDon: 'don-del',
        deletedAt: new Date(),
      });

      await expect(
        service.updateApplicationStatus(
          'don-del',
          { status: 'DANG_XEM_XET' },
          'tk-hr',
        ),
      ).rejects.toThrow(NotFoundException);

      await expect(
        service.sendEmailToCandidate('don-del', 'Hi', '<p>Test</p>', 'tk-hr'),
      ).rejects.toThrow(NotFoundException);
    });

    it('sendEmailToCandidate làm sạch HTML độc hại và cắt tieuDe thông báo', async () => {
      prisma.donXinViec.findUnique.mockResolvedValue({
        maDon: 'don-1',
        deletedAt: null,
        maUngVien: 'uv-1',
        congViec: {
          maNTD: 'hr-1',
          nhaTuyenDung: { maCongTy: 'ct-1', hoTen: 'HR 1' },
        },
        ungVien: {
          taiKhoan: { email: 'uv@example.com', maTaiKhoan: 'tk-uv-1' },
        },
      });
      prisma.nhaTuyenDung.findUnique.mockResolvedValue({
        maNTD: 'hr-1',
        maTaiKhoan: 'tk-hr-1',
        maCongTy: 'ct-1',
        hoTen: 'HR 1',
        vaiTroTrongCongTy: 'OWNER',
      });
      prisma.thongBao.create.mockResolvedValue({ maThongBao: 'tb-1' });

      const sanitizeSpy = jest
        .spyOn(sanitizeHtmlUtil, 'sanitizeRichText')
        .mockReturnValueOnce('<p>Chào bạn</p>');

      const longSubject = 'A'.repeat(280);
      await service.sendEmailToCandidate(
        'don-1',
        longSubject,
        '<p>Chào bạn</p><script>alert(1)</script>',
        'tk-hr-1',
      );

      expect(sanitizeSpy).toHaveBeenCalledWith(
        '<p>Chào bạn</p><script>alert(1)</script>',
      );
      expect(mailerService.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          subject: 'A'.repeat(200),
          html: '<p>Chào bạn</p>',
        }),
      );
      expect(prisma.thongBao.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            tieuDe: 'A'.repeat(200),
          }),
        }),
      );
    });

    it('scheduleInterview ghi nhận actorId vào audit log', async () => {
      prisma.donXinViec.findUnique.mockResolvedValue({
        maDon: 'don-1',
        deletedAt: null,
        trangThai: 'DANG_XEM_XET',
        congViec: {
          tenCongViec: 'Backend',
          maNTD: 'hr-1',
          nhaTuyenDung: {
            maCongTy: 'ct-1',
            hoTen: 'HR 1',
            congTy: { tenCongTy: 'ACME' },
          },
        },
        ungVien: {
          maTaiKhoan: 'tk-uv-1',
          tenUngVien: 'Ứng viên A',
          taiKhoan: { email: 'uv@example.com' },
        },
      });
      prisma.nhaTuyenDung.findUnique.mockResolvedValue({
        maNTD: 'hr-1',
        maTaiKhoan: 'tk-hr-1',
        maCongTy: 'ct-1',
        hoTen: 'HR 1',
        vaiTroTrongCongTy: 'OWNER',
      });
      prisma.donXinViec.update.mockResolvedValue({ maDon: 'don-1' });
      prisma.lichPhongVan.create.mockResolvedValue({ maLich: 'lich-1' });
      prisma.thongBao.create.mockResolvedValue({ maThongBao: 'tb-1' });

      await service.scheduleInterview(
        'don-1',
        {
          tieuDe: 'Phỏng vấn kỹ thuật',
          thoiGian: '2026-12-20T09:00:00.000Z',
          taoGoogleMeet: true,
        },
        'hr@acme.vn',
        'tk-hr-1',
      );

      expect(auditLog.record).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'EMPLOYER_SCHEDULE_INTERVIEW',
          actorId: 'tk-hr-1',
        }),
      );
    });
  });
});
