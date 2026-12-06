import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { Roles } from 'src/auth/decorators/roles.decorator';
import type { AuthUser } from 'src/auth/guards/jwt-auth.guard';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { CandidateEngagementService } from './candidate-engagement.service';
import {
  CreateLanguageDto,
  ReplaceCandidateSkillsDto,
  UpdateLanguageDto,
} from './dto/skills-languages.dto';

@Controller('candidate')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('UNGVIEN')
export class CandidateEngagementController {
  constructor(
    private readonly engagementService: CandidateEngagementService,
  ) {}

  @Put('skills')
  async replaceSkills(
    @CurrentUser() user: AuthUser,
    @Body() dto: ReplaceCandidateSkillsDto,
  ) {
    return this.engagementService.replaceSkills(user.id, dto);
  }

  @Post('languages')
  async createLanguage(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateLanguageDto,
  ) {
    return this.engagementService.createLanguage(user.id, dto);
  }

  @Patch('languages/:id')
  async updateLanguage(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateLanguageDto,
  ) {
    return this.engagementService.updateLanguage(user.id, id, dto);
  }

  @Delete('languages/:id')
  async deleteLanguage(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ) {
    return this.engagementService.deleteLanguage(user.id, id);
  }

  @Patch('cv-files/:id/default')
  async setDefaultCvFile(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ) {
    return this.engagementService.setDefaultCvFile(user.id, id);
  }

  @Get('saved-jobs')
  async getSavedJobs(@CurrentUser() user: AuthUser) {
    return this.engagementService.getSavedJobs(user.id);
  }

  @Get('saved-jobs/ids')
  async getSavedJobIds(@CurrentUser() user: AuthUser) {
    return this.engagementService.getSavedJobIds(user.id);
  }

  @Post('saved-jobs/:jobId/toggle')
  async toggleSavedJob(
    @CurrentUser() user: AuthUser,
    @Param('jobId') jobId: string,
  ) {
    return this.engagementService.toggleSavedJob(user.id, jobId);
  }

  @Get('followed-companies')
  async getFollowedCompanies(@CurrentUser() user: AuthUser) {
    return this.engagementService.getFollowedCompanies(user.id);
  }
}
