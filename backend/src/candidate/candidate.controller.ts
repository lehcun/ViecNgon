import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import express from 'express';
import type { UploadedImageResponse } from '@viecngon/types';
import { getBaseAuthCookieOptions } from 'src/auth/auth.helper';
import * as jwtAuthGuard from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import type { UploadedBinaryFile } from 'src/cloudinary/cloudinary.service';
import { CandidateService } from './candidate.service';
import { DeleteCandidateAccountDto } from './dto/delete-candidate-account.dto';
import { UpdateCandidateDto } from './dto/update-candidate.dto';
import { CreateExperienceDto, UpdateExperienceDto } from './dto/experience.dto';
import { CreateEducationDto, UpdateEducationDto } from './dto/education.dto';
import {
  CreateCertificateDto,
  UpdateCertificateDto,
} from './dto/certificate.dto';
import { CreatePortfolioDto, UpdatePortfolioDto } from './dto/portfolio.dto';
import { CreateCvFileDto } from './dto/cv-file.dto';
import { ApplyParsedCvDto } from './dto/apply-parsed-cv.dto';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { FileInterceptor } from '@nestjs/platform-express';

@Controller('candidate')
@UseGuards(jwtAuthGuard.JwtAuthGuard, RolesGuard)
@Roles('UNGVIEN')
export class CandidateController {
  constructor(private readonly candidateService: CandidateService) {}

  // ==========================================
  // THÔNG TIN HỒ SƠ CHÍNH
  // ==========================================
  @Get('profile')
  async getProfile(@CurrentUser() user: jwtAuthGuard.AuthUser) {
    return await this.candidateService.getProfile(user.id);
  }

  @Patch('profile')
  async updateProfile(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Body() updateData: UpdateCandidateDto,
  ) {
    return await this.candidateService.updateProfile(user.id, updateData);
  }

  @Post('profile/upload-avatar')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async uploadAvatar(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @UploadedFile() file: UploadedBinaryFile,
    @Query('persist') persist?: string,
  ): Promise<UploadedImageResponse> {
    return await this.candidateService.uploadAvatar(
      user.id,
      file,
      persist === 'true',
    );
  }

  // ==========================================
  // KINH NGHIỆM LÀM VIỆC (EXPERIENCES)
  // ==========================================
  @Post('experiences')
  async createExperience(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Body() dto: CreateExperienceDto,
  ) {
    return await this.candidateService.createExperience(user.id, dto);
  }

  @Patch('experiences/:id')
  async updateExperience(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateExperienceDto,
  ) {
    return await this.candidateService.updateExperience(user.id, id, dto);
  }

  @Delete('experiences/:id')
  async deleteExperience(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Param('id') id: string,
  ) {
    return await this.candidateService.deleteExperience(user.id, id);
  }

  // ==========================================
  // HỌC VẤN (EDUCATIONS)
  // ==========================================
  @Post('educations')
  async createEducation(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Body() dto: CreateEducationDto,
  ) {
    return await this.candidateService.createEducation(user.id, dto);
  }

  @Patch('educations/:id')
  async updateEducation(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateEducationDto,
  ) {
    return await this.candidateService.updateEducation(user.id, id, dto);
  }

  @Delete('educations/:id')
  async deleteEducation(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Param('id') id: string,
  ) {
    return await this.candidateService.deleteEducation(user.id, id);
  }

  // ==========================================
  // CHỨNG CHỈ (CERTIFICATES)
  // ==========================================
  @Post('certificates')
  async createCertificate(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Body() dto: CreateCertificateDto,
  ) {
    return await this.candidateService.createCertificate(user.id, dto);
  }

  @Patch('certificates/:id')
  async updateCertificate(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateCertificateDto,
  ) {
    return await this.candidateService.updateCertificate(user.id, id, dto);
  }

  @Delete('certificates/:id')
  async deleteCertificate(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Param('id') id: string,
  ) {
    return await this.candidateService.deleteCertificate(user.id, id);
  }

  // ==========================================
  // DỰ ÁN NỔI BẬT (PORTFOLIOS)
  // ==========================================
  @Post('portfolios')
  async createPortfolio(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Body() dto: CreatePortfolioDto,
  ) {
    return await this.candidateService.createPortfolio(user.id, dto);
  }

  @Patch('portfolios/:id')
  async updatePortfolio(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdatePortfolioDto,
  ) {
    return await this.candidateService.updatePortfolio(user.id, id, dto);
  }

  @Delete('portfolios/:id')
  async deletePortfolio(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Param('id') id: string,
  ) {
    return await this.candidateService.deletePortfolio(user.id, id);
  }

  // ==========================================
  // FILE CV (CV FILES)
  // ==========================================
  @Post('cv-files')
  async createCvFile(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Body() dto: CreateCvFileDto,
  ) {
    return await this.candidateService.createCvFile(user.id, dto);
  }

  @Delete('cv-files/:id')
  async deleteCvFile(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Param('id') id: string,
  ) {
    return await this.candidateService.deleteCvFile(user.id, id);
  }

  // ==========================================
  // TIỆN ÍCH KHÁC (UPLOAD GENERATED CV & APPLIED JOBS)
  // ==========================================
  @Post('cv/upload-generated')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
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
  async uploadGeneratedCv(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @UploadedFile() file: any,
  ) {
    return await this.candidateService.uploadGeneratedCv(user.id, file);
  }

  @Post('cv/upload-file')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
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
  async uploadDirectCvFile(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @UploadedFile() file: any,
  ) {
    return await this.candidateService.uploadDirectCvFile(user.id, file);
  }

  @Post('cv/apply-parsed-data')
  async applyParsedCvData(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Body() dto: ApplyParsedCvDto,
  ) {
    return await this.candidateService.applyParsedCvData(user.id, dto);
  }

  @Get('applied-jobs')
  async getAppliedJobs(@CurrentUser() user: jwtAuthGuard.AuthUser) {
    return await this.candidateService.getAppliedJobs(user.id);
  }

  @HttpCode(HttpStatus.OK)
  @Delete('account')
  async deleteMyAccount(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Body() dto: DeleteCandidateAccountDto,
    @Res({ passthrough: true }) res: express.Response,
  ) {
    const result = await this.candidateService.deleteMyAccount(user.id, dto);
    res.clearCookie('access_token', getBaseAuthCookieOptions());
    return result;
  }
}
