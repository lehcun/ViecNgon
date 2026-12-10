import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type {
  CandidateProfileResponse,
  DeleteCandidateAccountResponse,
  UploadedImageResponse,
} from '@viecngon/types';
import { AuditLogService } from 'src/audit/audit-log.service';
import {
  CloudinaryService,
  sanitizeCvFileName,
  type UploadedBinaryFile,
} from 'src/cloudinary/cloudinary.service';
import { sanitizeRichText } from 'src/common/utils/sanitize-html.util';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  applyParsedCvToCandidate,
  createCandidateCvFile,
  deleteCandidateCvFile,
  MAX_CANDIDATE_CV_FILES,
} from './candidate-cv-sync.helper';
import {
  createCandidateCertificate,
  createCandidateEducation,
  createCandidateExperience,
  createCandidatePortfolio,
  deleteCandidateCertificate,
  deleteCandidateEducation,
  deleteCandidateExperience,
  deleteCandidatePortfolio,
  updateCandidateCertificate,
  updateCandidateEducation,
  updateCandidateExperience,
  updateCandidatePortfolio,
} from './candidate-sections.helper';
import {
  formatAppliedJobsList,
  formatCandidateProfile,
  parseSafeDate,
  truncateText,
} from './candidate.mapper';
import { ApplyParsedCvDto } from './dto/apply-parsed-cv.dto';
import {
  CreateCertificateDto,
  UpdateCertificateDto,
} from './dto/certificate.dto';
import { CreateCvFileDto } from './dto/cv-file.dto';
import { CreateEducationDto, UpdateEducationDto } from './dto/education.dto';
import { CreateExperienceDto, UpdateExperienceDto } from './dto/experience.dto';
import { CreatePortfolioDto, UpdatePortfolioDto } from './dto/portfolio.dto';
import { DeleteCandidateAccountDto } from './dto/delete-candidate-account.dto';
import { UpdateCandidateDto } from './dto/update-candidate.dto';
import { deleteCandidateAccountHelper } from './candidate-account-delete.helper';
import {
  extractIdentityFromPdfBuffer,
  extractIdentityFromPdfUrl,
} from './utils/cv-identity-check.util';
import {
  MIN_PROFILE_COMPLETION_FOR_CV,
  calculateCandidateProfileCompletion,
} from './utils/profile-completion.util';

@Injectable()
export class CandidateService {
  constructor(
    private prisma: PrismaService,
    private cloudinaryService: CloudinaryService,
    @Optional() private readonly auditLog?: AuditLogService,
  ) {}

  async getCandidateByUserId(userId: string) {
    const candidate = await this.prisma.ungVien.findUnique({
      where: { maTaiKhoan: userId },
    });
    if (!candidate) {
      throw new NotFoundException(
        'Không tìm thấy hồ sơ ứng viên tương ứng với tài khoản này.',
      );
    }
    return candidate;
  }

  async getProfile(maTaiKhoan: string): Promise<CandidateProfileResponse> {
    const profile = await this.prisma.ungVien.findUnique({
      where: { maTaiKhoan },
      include: {
        taiKhoan: {
          select: {
            email: true,
            sdt: true,
            tenNguoiDung: true,
            provider: true,
            privacyConsentAt: true,
            aiDataConsentAt: true,
          },
        },
        kyNangs: { include: { kyNang: true } },
        kinhNghiems: { orderBy: { ngayBatDau: 'desc' } },
        hocVans: { orderBy: { ngayBatDau: 'desc' } },
        chungChis: { orderBy: { ngayCap: 'desc' } },
        ngoaiNgus: true,
        danhSachFileCv: { orderBy: { ngayTaiLen: 'desc' } },
        portfolios: true,
      },
    });
    if (!profile) {
      throw new NotFoundException(
        'Không tìm thấy hồ sơ ứng viên cho tài khoản này.',
      );
    }

    if (!process.env.JEST_WORKER_ID) {
      const legacyUploadCvs = (profile.danhSachFileCv ?? []).filter(
        (file) =>
          file.extractedIdentityJson === null &&
          (file.loaiFile || 'UPLOAD') === 'UPLOAD',
      );
      if (legacyUploadCvs.length > 0) {
        await Promise.all(
          legacyUploadCvs.map(async (file) => {
            const extracted = await extractIdentityFromPdfUrl(file.fileUrl);
            const serialized = JSON.stringify(extracted);
            file.extractedIdentityJson = serialized;
            await this.prisma.fileCv
              .update({
                where: { maFileCv: file.maFileCv },
                data: { extractedIdentityJson: serialized },
              })
              .catch(() => undefined);
          }),
        );
      }
    }

    return formatCandidateProfile(profile);
  }

