import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { AuditLogService } from 'src/audit/audit-log.service';
import { CreateDonXinViecDto } from './dto/create-don-xin-viec.dto';
import type {
  ApplicationDetailResponse,
  UpdateApplicationStatusResponse,
} from '@viecngon/types';
import { MailerService } from '@nestjs-modules/mailer';
import { GoogleCalendarService } from 'src/calender/google-calendar.service';
import { ScheduleInterviewDto } from './dto/schedule-interview.dto';
import { UpdateApplicationStatusDto } from './dto/update-application-status.dto';
import { AiMatchService } from 'src/ai/ai-match.service';
import {
  MIN_PROFILE_COMPLETION_FOR_CV,
  calculateCandidateProfileCompletion,
} from 'src/candidate/utils/profile-completion.util';
import {
  buildDecisionEmailHtml,
  buildStatusNotification,
  isTerminalApplicationStatus,
  validateStatusTransition,
} from './application-status.helper';

@Injectable()
export class ApplicationsService {
  private readonly logger = new Logger(ApplicationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailerService: MailerService,
    private readonly googleCalendarService: GoogleCalendarService,
    private readonly aiMatchService: AiMatchService,
    @Optional() private readonly auditLog?: AuditLogService,
  ) {}

  async createApplication(dto: CreateDonXinViecDto, userId: string) {
    const { maCongViec, chiTiet, coverLetter, maCvFile, fileCvUrl } = dto;

    // 1. Kiểm tra hồ sơ Ứng viên từ userId (maTaiKhoan)
    const candidate = await this.prisma.ungVien.findUnique({
      where: { maTaiKhoan: userId },
      include: {
        danhSachFileCv: true,
        taiKhoan: { select: { tenNguoiDung: true, sdt: true } },
        kinhNghiems: { select: { maKinhNghiem: true } },
        hocVans: { select: { maHocVan: true } },
        kyNangs: { select: { maKyNang: true } },
        chungChis: { select: { maChungChi: true } },
        portfolios: { select: { maPortfolio: true } },
      },
    });

    if (!candidate) {
      throw new NotFoundException('Hồ sơ ứng viên này không tồn tại.');
    }

    // 2. Kiểm tra xem Công việc có tồn tại và còn hạn nộp hồ sơ không
    const job = await this.prisma.congViec.findUnique({
      where: { maCongViec },
    });

    if (!job) {
      throw new NotFoundException('Công việc này không tồn tại.');
    }

    if (job.ngayHetHan && new Date(job.ngayHetHan) < new Date()) {
      throw new BadRequestException(
        'Công việc này đã hết hạn nhận hồ sơ ứng tuyển.',
      );
    }

    // 3. Kiểm tra xem Ứng viên này đã từng nộp đơn cho công việc này chưa
    const existingApplication = await this.prisma.donXinViec.findFirst({
      where: {
        maCongViec,
        maUngVien: candidate.maUngVien,
      },
    });

    if (existingApplication) {
      throw new BadRequestException('Bạn đã nộp hồ sơ cho công việc này rồi.');
    }

    // 4. Kiểm tra điều kiện >= 70% nếu dùng CV hệ thống & xác định URL file CV
    const trimmedFileCvUrl = fileCvUrl?.trim();
    const matchesSavedCvUrl = Boolean(
      trimmedFileCvUrl &&
      (trimmedFileCvUrl === candidate.cvUrl ||
        candidate.danhSachFileCv?.some((f) => f.fileUrl === trimmedFileCvUrl)),
    );
    const isUsingSystemCv =
      Boolean(maCvFile) || !trimmedFileCvUrl || matchesSavedCvUrl;

    if (isUsingSystemCv) {
      const completion = calculateCandidateProfileCompletion(candidate);
      if (completion < MIN_PROFILE_COMPLETION_FOR_CV) {
        throw new BadRequestException(
          `Hồ sơ của bạn hiện đạt ${completion}%. Cần hoàn thiện tối thiểu ${MIN_PROFILE_COMPLETION_FOR_CV}% để ứng tuyển bằng CV hệ thống, hoặc vui lòng nhập liên kết CV ngoài.`,
        );
      }
    }

    let finalCvUrl = trimmedFileCvUrl;
    if (!finalCvUrl && maCvFile) {
      const selectedFile = candidate.danhSachFileCv?.find(
        (f) => f.maFileCv === maCvFile,
      );
      if (selectedFile) {
        finalCvUrl = selectedFile.fileUrl;
      }
    }
    if (!finalCvUrl) {
      finalCvUrl = candidate.cvUrl || undefined;
    }
    if (!finalCvUrl) {
      throw new BadRequestException('Vui lòng cung cấp CV để ứng tuyển.');
    }

    // 5. Tiến hành lưu Đơn xin việc vào cơ sở dữ liệu
    const newApplication = await this.prisma.donXinViec.create({
      data: {
        maCongViec,
        maUngVien: candidate.maUngVien,
        chiTiet: coverLetter || chiTiet || null,
        fileCvUrl: finalCvUrl,
        ngayNop: new Date(),
        trangThai: 'Chờ xử lý',
      },
    });

    // Chạy ngầm chấm điểm AI ngay khi nộp đơn để HR có sẵn kết quả
    void this.aiMatchService.triggerBackgroundAnalysis(newApplication.maDon);
    void this.auditLog?.record({
      action: 'CANDIDATE_APPLY_JOB',
      module: 'APPLICATION',
      entityType: 'APPLICATION',
      entityId: newApplication.maDon,
      actorId: userId,
      actorRole: 'UNGVIEN',
      summary: `Ứng viên nộp đơn ứng tuyển vào tin tuyển dụng (${maCongViec}).`,
      metadata: { jobId: maCongViec },
    });

    return {
      message: 'Nộp đơn xin việc thành công!',
      data: newApplication,
    };
  }

