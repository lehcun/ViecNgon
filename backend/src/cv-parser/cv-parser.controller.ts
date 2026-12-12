import {
  BadRequestException,
  Body,
  Controller,
  Optional,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { AuditLogService } from 'src/audit/audit-log.service';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { PrismaService } from 'src/prisma/prisma.service';
import { CvParserService, type UploadedPdfFile } from './cv-parser.service';

const MAX_CV_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

@Controller('candidate/cv')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CvParserController {
  constructor(
    private readonly cvParserService: CvParserService,
    private readonly prisma: PrismaService,
    @Optional() private readonly auditLog?: AuditLogService,
  ) {}

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('parse')
  @Roles('UNGVIEN')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_CV_SIZE_BYTES },
      fileFilter: (_req, file, callback) => {
        if (file.mimetype !== 'application/pdf') {
          return callback(
            new BadRequestException('Chỉ chấp nhận định dạng file PDF.'),
            false,
          );
        }
        callback(null, true);
      },
    }),
  )
  async parseCv(
    @CurrentUser('userId') userId: string,
    @UploadedFile() file: UploadedPdfFile,
    @Body('aiConsentAccepted') aiConsentAccepted?: string,
  ) {
    if (!file) {
      throw new BadRequestException('Vui lòng tải lên file CV (PDF).');
    }

    const account = await this.prisma.taiKhoan.findUnique({
      where: { maTaiKhoan: userId },
      select: { aiDataConsentAt: true, email: true },
    });

    if (!account?.aiDataConsentAt && aiConsentAccepted !== 'true') {
      throw new BadRequestException(
        'Vui lòng xác nhận đồng ý chia sẻ nội dung CV với Google Gemini AI theo Chính sách bảo mật trước khi phân tích.',
      );
    }

    const cvText = await this.cvParserService.extractTextFromPdf(file.buffer);

    if (!account?.aiDataConsentAt && aiConsentAccepted === 'true') {
      await this.prisma.taiKhoan.update({
        where: { maTaiKhoan: userId },
        data: { aiDataConsentAt: new Date() },
      });
      void this.auditLog?.record({
        action: 'AI_CV_CONSENT_GRANTED',
        module: 'AUTH',
        entityType: 'ACCOUNT',
        entityId: userId,
        actorId: userId,
        actorEmail: account?.email,
        actorRole: 'UNGVIEN',
        summary:
          'Ứng viên đồng ý gửi dữ liệu CV tới Google Gemini AI để phân tích tự động.',
      });
    }

    return this.cvParserService.parseCvPdf(file, cvText);
  }
}