  async updateProfile(userId: string, data: UpdateCandidateDto) {
    const cleanAboutMe =
      data.aboutMe !== undefined ? sanitizeRichText(data.aboutMe) : undefined;

    if (data.trangThaiPortfolio === 'ON') {
      const { completion } =
        await this.getCandidateWithCompletionRelations(userId);
      if (completion < MIN_PROFILE_COMPLETION_FOR_CV) {
        throw new BadRequestException(
          'Hồ sơ cần đạt tối thiểu 70% để bật cho phép Nhà tuyển dụng tìm CV.',
        );
      }
    }

    const personalLinkValue =
      data.personalLink !== undefined
        ? (truncateText(data.personalLink, 255) ?? null)
        : undefined;

    let parsedDateOfBirth: Date | undefined;
    if (data.dateOfBirth) {
      const safeDob = parseSafeDate(data.dateOfBirth);
      if (!safeDob) {
        throw new BadRequestException('Ngày sinh không hợp lệ.');
      }
      parsedDateOfBirth = safeDob;
    }

    const safeUserName = truncateText(data.userName, 100);
    const safePhoneNumber = truncateText(data.phoneNumber, 20);

    return this.prisma.$transaction(async (tx) => {
      if (data.defaultCvFileId) {
        const candidate = await tx.ungVien.findUnique({
          where: { maTaiKhoan: userId },
          select: { maUngVien: true },
        });
        const ownedFile = candidate
          ? await tx.fileCv.findFirst({
              where: {
                maFileCv: data.defaultCvFileId,
                maUngVien: candidate.maUngVien,
              },
              select: { maFileCv: true },
            })
          : null;
        if (!ownedFile) {
          throw new NotFoundException(
            'Không tìm thấy file CV mặc định thuộc hồ sơ của bạn.',
          );
        }
      }

      if (safeUserName || safePhoneNumber) {
        await tx.taiKhoan.update({
          where: { maTaiKhoan: userId },
          data: {
            ...(safeUserName ? { tenNguoiDung: safeUserName } : {}),
            ...(safePhoneNumber ? { sdt: safePhoneNumber } : {}),
          },
        });
      }

      const updatedProfile = await tx.ungVien.update({
        where: { maTaiKhoan: userId },
        data: {
          tenUngVien: safeUserName || undefined,
          ngaySinh: parsedDateOfBirth,
          gioiTinh: data.gender,
          soNamKinhNghiem: data.yearsOfExperience,
          avatarUrl: data.avatarUrl,
          chuyenMon: data.profession,
          cvUrl: data.cvUrl,
          ...(personalLinkValue !== undefined
            ? { personalLink: personalLinkValue }
            : {}),
          diaChi: data.address,
          gioiThieuBanThan: cleanAboutMe,
          loaiCvMacDinh: data.defaultCvType,
          maFileCvMacDinh: data.defaultCvFileId,
          trangThaiPortfolio: data.trangThaiPortfolio,
        },
      });

      return {
        message: 'Cập nhật hồ sơ thành công',
        candidateId: updatedProfile.maUngVien,
      };
    });
  }

  async uploadAvatar(
    userId: string,
    file: UploadedBinaryFile,
    persistToProfile = false,
  ): Promise<UploadedImageResponse> {
    await this.getCandidateByUserId(userId);
    const rawUrl = await this.cloudinaryService.uploadImage(
      file,
      'viecngon_avatars',
    );
    const safeUrl = truncateText(rawUrl, 255) ?? rawUrl.slice(0, 255);

    if (persistToProfile) {
      await this.prisma.$transaction(async (tx) => {
        await tx.ungVien.update({
          where: { maTaiKhoan: userId },
          data: { avatarUrl: safeUrl },
        });
      });
    }
    return { url: safeUrl };
  }

  async createExperience(userId: string, dto: CreateExperienceDto) {
    const c = await this.getCandidateByUserId(userId);
    return createCandidateExperience(this.prisma, c.maUngVien, dto);
  }

  async updateExperience(userId: string, id: string, dto: UpdateExperienceDto) {
    const c = await this.getCandidateByUserId(userId);
    return updateCandidateExperience(this.prisma, c.maUngVien, id, dto);
  }