  async getCandidatesForEmployer(maTaiKhoan: string) {
    const nhaTuyenDung = await this.prisma.nhaTuyenDung.findUnique({
      where: { maTaiKhoan: maTaiKhoan },
      select: { maNTD: true },
    });

    // BẢO MẬT: Bắt lỗi nếu tài khoản này không có hồ sơ Nhà tuyển dụng
    if (!nhaTuyenDung) {
      throw new NotFoundException(
        'Không tìm thấy thông tin Nhà tuyển dụng hợp lệ cho tài khoản này.',
      );
    }

    const maNTD = nhaTuyenDung.maNTD;
    // Bước 1: Query qua bảng DonXinViec
    const applications = await this.prisma.donXinViec.findMany({
      where: {
        // BẢO MẬT: Chỉ lấy những đơn xin việc nộp vào CÔNG VIỆC thuộc về HR này
        congViec: {
          maNTD: maNTD,
        },
      },
      include: {
        // Kéo thông tin Ứng viên (để in ra Avatar và Tên)
        ungVien: {
          select: {
            maUngVien: true,
            tenUngVien: true,
            avatarUrl: true,
            cvUrl: true,
            chuyenMon: true,
            taiKhoan: {
              select: { email: true, sdt: true }, // Lấy thông tin liên lạc
            },
          },
        },
        // Kéo thông tin Công việc (để in ra chữ: "Ứng tuyển: Senior ReactJS")
        congViec: {
          select: {
            maCongViec: true,
            tenCongViec: true,
          },
        },
      },
      orderBy: {
        ngayNop: 'desc', // Sắp xếp hồ sơ mới nộp lên đầu tiên
      },
    });

    // Bước 2: Chuẩn hóa dữ liệu (Format) trả về cho Frontend UI
    return applications.map((app) => ({
      applicationId: app.maDon,
      candidateId: app.ungVien.maUngVien,
      candidateName: app.ungVien.tenUngVien,
      avatarUrl: app.ungVien.avatarUrl,
      contactEmail: app.ungVien.taiKhoan.email,

      jobId: app.congViec.maCongViec,
      jobTitle: app.congViec.tenCongViec,

      appliedAt: app.ngayNop,
      status: app.trangThai, // Các trạng thái: CHUA_XEM, PHU_HOP...
      cvUrl: app.fileCvUrl || app.ungVien.cvUrl, // Ưu tiên CV tải lên riêng, nếu không có thì lấy CV gốc
      aiMatchScore: app.aiMatchScore ?? null,
    }));
  }

