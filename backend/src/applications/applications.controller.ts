import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import * as jwtAuthGuard from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { CreateDonXinViecDto } from '../applications/dto/create-don-xin-viec.dto';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { ApplicationsService } from './applications.service';
import { SendEmailDto } from './dto/send-email.dto';
import { ScheduleInterviewDto } from './dto/schedule-interview.dto';
import { UpdateApplicationStatusDto } from './dto/update-application-status.dto';
import { WithdrawApplicationDto } from './dto/withdraw-application.dto';
import { RespondInterviewDto } from './dto/respond-interview.dto';

@Controller(['applications', 'candidate/applications'])
export class ApplicationsController {
  constructor(private readonly applicationService: ApplicationsService) {}

  // =========================================================
  // 1. API DÀNH CHO ỨNG VIÊN (CANDIDATE)
  // =========================================================
  @UseGuards(jwtAuthGuard.JwtAuthGuard, RolesGuard)
  @Roles('UNGVIEN')
  @Post()
  async applyForJob(
    @CurrentUser() user: { id: string },
    @Body() createDonXinViecDto: CreateDonXinViecDto,
  ) {
    return this.applicationService.createApplication(
      createDonXinViecDto,
      user.id,
    );
  }

  @UseGuards(jwtAuthGuard.JwtAuthGuard, RolesGuard)
  @Roles('UNGVIEN')
  @Patch(':maDon/withdraw')
  async withdrawApplication(
    @Param('maDon') maDon: string,
    @Body() dto: WithdrawApplicationDto,
    @CurrentUser() user: jwtAuthGuard.AuthUser,
  ) {
    return this.applicationService.withdrawApplication(
      user.id,
      maDon,
      dto.reason,
    );
  }

  @UseGuards(jwtAuthGuard.JwtAuthGuard, RolesGuard)
  @Roles('UNGVIEN')
  @Patch(':maDon/interviews/:maLich/respond')
  async respondToInterview(
    @Param('maDon') maDon: string,
    @Param('maLich') maLich: string,
    @Body() dto: RespondInterviewDto,
    @CurrentUser() user: jwtAuthGuard.AuthUser,
  ) {
    return this.applicationService.respondToInterview(
      user.id,
      maDon,
      maLich,
      dto,
    );
  }

  // =========================================================
  // 2. API DÀNH CHO NHÀ TUYỂN DỤNG (EMPLOYER)
  // =========================================================

  @UseGuards(jwtAuthGuard.JwtAuthGuard, RolesGuard)
  @Roles('NHATUYENDUNG')
  @Get('employer')
  async getCandidates(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Query('scope') scope?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return await this.applicationService.getCandidatesForEmployer(
      user.id,
      scope,
      page || limit
        ? {
            page: page ? Number(page) : undefined,
            limit: limit ? Number(limit) : undefined,
          }
        : undefined,
    );
  }

  @UseGuards(jwtAuthGuard.JwtAuthGuard, RolesGuard)
  @Roles('NHATUYENDUNG')
  @Get('employer/:maDon')
  async getApplicationDetail(
    @Param('maDon') maDon: string,
    @CurrentUser() user: jwtAuthGuard.AuthUser,
  ) {
    return await this.applicationService.getApplicationDetail(maDon, user.id);
  }

  @UseGuards(jwtAuthGuard.JwtAuthGuard, RolesGuard)
  @Roles('NHATUYENDUNG')
  @Patch('employer/:maDon/status')
  async updateStatus(
    @Param('maDon') maDon: string,
    @Body() dto: UpdateApplicationStatusDto,
    @CurrentUser() user: jwtAuthGuard.AuthUser,
  ) {
    return await this.applicationService.updateApplicationStatus(
      maDon,
      dto,
      user.id,
    );
  }

  @UseGuards(jwtAuthGuard.JwtAuthGuard, RolesGuard)
  @Roles('NHATUYENDUNG')
  @Post('employer/:maDon/send-email')
  async sendEmail(
    @Param('maDon') maDon: string,
    @Body() sendEmailDto: SendEmailDto,
    @CurrentUser() user: jwtAuthGuard.AuthUser,
  ) {
    return await this.applicationService.sendEmailToCandidate(
      maDon,
      sendEmailDto.subject,
      sendEmailDto.content,
      user.id,
    );
  }

  @UseGuards(jwtAuthGuard.JwtAuthGuard, RolesGuard)
  @Roles('NHATUYENDUNG')
  @Post('employer/:maDon/schedule')
  async scheduleInterview(
    @Param('maDon') maDon: string,
    @Body() scheduleDto: ScheduleInterviewDto,
    @CurrentUser() user: jwtAuthGuard.AuthUser,
  ) {
    // Truyền email HR lấy từ JWT Token để Google biết ai là người tổ chức cuộc họp
    return await this.applicationService.scheduleInterview(
      maDon,
      scheduleDto,
      user.email ?? '',
      user.id,
    );
  }
}
