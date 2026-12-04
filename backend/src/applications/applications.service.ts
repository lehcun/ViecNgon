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
import {
  assertCanAccessEmployerJob,
  getEmployerContext,
} from 'src/common/utils/employer-scope.helper';
import { fetchCandidatesForEmployer } from './employer-applications.helper';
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
  buildInterviewFallbackEmailHtml,
  buildNewApplicationEmailHtml,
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

    // 2. Kiểm tra xem Công việc có tồn tại, đang công khai và còn hạn nộp hồ sơ không
    const job = await this.prisma.congViec.findUnique({
      where: { maCongViec },
      include: {
        nhaTuyenDung: {
          select: {
            maTaiKhoan: true,
            hoTen: true,
            taiKhoan: { select: { email: true, tenNguoiDung: true } },
          },
        },
      },
    });

    if (!job || job.deletedAt) {
      throw new NotFoundException('Công việc này không tồn tại.');
    }

    const publicJobStatuses = new Set(['DA_DUYET', 'Đang tuyển', 'ACTIVE']);
    if (!publicJobStatuses.has(job.trangThai)) {
      throw new BadRequestException(
        'Tin tuyển dụng này hiện không ở trạng thái mở nhận hồ sơ.',
      );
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

    // 5. Tiến hành lưu Đơn xin việc & tạo thông báo cho HR phụ trách trong Transaction
    const candidateDisplayName =
      candidate.tenUngVien || candidate.taiKhoan?.tenNguoiDung || 'Ứng viên';
    const newApplication = await this.prisma.$transaction(async (tx) => {
      const createdApp = await tx.donXinViec.create({
        data: {
          maCongViec,
          maUngVien: candidate.maUngVien,
          chiTiet: coverLetter || chiTiet || null,
          fileCvUrl: finalCvUrl,
          ngayNop: new Date(),
          trangThai: 'Chờ xử lý',
        },
      });

      await tx.thongBao.create({
        data: {
          maTaiKhoan: job.nhaTuyenDung.maTaiKhoan,
          tieuDe: `Ứng viên mới: ${candidateDisplayName}`.slice(0, 255),
          noiDung: `${candidateDisplayName} vừa nộp hồ sơ ứng tuyển vào vị trí "${job.tenCongViec}".`,
          trangThai: 'CHUA_DOC',
          duongDan: `/applications/${createdApp.maDon}`.slice(0, 255),
        },
      });

      return createdApp;
    });

    const hrEmailAddress = job.nhaTuyenDung.taiKhoan?.email;
    if (hrEmailAddress) {
      const frontendBase = (
        process.env.FRONTEND_URL || 'http://localhost:3000'
      ).replace(/\/+$/, '');
      const { subject, html } = buildNewApplicationEmailHtml({
        hrName:
          job.nhaTuyenDung.hoTen ||
          job.nhaTuyenDung.taiKhoan?.tenNguoiDung ||
          'Nhà tuyển dụng',
        candidateName: candidateDisplayName,
        jobTitle: job.tenCongViec,
        applicationUrl: `${frontendBase}/applications/${newApplication.maDon}`,
      });
      void this.mailerService
        .sendMail({ to: hrEmailAddress, subject, html })
        .catch((err: unknown) => {
          this.logger.warn(
            `Gửi email thông báo đơn mới ${newApplication.maDon} cho HR thất bại: ${err instanceof Error ? err.message : String(err)}`,
          );
        });
    }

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

  async getCandidatesForEmployer(maTaiKhoan: string, requestedScope?: string) {
    return fetchCandidatesForEmployer(this.prisma, maTaiKhoan, requestedScope);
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
    employerAccountId?: string,
  ): Promise<ApplicationDetailResponse> {
    const application = await this.prisma.donXinViec.findUnique({
      where: { maDon: maDon },
      include: {
        congViec: {
          select: {
            maCongViec: true,
            tenCongViec: true,
            maNTD: true,
            nhaTuyenDung: {
              select: {
                maCongTy: true,
                hoTen: true,
                taiKhoan: { select: { email: true } },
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
        lichPhongVans: {
          orderBy: { thoiGian: 'desc' },
        },
      },
    });

    if (!application) {
      throw new NotFoundException(
        'Không tìm thấy đơn ứng tuyển này hoặc đơn đã bị thu hồi.',
      );
    }

    let isOwnedByCurrentHr: boolean | undefined;
    if (employerAccountId) {
      const ctx = await getEmployerContext(this.prisma, employerAccountId);
      assertCanAccessEmployerJob(
        ctx,
        {
          maNTD: application.congViec.maNTD,
          maCongTy: application.congViec.nhaTuyenDung.maCongTy,
          ownerHrName: application.congViec.nhaTuyenDung.hoTen,
        },
        'READ',
        'Bạn không có quyền xem hồ sơ ứng tuyển này.',
      );
      isOwnedByCurrentHr = application.congViec.maNTD === ctx.maNTD;
    }

    const ungVien = application.ungVien;

    return {
      // --- THÔNG TIN ĐƠN ỨNG TUYỂN (APPLICATION INFO) ---
      applicationId: application.maDon,
      appliedAt: application.ngayNop,
      status: application.trangThai,
      coverLetter: application.chiTiet, // Thư giới thiệu ứng viên viết lúc nộp

      // Ưu tiên file CV đính kèm lúc nộp. Nếu không có, lấy CV mặc định của ứng viên
      cvUrl: application.fileCvUrl || ungVien.cvUrl,
      ownerHrId: application.congViec.maNTD,
      ownerHrName:
        application.congViec.nhaTuyenDung?.hoTen?.trim() ||
        application.congViec.nhaTuyenDung?.taiKhoan?.email ||
        undefined,
      isOwnedByCurrentHr,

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
      interviews: (application.lichPhongVans ?? []).map((iv) => ({
        id: iv.maLich,
        scheduledAt: iv.thoiGian ? iv.thoiGian.toISOString() : null,
        mode: iv.hinhThuc || 'ONLINE',
        location: iv.diaDiem ?? null,
        meetingLink: iv.linkMeeting ?? null,
        note: iv.ghiChu ?? null,
        status: iv.trangThaiLich,
      })),
    };
  }

  async sendEmailToCandidate(
    maDon: string,
    subject: string,
    content: string,
    employerAccountId?: string,
  ) {
    const application = await this.prisma.donXinViec.findUnique({
      where: { maDon: maDon },
      include: {
        congViec: {
          select: {
            maNTD: true,
            nhaTuyenDung: { select: { maCongTy: true, hoTen: true } },
          },
        },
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

    if (employerAccountId) {
      const ctx = await getEmployerContext(this.prisma, employerAccountId);
      assertCanAccessEmployerJob(
        ctx,
        {
          maNTD: application.congViec.maNTD,
          maCongTy: application.congViec.nhaTuyenDung.maCongTy,
          ownerHrName: application.congViec.nhaTuyenDung.hoTen,
        },
        'WRITE',
        'Bạn không có quyền gửi email cho ứng viên của tin tuyển dụng khác.',
      );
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
    employerAccountId?: string,
  ) {
    const application = await this.prisma.donXinViec.findUnique({
      where: { maDon },
      include: {
        congViec: {
          select: {
            tenCongViec: true,
            maNTD: true,
            nhaTuyenDung: {
              select: {
                maCongTy: true,
                hoTen: true,
                congTy: { select: { tenCongTy: true } },
              },
            },
          },
        },
        ungVien: { include: { taiKhoan: true } },
      },
    });

    if (!application)
      throw new NotFoundException('Không tìm thấy đơn xin việc');
    if (employerAccountId) {
      const ctx = await getEmployerContext(this.prisma, employerAccountId);
      assertCanAccessEmployerJob(
        ctx,
        {
          maNTD: application.congViec.maNTD,
          maCongTy: application.congViec.nhaTuyenDung.maCongTy,
          ownerHrName: application.congViec.nhaTuyenDung.hoTen,
        },
        'WRITE',
        'Bạn không có quyền mời phỏng vấn ứng viên của tin tuyển dụng khác.',
      );
    }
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

    const meetLink = googleEvent.hangoutLink
      ? googleEvent.hangoutLink.slice(0, 500)
      : null;
    const interviewMode = dto.taoGoogleMeet ? 'ONLINE' : 'OFFLINE';
    const trimmedLocation = dto.diaDiem?.trim().slice(0, 255) || null;
    const trimmedNote = dto.moTa?.trim().slice(0, 500) || null;
    const scheduledDate = new Date(dto.thoiGian);
    const scheduledTimeDisplay = scheduledDate.toLocaleString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
    });

    // 3. Lưu vào Database (Sử dụng Transaction để toàn vẹn dữ liệu)
    const newInterview = await this.prisma.$transaction(async (tx) => {
      // Cập nhật trạng thái đơn thành "Phỏng vấn"
      await tx.donXinViec.update({
        where: { maDon },
        data: { trangThai: 'PHONG_VAN' },
      });

      // Tạo lịch vào bảng LICHPHONGVAN với đầy đủ thông tin thật
      const createdInterview = await tx.lichPhongVan.create({
        data: {
          maDon: maDon,
          thoiGian: scheduledDate,
          hinhThuc: interviewMode,
          diaDiem: trimmedLocation,
          ghiChu: trimmedNote,
          linkMeeting: meetLink,
          trangThaiLich: 'Đã lên lịch',
        },
      });

      // Tạo thông báo cho ứng viên trên web
      await tx.thongBao.create({
        data: {
          tieuDe: `Lịch phỏng vấn mới: ${dto.tieuDe}`.slice(0, 255),
          noiDung: dto.taoGoogleMeet
            ? meetLink
              ? `Bạn có một lịch phỏng vấn trực tuyến vào lúc ${scheduledTimeDisplay}. Link tham gia: ${meetLink}`
              : `Bạn có một lịch phỏng vấn trực tuyến vào lúc ${scheduledTimeDisplay}. Nhà tuyển dụng sẽ gửi thông tin phòng họp tới bạn.`
            : `Bạn có một lịch phỏng vấn trực tiếp vào lúc ${scheduledTimeDisplay}${trimmedLocation ? ` tại ${trimmedLocation}` : ''}.`,
          trangThai: 'CHUA_DOC',
          duongDan: `/my-jobs/applied?applicationId=${maDon}`.slice(0, 255),
          maTaiKhoan: application.ungVien.maTaiKhoan,
        },
      });

      return createdInterview;
    });

    // 4. Gửi email dự phòng qua Nodemailer nếu phỏng vấn Offline hoặc Google Calendar không đồng bộ được
    if (!dto.taoGoogleMeet || !googleEvent.calendarSynced) {
      const companyLabel =
        application.congViec.nhaTuyenDung.congTy?.tenCongTy || 'Nhà tuyển dụng';
      const { subject, html } = buildInterviewFallbackEmailHtml({
        candidateName: application.ungVien.tenUngVien || 'Ứng viên',
        companyName: companyLabel,
        jobTitle: application.congViec.tenCongViec,
        interviewTitle: dto.tieuDe,
        scheduledAtText: scheduledTimeDisplay,
        isOnline: dto.taoGoogleMeet,
        location: trimmedLocation,
        meetingLink: meetLink,
        note: trimmedNote,
      });

      try {
        await this.mailerService.sendMail({
          to: candidateEmail,
          subject,
          html,
        });
      } catch (err) {
        this.logger.warn(
          `Gửi email lịch phỏng vấn dự phòng cho đơn ${maDon} thất bại: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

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