  async updateApplicationStatus(
    maDon: string,
    dto: UpdateApplicationStatusDto,
    employerAccountId: string,
  ): Promise<UpdateApplicationStatusResponse> {
    const application = await this.prisma.donXinViec.findUnique({
      where: { maDon },
      include: {
        congViec: {
          select: {
            tenCongViec: true,
            nhaTuyenDung: {
              select: {
                maTaiKhoan: true,
                congTy: { select: { tenCongTy: true } },
              },
            },
          },
        },
        ungVien: {
          select: {
            tenUngVien: true,
            maTaiKhoan: true,
            taiKhoan: { select: { email: true } },
          },
        },
      },
    });

    if (!application) {
      throw new NotFoundException('Không tìm thấy đơn ứng tuyển này.');
    }

    if (application.congViec.nhaTuyenDung.maTaiKhoan !== employerAccountId) {
      throw new ForbiddenException(
        'Bạn không có quyền cập nhật đơn ứng tuyển này.',
      );
    }

    const nextStatus = validateStatusTransition(
      application.trangThai,
      dto.status,
    );
    const companyName =
      application.congViec.nhaTuyenDung.congTy?.tenCongTy || 'Nhà tuyển dụng';
    const jobTitle = application.congViec.tenCongViec;
    const notification = buildStatusNotification({
      nextStatus,
      jobTitle,
      companyName,
    });

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.donXinViec.update({
        where: { maDon },
        data: { trangThai: nextStatus },
      });

      if (notification) {
        await tx.thongBao.create({
          data: {
            tieuDe: notification.tieuDe,
            noiDung: notification.noiDung,
            trangThai: 'CHUA_DOC',
            duongDan: `/my-jobs/applied?applicationId=${maDon}`.slice(0, 255),
            maTaiKhoan: application.ungVien.maTaiKhoan,
          },
        });
      }

      return saved;
    });

    let emailSent = false;
    let emailWarning: string | undefined;

    if (
      (nextStatus === 'DUOC_NHAN' || nextStatus === 'BI_LOAI') &&
      dto.sendEmail !== false
    ) {
      const { subject, html } = buildDecisionEmailHtml({
        nextStatus,
        candidateName: application.ungVien.tenUngVien || 'Ứng viên',
        jobTitle,
        companyName,
        customSubject: dto.emailSubject,
        customContent: dto.emailContent,
      });

      try {
        await this.mailerService.sendMail({
          to: application.ungVien.taiKhoan.email,
          subject,
          html,
        });
        emailSent = true;
      } catch (err) {
        this.logger.warn(
          `Gửi email cập nhật trạng thái đơn ${maDon} thất bại: ${err instanceof Error ? err.message : String(err)}`,
        );
        emailWarning =
          'Đã cập nhật trạng thái nhưng gửi email thất bại. Bạn có thể dùng nút Gửi Email để gửi lại.';
      }
    }

    void this.auditLog?.record({
      action: 'EMPLOYER_UPDATE_APPLICATION_STATUS',
      module: 'APPLICATION',
      entityType: 'APPLICATION',
      entityId: updated.maDon,
      actorId: employerAccountId,
      actorRole: 'NHATUYENDUNG',
      summary: `NTD đổi trạng thái đơn "${jobTitle}" từ ${application.trangThai} -> ${updated.trangThai}.`,
      metadata: {
        before: application.trangThai,
        after: updated.trangThai,
        emailSent,
      },
    });

    return {
      maDon: updated.maDon,
      trangThai: updated.trangThai,
      emailSent,
      ...(emailWarning ? { emailWarning } : {}),
    };
  }

  async getApplicationDetail(
    maDon: string,
  ): Promise<ApplicationDetailResponse> {
    // Bước 1: Query qua bảng DonXinViec và include lồng sâu xuống UngVien
    const application = await this.prisma.donXinViec.findUnique({
      where: { maDon: maDon },
      include: {
        // Lấy thông tin Công việc đang ứng tuyển
        congViec: {
          select: {
            maCongViec: true,
            tenCongViec: true,
            nhaTuyenDung: {
              select: {
                congTy: { select: { tenCongTy: true } },
              },
            },
          },
        },
        // Lấy thông tin Ứng viên & Hybrid CV của họ
        ungVien: {
          include: {
            taiKhoan: {
              select: { email: true, sdt: true },
            },
            kinhNghiems: {
              orderBy: { ngayBatDau: 'desc' },
            },
            hocVans: {
              orderBy: { ngayBatDau: 'desc' },
            },
            kyNangs: {
              include: { kyNang: true },
            },
            danhSachFileCv: true, // Để đối chiếu file nếu cần
          },
        },
      },
    });

    // Bắt lỗi nếu mã đơn không tồn tại (Ví dụ: Ứng viên đã rút đơn)
    if (!application) {
      throw new NotFoundException(
        'Không tìm thấy đơn ứng tuyển này hoặc đơn đã bị thu hồi.',
      );
    }

    // Bước 2: Format dữ liệu chuẩn hóa sang tiếng Anh trả về cho Frontend
    const ungVien = application.ungVien;

    return {
      // --- THÔNG TIN ĐƠN ỨNG TUYỂN (APPLICATION INFO) ---
      applicationId: application.maDon,
      appliedAt: application.ngayNop,
      status: application.trangThai,
      coverLetter: application.chiTiet, // Thư giới thiệu ứng viên viết lúc nộp

      // Ưu tiên file CV đính kèm lúc nộp. Nếu không có, lấy CV mặc định của ứng viên
      cvUrl: application.fileCvUrl || ungVien.cvUrl,

      // --- THÔNG TIN CÔNG VIỆC (JOB INFO) ---
      jobId: application.congViec.maCongViec,
      jobTitle: application.congViec.tenCongViec,
      companyName:
        application.congViec.nhaTuyenDung?.congTy?.tenCongTy ?? undefined,

      // --- THÔNG TIN ỨNG VIÊN (CANDIDATE INFO) ---
      candidateId: ungVien.maUngVien,
      candidateName: ungVien.tenUngVien,
      avatarUrl: ungVien.avatarUrl,
      profession: ungVien.chuyenMon ?? '',
      aboutMe: ungVien.gioiThieuBanThan,

      contact: {
        email: ungVien.taiKhoan.email,
        phoneNumber: ungVien.taiKhoan.sdt,
        address: ungVien.diaChi,
      },

      // --- DỮ LIỆU HỒ SƠ TRỰC TUYẾN (Dành cho HR đọc nếu không có file PDF) ---
      skills: ungVien.kyNangs.map((k) => ({
        skillName: k.kyNang.tenKyNang,
        level: k.mucDo,
      })),

      experiences: ungVien.kinhNghiems.map((exp) => ({
        id: exp.maKinhNghiem,
        companyName: exp.tenCongTy,
        position: exp.viTri,
        startDate: exp.ngayBatDau,
        endDate: exp.ngayKetThuc,
        description: exp.moTaChiTiet,
      })),

      educations: ungVien.hocVans.map((edu) => ({
        id: edu.maHocVan,
        schoolName: edu.tenTruong,
        major: edu.nganhHoc,
        startDate: edu.ngayBatDau,
        endDate: edu.ngayTotNghiep,
        gpa: edu.gpa,
      })),
    };
  }

  async sendEmailToCandidate(maDon: string, subject: string, content: string) {
    // 1. Tìm thông tin đơn ứng tuyển, lấy Email và Mã tài khoản của ứng viên
    const application = await this.prisma.donXinViec.findUnique({
      where: { maDon: maDon },
      include: {
        ungVien: {
          include: {
            taiKhoan: { select: { email: true, maTaiKhoan: true } },
          },
        },
      },
    });

    if (!application) {
      throw new NotFoundException('Không tìm thấy đơn ứng tuyển này.');
    }

    const candidateEmail = application.ungVien.taiKhoan.email;
    const candidateAccountId = application.ungVien.taiKhoan.maTaiKhoan;

    // 2. Gửi Email thông qua NodeMailer
    await this.mailerService.sendMail({
      to: candidateEmail,
      subject: subject,
      html: content, // Vì Frontend xài React Quill gửi chuỗi HTML, ta map thẳng vào trường html
    });

    // 3. Lưu thông báo vào hệ thống cho Ứng viên thấy
    await this.prisma.thongBao.create({
      data: {
        tieuDe: subject,
        noiDung:
          'Bạn có một email mới từ Nhà tuyển dụng. Vui lòng kiểm tra hộp thư email của bạn.',
        trangThai: 'CHUA_DOC',
        duongDan: `/my-jobs/applied?applicationId=${maDon}`.slice(0, 255),
        maTaiKhoan: candidateAccountId,
      },
    });

    return { message: 'Đã gửi email và tạo thông báo thành công!' };
  }

  async scheduleInterview(
    maDon: string,
    dto: ScheduleInterviewDto,
    hrEmail: string,
  ) {
    // 1. Tìm thông tin đơn ứng tuyển và email ứng viên
    const application = await this.prisma.donXinViec.findUnique({
      where: { maDon },
      include: {
        ungVien: { include: { taiKhoan: true } },
      },
    });

    if (!application)
      throw new NotFoundException('Không tìm thấy đơn xin việc');
    if (isTerminalApplicationStatus(application.trangThai)) {
      throw new BadRequestException(
        'Hồ sơ đã chốt kết quả, không thể mời phỏng vấn thêm.',
      );
    }
    const candidateEmail = application.ungVien.taiKhoan.email;

    // 2. Gọi Google Calendar API để sinh link Meet (có fallback an toàn nếu token hết hạn)
    const googleEvent = await this.googleCalendarService.createInterviewEvent(
      dto.tieuDe,
      dto.moTa || '',
      dto.thoiGian,
      candidateEmail,
      hrEmail,
      dto.taoGoogleMeet,
    );

    const meetLink = googleEvent.hangoutLink || null;

    // 3. Lưu vào Database (Sử dụng Transaction để toàn vẹn dữ liệu)
    const newInterview = await this.prisma.$transaction(async (tx) => {
      // Cập nhật trạng thái đơn thành "Phỏng vấn"
      await tx.donXinViec.update({
        where: { maDon },
        data: { trangThai: 'PHONG_VAN' },
      });

      // Tạo lịch vào bảng LICHPHONGVAN
      const createdInterview = await tx.lichPhongVan.create({
        data: {
          maDon: maDon,
          thoiGian: new Date(dto.thoiGian),
          linkMeeting: meetLink,
          trangThaiLich: 'Đã lên lịch',
        },
      });

      // Tạo thông báo cho ứng viên trên web
      await tx.thongBao.create({
        data: {
          tieuDe: `Lịch phỏng vấn mới: ${dto.tieuDe}`,
          noiDung: meetLink
            ? `Bạn có một lịch phỏng vấn vào lúc ${new Date(dto.thoiGian).toLocaleString('vi-VN')}. Vui lòng kiểm tra email để lấy link tham gia.`
            : `Bạn có một lịch phỏng vấn vào lúc ${new Date(dto.thoiGian).toLocaleString('vi-VN')}. Nhà tuyển dụng sẽ gửi thông tin chi tiết phòng họp tới bạn.`,
          trangThai: 'CHUA_DOC',
          duongDan: `/my-jobs/applied?applicationId=${maDon}`.slice(0, 255),
          maTaiKhoan: application.ungVien.maTaiKhoan,
        },
      });

      return createdInterview;
    });

    void this.auditLog?.record({
      action: 'EMPLOYER_SCHEDULE_INTERVIEW',
      module: 'APPLICATION',
      entityType: 'INTERVIEW',
      entityId: newInterview.maLich,
      actorRole: 'NHATUYENDUNG',
      summary: `NTD mời phỏng vấn "${dto.tieuDe}" cho đơn ${maDon}.`,
      metadata: {
        maDon,
        thoiGian: dto.thoiGian,
        calendarSynced: googleEvent.calendarSynced,
      },
    });

    return {
      ...newInterview,
      calendarSynced: googleEvent.calendarSynced,
      ...(googleEvent.warning ? { warning: googleEvent.warning } : {}),
    };
  }
}
