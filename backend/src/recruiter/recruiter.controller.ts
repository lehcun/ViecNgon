import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { RecruiterService } from './recruiter.service';
import { GetDashboardOverviewQueryDto } from './dto/get-dashboard-overview-query.dto';
import { ResubmitKybDto } from './dto/resubmit-kyb.dto';
import {
  CreateTeamInviteDto,
  DeactivateTeamMemberDto,
  UpdateTeamMemberRoleDto,
} from './dto/team-management.dto';
import { UpdateRecruiterAccountDto } from './dto/update-recruiter-account.dto';
import { UpdateRecruiterDto } from './dto/update-recruiter.dto';
import { UpdateSpotlightBannerDto } from './dto/update-spotlight-banner.dto';
import { AllowPendingEmployer } from 'src/auth/decorators/allow-pending-employer.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import * as jwtAuthGuard from 'src/auth/guards/jwt-auth.guard';
import type { UploadedBinaryFile } from 'src/cloudinary/cloudinary.service';

@Controller('recruiter')
@UseGuards(jwtAuthGuard.JwtAuthGuard, RolesGuard)
export class RecruiterController {
  constructor(private readonly recruiterService: RecruiterService) {}

  @Get('profile')
  @Roles('NHATUYENDUNG') // Chỉ HR mới gọi được
  async getProfile(@CurrentUser() user: jwtAuthGuard.AuthUser) {
    return this.recruiterService.getProfile(user.id);
  }

  @Patch('profile')
  @Roles('NHATUYENDUNG')
  async updateProfile(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Body() updateDto: UpdateRecruiterDto,
  ) {
    return this.recruiterService.updateProfile(user.id, updateDto);
  }

  @Get('dashboard/overview')
  @Roles('NHATUYENDUNG')
  async getDashboardOverview(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Query() query: GetDashboardOverviewQueryDto,
  ) {
    return await this.recruiterService.getDashboardOverview(user.id, query);
  }

  @Get('team')
  @Roles('NHATUYENDUNG')
  async getCompanyTeamOverview(@CurrentUser() user: jwtAuthGuard.AuthUser) {
    return await this.recruiterService.getCompanyTeamOverview(user.id);
  }

  @Get('kyb-status')
  @Roles('NHATUYENDUNG')
  @AllowPendingEmployer()
  async getKybStatus(@CurrentUser() user: jwtAuthGuard.AuthUser) {
    return await this.recruiterService.getKybStatus(user.id);
  }

  @Patch('kyb-resubmit')
  @Roles('NHATUYENDUNG')
  @AllowPendingEmployer()
  async resubmitKyb(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Body() dto: ResubmitKybDto,
  ) {
    return await this.recruiterService.resubmitKyb(user.id, dto);
  }

  @Patch('account')
  @Roles('NHATUYENDUNG')
  async updateRecruiterAccount(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Body() dto: UpdateRecruiterAccountDto,
  ) {
    return await this.recruiterService.updateRecruiterAccount(user.id, dto);
  }

  @Post('team/invites')
  @Roles('NHATUYENDUNG')
  async createTeamInvite(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Body() dto: CreateTeamInviteDto,
  ) {
    return await this.recruiterService.createTeamInvite(user.id, dto);
  }

  @Delete('team/invites/:inviteId')
  @Roles('NHATUYENDUNG')
  async revokeTeamInvite(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Param('inviteId') inviteId: string,
  ) {
    return await this.recruiterService.revokeTeamInvite(user.id, inviteId);
  }

  @Post('team/:memberId/deactivate')
  @Roles('NHATUYENDUNG')
  async deactivateTeamMember(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Param('memberId') memberId: string,
    @Body() dto: DeactivateTeamMemberDto,
  ) {
    return await this.recruiterService.deactivateTeamMember(
      user.id,
      memberId,
      dto,
    );
  }

  @Post('team/:memberId/reactivate')
  @Roles('NHATUYENDUNG')
  async reactivateTeamMember(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Param('memberId') memberId: string,
  ) {
    return await this.recruiterService.reactivateTeamMember(user.id, memberId);
  }

  @Patch('team/:memberId/role')
  @Roles('NHATUYENDUNG')
  async updateTeamMemberRole(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Param('memberId') memberId: string,
    @Body() dto: UpdateTeamMemberRoleDto,
  ) {
    return await this.recruiterService.updateTeamMemberRole(
      user.id,
      memberId,
      dto,
    );
  }

  @Get('job/metrics')
  @Roles('NHATUYENDUNG')
  async getJobMetrics(@CurrentUser() user: { id: string }) {
    return await this.recruiterService.getJobMetrics(user.id);
  }

  @Get('spotlight-banner')
  @Roles('NHATUYENDUNG')
  async getSpotlightBannerConfig(@CurrentUser() user: jwtAuthGuard.AuthUser) {
    return await this.recruiterService.getSpotlightBannerConfig(user.id);
  }

  @Patch('spotlight-banner')
  @Roles('NHATUYENDUNG')
  async updateSpotlightBanner(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @Body() dto: UpdateSpotlightBannerDto,
  ) {
    return await this.recruiterService.updateSpotlightBanner(user.id, dto);
  }

  @Post('spotlight-banner/cover')
  @Roles('NHATUYENDUNG')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async uploadSpotlightBannerCover(
    @CurrentUser() user: jwtAuthGuard.AuthUser,
    @UploadedFile() file: UploadedBinaryFile,
  ) {
    return await this.recruiterService.uploadSpotlightBannerCover(
      user.id,
      file,
    );
  }
}
