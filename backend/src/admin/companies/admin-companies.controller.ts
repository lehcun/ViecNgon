import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import type {
  AdminCompanyActionResponse,
  AdminCompanyDetailResponse,
  AdminCompanyListResponse,
  AdminCompanyPostActionResponse,
} from '@viecngon/types';
import { AdminOnly } from '../../auth/decorators/admin-only.decorator';
import { AdminCompaniesService } from './admin-companies.service';
import { ModerateCompanyPostDto } from './dto/moderate-company-post.dto';
import { QueryAdminCompaniesDto } from './dto/query-admin-companies.dto';
import {
  SuspendCompanyDto,
  UnsuspendCompanyDto,
} from './dto/suspend-company.dto';
import { UpdateCompanyKybDto } from './dto/update-company-kyb.dto';

@Controller('admin/companies')
@AdminOnly()
export class AdminCompaniesController {
  constructor(private readonly adminCompaniesService: AdminCompaniesService) {}

  @Get()
  findAll(
    @Query() query: QueryAdminCompaniesDto,
  ): Promise<AdminCompanyListResponse> {
    return this.adminCompaniesService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<AdminCompanyDetailResponse> {
    return this.adminCompaniesService.findOne(id);
  }

  @Patch(':id/kyb')
  updateKyb(
    @Param('id') id: string,
    @Body() dto: UpdateCompanyKybDto,
  ): Promise<AdminCompanyActionResponse> {
    return this.adminCompaniesService.updateKyb(id, dto);
  }

  @Patch(':id/suspend')
  suspend(
    @Param('id') id: string,
    @Body() dto: SuspendCompanyDto,
  ): Promise<AdminCompanyActionResponse> {
    return this.adminCompaniesService.suspendCompany(id, dto);
  }

  @Patch(':id/unsuspend')
  unsuspend(
    @Param('id') id: string,
    @Body() dto: UnsuspendCompanyDto,
  ): Promise<AdminCompanyActionResponse> {
    return this.adminCompaniesService.unsuspendCompany(id, dto);
  }

  @Patch(':id/posts/:postId/moderate')
  moderatePost(
    @Param('id') id: string,
    @Param('postId') postId: string,
    @Body() dto: ModerateCompanyPostDto,
  ): Promise<AdminCompanyPostActionResponse> {
    return this.adminCompaniesService.moderatePost(id, postId, dto);
  }
}