  async deleteExperience(userId: string, id: string) {
    const c = await this.getCandidateByUserId(userId);
    return deleteCandidateExperience(this.prisma, c.maUngVien, id);
  }

  async createEducation(userId: string, dto: CreateEducationDto) {
    const c = await this.getCandidateByUserId(userId);
    return createCandidateEducation(this.prisma, c.maUngVien, dto);
  }

  async updateEducation(userId: string, id: string, dto: UpdateEducationDto) {
    const c = await this.getCandidateByUserId(userId);
    return updateCandidateEducation(this.prisma, c.maUngVien, id, dto);
  }

  async deleteEducation(userId: string, id: string) {
    const c = await this.getCandidateByUserId(userId);
    return deleteCandidateEducation(this.prisma, c.maUngVien, id);
  }

  async createCertificate(userId: string, dto: CreateCertificateDto) {
    const c = await this.getCandidateByUserId(userId);
    return createCandidateCertificate(this.prisma, c.maUngVien, dto);
  }

  async updateCertificate(
    userId: string,
    id: string,
    dto: UpdateCertificateDto,
  ) {
    const c = await this.getCandidateByUserId(userId);
    return updateCandidateCertificate(this.prisma, c.maUngVien, id, dto);
  }

  async deleteCertificate(userId: string, id: string) {
    const c = await this.getCandidateByUserId(userId);
    return deleteCandidateCertificate(this.prisma, c.maUngVien, id);
  }

  async createPortfolio(userId: string, dto: CreatePortfolioDto) {
    const c = await this.getCandidateByUserId(userId);
    return createCandidatePortfolio(this.prisma, c.maUngVien, dto);
  }

  async updatePortfolio(userId: string, id: string, dto: UpdatePortfolioDto) {
    const c = await this.getCandidateByUserId(userId);
    return updateCandidatePortfolio(this.prisma, c.maUngVien, id, dto);
  }

  async deletePortfolio(userId: string, id: string) {
    const c = await this.getCandidateByUserId(userId);
    return deleteCandidatePortfolio(this.prisma, c.maUngVien, id);
  }

  async createCvFile(userId: string, dto: CreateCvFileDto) {
    const c = await this.getCandidateByUserId(userId);
    return createCandidateCvFile(this.prisma, c.maUngVien, dto);
  }

  async deleteCvFile(userId: string, id: string) {
    const c = await this.getCandidateByUserId(userId);
    return deleteCandidateCvFile(
      this.prisma,
      c.maUngVien,
      c.maFileCvMacDinh,
      id,
    );
  }

  private async getCandidateWithCompletionRelations(maTaiKhoan: string) {
    const ungVien = await this.prisma.ungVien.findUnique({
      where: { maTaiKhoan },
      include: {
        taiKhoan: { select: { tenNguoiDung: true, sdt: true } },
        kinhNghiems: { select: { maKinhNghiem: true } },
        hocVans: { select: { maHocVan: true } },
        kyNangs: { select: { maKyNang: true } },
        chungChis: { select: { maChungChi: true } },
        portfolios: { select: { maPortfolio: true } },
      },
    });
    if (!ungVien) {
      throw new NotFoundException(
        'Không tìm thấy hồ sơ ứng viên tương ứng với tài khoản này.',
      );
    }
    return {
      ungVien,
      completion: calculateCandidateProfileCompletion(ungVien),
    };
  }

  async uploadGeneratedCv(maTaiKhoan: string, file: UploadedBinaryFile) {
    if (!file) throw new BadRequestException('Không tìm thấy file CV.');
    const { ungVien, completion } =
      await this.getCandidateWithCompletionRelations(maTaiKhoan);

    if (completion < MIN_PROFILE_COMPLETION_FOR_CV) {
      throw new BadRequestException(
        `Hồ sơ của bạn hiện đạt ${completion}%. Cần hoàn thiện tối thiểu ${MIN_PROFILE_COMPLETION_FOR_CV}% hồ sơ để tạo và lưu CV.`,
      );
    }
    return this.saveUploadedCvFile(
      ungVien.maUngVien,
      file,
      'ONLINE',
      'GENERATED',
    );
  }

  async uploadDirectCvFile(maTaiKhoan: string, file: UploadedBinaryFile) {
    if (!file) throw new BadRequestException('Không tìm thấy file CV.');
    const candidate = await this.getCandidateByUserId(maTaiKhoan);
    return this.saveUploadedCvFile(candidate.maUngVien, file, 'PDF', 'UPLOAD');
  }

