import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CampaignService } from './campaign.service';
import { PurchasePackageDto } from './dto/purchase-package.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';

@Controller('campaigns')
export class CampaignController {
  constructor(private readonly campaignService: CampaignService) {}

  // API 1: GET /campaigns/packages -> Public (Ai cũng xem được bảng giá)
  @Get('packages')
  async getPackages() {
    return await this.campaignService.getPackages();
  }

  // API 2: GET /campaigns/my-campaigns -> Chỉ Nhà tuyển dụng đã kích hoạt
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('NHATUYENDUNG')
  @Get('my-campaigns')
  async getMyCampaigns(@CurrentUser() user: { id: string }) {
    return await this.campaignService.getMyCampaigns(user.id);
  }

  // API 2.1: GET /campaigns/quota -> Tổng quan lượt đăng tin (gói + miễn phí tháng)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('NHATUYENDUNG')
  @Get('quota')
  async getQuota(@CurrentUser() user: { id: string }) {
    return await this.campaignService.getQuotaSummary(user.id);
  }

  // API 3: POST /campaigns/purchase -> Chỉ Nhà tuyển dụng đã kích hoạt
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('NHATUYENDUNG')
  @Post('purchase')
  async purchasePackage(
    @CurrentUser() user: { id: string },
    @Body() dto: PurchasePackageDto,
  ) {
    return await this.campaignService.purchasePackage(user.id, dto.maGoi);
  }
}
