import {
  Controller,
  Post,
  Body,
  Res,
  HttpCode,
  HttpStatus,
  Get,
  Param,
  Req,
  UnauthorizedException,
  Patch,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Optional,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import {
  CloudinaryService,
  type UploadedBinaryFile,
} from '../cloudinary/cloudinary.service';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import express from 'express';
import { JwtService } from '@nestjs/jwt';
import { RegisterCandidateDto } from './dto/register-candidate.dto';
import { RegisterEmployerDto } from './dto/register-employer.dto';
import { GoogleAuthDto } from './dto/google-auth.dto';
import { CurrentUser } from './decorators/current-user.decorator';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ResendVerificationDto, VerifyEmailDto } from './dto/verify-email.dto';
import { AcceptTeamInviteDto } from './dto/accept-team-invite.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

export interface JwtPayload {
  sub: string;
  email: string;
  name?: string;
  tenNguoiDung?: string;
  role?: string;
  status?: string;
  iat?: number;
  exp?: number;
}

type SameSiteOption = 'lax' | 'strict' | 'none';

function resolveSameSite(isProd: boolean): SameSiteOption {
  const raw = process.env.COOKIE_SAME_SITE?.trim().toLowerCase();
  if (raw === 'lax' || raw === 'strict' || raw === 'none') {
    return raw;
  }
  return isProd ? 'none' : 'lax';
}

function getBaseCookieOptions(): express.CookieOptions {
  const isProd = process.env.NODE_ENV === 'production';
  const sameSite = resolveSameSite(isProd);
  const domain = process.env.COOKIE_DOMAIN?.trim() || undefined;

  return {
    httpOnly: true,
    secure: isProd || sameSite === 'none',
    sameSite,
    path: '/',
    ...(domain ? { domain } : {}),
  };
}