  private async saveUploadedCvFile(
    maUngVien: string,
    file: UploadedBinaryFile,
    cvType: 'ONLINE' | 'PDF',
    sourceType: 'UPLOAD' | 'GENERATED' = 'UPLOAD',
  ) {
    const existingCount = await this.prisma.fileCv.count({
      where: { maUngVien },
    });
    if (existingCount >= MAX_CANDIDATE_CV_FILES) {
      throw new BadRequestException(
        'Thư viện CV đã đủ 5 bản. Vui lòng xóa bớt CV cũ trước khi tải lên.',
      );
    }

    try {
      const extractedIdentity =
        sourceType === 'UPLOAD'
          ? await extractIdentityFromPdfBuffer(file.buffer)
          : null;
      const extractedIdentityJson = extractedIdentity
        ? JSON.stringify(extractedIdentity)
        : null;

      const uploadedUrl = await this.cloudinaryService.uploadCvPdf(file);
      const safeFileUrl = truncateText(uploadedUrl, 255) || uploadedUrl;
      const safeFileName =
        truncateText(sanitizeCvFileName(file.originalname), 255) ||
        'CV_ViecNgon.pdf';

      return await this.prisma.$transaction(async (tx) => {
        const currentCount = await tx.fileCv.count({ where: { maUngVien } });
        if (currentCount >= MAX_CANDIDATE_CV_FILES) {
          throw new BadRequestException(
            'Thư viện CV đã đủ 5 bản. Vui lòng xóa bớt CV cũ trước khi tải lên.',
          );
        }

        const newFileCv = await tx.fileCv.create({
          data: {
            tenFile: safeFileName,
            fileUrl: safeFileUrl,
            loaiFile: sourceType,
            extractedIdentityJson,
            maUngVien,
          },
        });
        await tx.ungVien.update({
          where: { maUngVien },
          data: {
            loaiCvMacDinh: cvType,
            maFileCvMacDinh: newFileCv.maFileCv,
            cvUrl: safeFileUrl,
          },
        });
        return {
          message: 'Lưu CV mặc định thành công',
          fileId: newFileCv.maFileCv,
          fileName: newFileCv.tenFile,
          fileUrl: newFileCv.fileUrl,
          uploadedAt: newFileCv.ngayTaiLen,
          source: sourceType,
          defaultCvType: cvType,
        };
      });
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      console.error('Lỗi khi lưu CV vào hệ thống:', error);
      throw new InternalServerErrorException(
        'Không thể lưu CV vào hệ thống. Vui lòng thử lại.',
      );
    }
  }

  async applyParsedCvData(userId: string, dto: ApplyParsedCvDto) {
    const candidate = await this.getCandidateByUserId(userId);
    await applyParsedCvToCandidate(
      this.prisma,
      userId,
      candidate.maUngVien,
      dto,
    );
    return {
      message: 'Áp dụng dữ liệu CV vào hồ sơ thành công!',
      profile: await this.getProfile(userId),
    };
  }

  async getAppliedJobs(userId: string) {
    const candidate = await this.getCandidateByUserId(userId);
    const applications = await this.prisma.donXinViec.findMany({
      where: { maUngVien: candidate.maUngVien, deletedAt: null },
      orderBy: { ngayNop: 'desc' },
      include: {
        danhGias: {
          where: {
            loaiDoiTuong: 'UNGVIEN',
            chiaSeUngVien: true,
            deletedAt: null,
          },
          orderBy: { ngayDanhGia: 'desc' },
          select: {
            maDanhGia: true,
            rating: true,
            diemChuyenMon: true,
            diemThaiDo: true,
            diemGiaiQuyetVanDe: true,
            diemPhuHopVanHoa: true,
            ketQuaDanhGia: true,
            tieuDe: true,
            noiDung: true,
            ngayDanhGia: true,
          },
        },
        lichPhongVans: {
          orderBy: { thoiGian: 'desc' },
        },
        congViec: {
          include: {
            nhaTuyenDung: {
              include: {
                congTy: {
                  select: { tenCongTy: true, logoUrl: true, slug: true },
                },
              },
            },
          },
        },
      },
    });
    return formatAppliedJobsList(applications);
  }

  async deleteMyAccount(
    userId: string,
    dto: DeleteCandidateAccountDto,
  ): Promise<DeleteCandidateAccountResponse> {
    return deleteCandidateAccountHelper(
      this.prisma,
      this.auditLog,
      userId,
      dto,
    );
  }
}