function getAuthCookieOptions(): express.CookieOptions {
  return {
    ...getBaseCookieOptions(),
    maxAge: 1000 * 60 * 60 * 24 * 7, // 7 ngày
  };
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private jwtService: JwtService,
    @Optional() private readonly cloudinaryService?: CloudinaryService,
  ) {}

  @Get('me')
  async getProfile(
    @Req() req: express.Request,
    @Res({ passthrough: true }) res: express.Response,
  ) {
    const cookies = req.cookies as Record<string, string> | undefined;
    const token = cookies?.['access_token'];

    if (!token) {
      throw new UnauthorizedException('Chưa đăng nhập');
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
      if (!payload?.sub) {
        throw new UnauthorizedException('Token không hợp lệ');
      }
      const user = await this.authService.getMeProfile(payload.sub);

      // Đồng bộ lại cookie JWT nếu Admin vừa kích hoạt tài khoản hoặc thay đổi vai trò
      if (user.status !== payload.status || user.role !== payload.role) {
        const refreshedToken = await this.jwtService.signAsync({
          sub: user.id,
          role: user.role,
          status: user.status,
          name: user.name,
          email: user.email,
        });
        res.cookie('access_token', refreshedToken, getAuthCookieOptions());
      }

      return {
        ...user,
        exp: payload.exp,
        iat: payload.iat,
      };
    } catch {
      res.clearCookie('access_token', getBaseCookieOptions());
      throw new UnauthorizedException('Token không hợp lệ hoặc đã hết hạn');
    }
  }

  // Đăng xuất
  @HttpCode(HttpStatus.OK)
  @Post('logout')
  logout(@Res({ passthrough: true }) res: express.Response) {
    // Xóa cookie chứa token với đúng thuộc tính (sameSite/secure/domain)
    res.clearCookie('access_token', getBaseCookieOptions());
    return { message: 'Đăng xuất thành công' };
  }

  @Throttle({ default: { limit: 10, ttl: 300_000 } })
  @HttpCode(HttpStatus.OK)
  @Post('login')
  async login(
    @Body() loginDto: LoginDto,
    @Res({ passthrough: true }) res: express.Response,
  ) {
    const { access_token, user } = await this.authService.login(loginDto);

    res.cookie('access_token', access_token, getAuthCookieOptions());

    return { message: 'Đăng nhập thành công', user, access_token };
  }

  // Đăng ký cho Ứng viên (Public - yêu cầu xác nhận email, chống spam 3 lượt/15 phút/IP)
  @Throttle({ default: { limit: 3, ttl: 900_000 } })
  @Post('register/candidate')
  async registerCandidate(@Body() dto: RegisterCandidateDto) {
    return await this.authService.registerCandidate(dto);
  }

  // Xác nhận email bằng token gửi qua hộp thư
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @Post('verify-email')
  async verifyEmail(@Body() dto: VerifyEmailDto) {
    return await this.authService.verifyEmail(dto);
  }

  // Gửi lại email xác nhận cho tài khoản chưa kích hoạt
  @Throttle({ default: { limit: 3, ttl: 900_000 } })
  @HttpCode(HttpStatus.OK)
  @Post('resend-verification')
  async resendVerification(@Body() dto: ResendVerificationDto) {
    return await this.authService.resendVerificationEmail(dto);
  }

  // Upload Giấy phép kinh doanh (KYB) trước khi hoàn tất đăng ký Nhà tuyển dụng
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('register/employer/upload-license')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async uploadBusinessLicense(
    @UploadedFile() file: UploadedBinaryFile | undefined,
  ) {
    if (!this.cloudinaryService) {
      throw new BadRequestException('Dịch vụ lưu trữ chưa sẵn sàng.');
    }
    if (!file) {
      throw new BadRequestException(
        'Vui lòng chọn tệp Giấy phép kinh doanh (PDF, JPG, PNG hoặc WEBP).',
      );
    }
    const url = await this.cloudinaryService.uploadBusinessLicense(file);
    return { url };
  }

  // Đăng ký cho HR (Public - Admin-Managed Onboarding, chống spam 3 lượt/15 phút/IP)
  @Throttle({ default: { limit: 3, ttl: 900_000 } })
  @Post('register/employer')
  async registerEmployer(
    @Body() dto: RegisterEmployerDto,
    @Res({ passthrough: true }) res: express.Response,
  ) {
    const { access_token, pendingApproval, user } =
      await this.authService.registerEmployer(dto);

    // Cấp cookie JWT mang trạng thái CHUAKICHHOAT để NTD theo dõi/bổ sung KYB tại /employer/pending-approval
    res.cookie('access_token', access_token, getAuthCookieOptions());

    return {
      message: pendingApproval
        ? 'Đăng ký doanh nghiệp thành công! Vui lòng xác nhận email và chờ Quản trị viên duyệt hồ sơ KYB.'
        : 'Đăng ký nhà tuyển dụng thành công',
      pendingApproval,
      user,
    };
  }

  @Get('employer-invite/:token')
  async previewEmployerInvite(@Param('token') token: string) {
    return this.authService.previewEmployerInvite(token);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @Post('employer-invite/accept')
  async acceptEmployerInvite(
    @Body() dto: AcceptTeamInviteDto,
    @Res({ passthrough: true }) res: express.Response,
  ) {
    const { access_token, user } =
      await this.authService.acceptEmployerInvite(dto);
    res.cookie('access_token', access_token, getAuthCookieOptions());
    return {
      message: 'Kích hoạt tài khoản nhân sự HR thành công!',
      user,
    };
  }

  // ==========================================
  // OAUTH2: ĐĂNG KÝ BẰNG GOOGLE (Dành cho Ứng viên)
  // ==========================================
  @Post('google/register')
  async googleRegister(
    @Body() dto: GoogleAuthDto,
    @Res({ passthrough: true }) res: express.Response,
  ) {
    const { access_token, user } = await this.authService.googleRegister(dto);

    res.cookie('access_token', access_token, getAuthCookieOptions());

    return { message: 'Đăng ký tài khoản bằng Google thành công', user };
  }

  // ==========================================
  // OAUTH2: ĐĂNG NHẬP BẰNG GOOGLE
  // ==========================================
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @Post('google/login')
  async googleLogin(
    @Body() dto: GoogleAuthDto,
    @Res({ passthrough: true }) res: express.Response,
  ) {
    const { access_token, user } = await this.authService.googleLogin(dto);

    res.cookie('access_token', access_token, getAuthCookieOptions());

    return { message: 'Đăng nhập bằng Google thành công', user };
  }

  // ==========================================
  // QUÊN MẬT KHẨU & ĐẶT LẠI MẬT KHẨU QUA EMAIL
  // ==========================================
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return await this.authService.forgotPassword(dto);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return await this.authService.resetPassword(dto);
  }

  // ==========================================
  // ĐỔI MẬT KHẨU
  // ==========================================
  @UseGuards(JwtAuthGuard)
  @Patch('change-password')
  async changePassword(
    @CurrentUser() user: { id: string }, // Lấy thông tin user đã được Guard giải mã từ Cookie
    @Body() dto: ChangePasswordDto,
  ) {
    // Gọi Service xử lý bằng maTaiKhoan lấy trực tiếp từ Token, an toàn tuyệt đối trước việc giả mạo ID[cite: 4]
    return await this.authService.changePassword(user.id, dto);
  }
}
