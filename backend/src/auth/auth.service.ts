import {
  BadRequestException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import {
  fieldBadRequest,
  fieldUnauthorized,
} from '../common/exceptions/field-validation.exception';
import { PrismaService } from '../prisma/prisma.service';
import {
  changeAccountPassword,
  confirmPasswordReset,
  requestPasswordReset,
} from './auth-password.helper';
import {
  buildCompanySlug,
  fetchGoogleUserInfo,
  normalizeAccountStatus,
  normalizeWebsiteUrl,
  sendEmployerPendingEmailHelper,
  truncateAuthText,
} from './auth.helper';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { GoogleAuthDto } from './dto/google-auth.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterCandidateDto } from './dto/register-candidate.dto';
import { RegisterEmployerDto } from './dto/register-employer.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  constructor(
    private readonly prisma: PrismaService,
    private jwtService: JwtService,
    private readonly mailerService: MailerService,
  ) {}

  async googleRegister(dto: GoogleAuthDto) {
    const googlePayload = await fetchGoogleUserInfo(dto.accessToken);
    const email = googlePayload.email;
    const name = googlePayload.name || 'Ứng viên Google';
    const picture = googlePayload.picture || null;
    const googleId = googlePayload.sub;

    const existingUser = await this.prisma.taiKhoan.findUnique({
      where: { email },
    });
    if (existingUser) {
      throw new BadRequestException(
        'Email này đã được đăng ký trên hệ thống. Vui lòng bấm Đăng nhập!',
      );
    }

    const newUser = await this.prisma.$transaction(async (tx) => {
      const account = await tx.taiKhoan.create({
        data: {
          email,
          tenNguoiDung: name,
          matKhau: '',
          googleId,
          provider: 'GOOGLE',
          vaiTro: 'UNGVIEN',
          trangThai: 'HOATDONG',
        },
      });
      await tx.ungVien.create({
        data: {
          maTaiKhoan: account.maTaiKhoan,
          tenUngVien: name,
          avatarUrl: picture,
          chuyenMon: 'Chưa cập nhật',
          cvUrl: '',
        },
      });
      return account;
    });

    const payload = {
      sub: newUser.maTaiKhoan,
      role: newUser.vaiTro,
      status: normalizeAccountStatus(newUser.trangThai),
      name: newUser.tenNguoiDung,
      email,
    };

    return {
      access_token: await this.jwtService.signAsync(payload),
      user: {
        id: newUser.maTaiKhoan,
        sub: newUser.maTaiKhoan,
        email,
        name: newUser.tenNguoiDung,
        role: newUser.vaiTro,
        status: newUser.trangThai,
      },
    };
  }

  async googleLogin(dto: GoogleAuthDto) {
    const googlePayload = await fetchGoogleUserInfo(dto.accessToken);
    const email = googlePayload.email;
    const googleId = googlePayload.sub;

    let user = await this.prisma.taiKhoan.findUnique({ where: { email } });
    if (!user) {
      throw new UnauthorizedException(
        'Tài khoản Google này chưa đăng ký. Vui lòng bấm Đăng ký trước!',
      );
    }

    if (!user.googleId) {
      user = await this.prisma.taiKhoan.update({
        where: { maTaiKhoan: user.maTaiKhoan },
        data: { googleId, provider: 'GOOGLE' },
      });
    }

    if (user.vaiTro !== 'UNGVIEN') {
      throw new UnauthorizedException(
        'Đăng nhập bằng Google chỉ dành cho tài khoản Ứng viên. Vui lòng sử dụng cổng đăng nhập đúng vai trò!',
      );
    }
    if (user.trangThai === 'KHOA') {
      throw new UnauthorizedException('Tài khoản của bạn đã bị khóa!');
    }
    if (user.trangThai === 'CHUAKICHHOAT') {
      throw new UnauthorizedException(
        'Tài khoản của bạn chưa được kích hoạt. Vui lòng liên hệ quản trị viên!',
      );
    }

    const payload = {
      sub: user.maTaiKhoan,
      role: user.vaiTro,
      status: normalizeAccountStatus(user.trangThai),
      name: user.tenNguoiDung,
      email,
    };

    return {
      access_token: await this.jwtService.signAsync(payload),
      user: {
        id: user.maTaiKhoan,
        sub: user.maTaiKhoan,
        email,
        name: user.tenNguoiDung,
        role: user.vaiTro,
        status: user.trangThai,
      },
    };
  }

  async login(loginDto: LoginDto) {
    const normalizedEmail = loginDto.email.trim().slice(0, 100);
    const user = await this.prisma.taiKhoan.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      throw fieldUnauthorized({
        email: 'Email chưa tồn tại. Vui lòng đăng ký tài khoản!',
      });
    }
    if (!user.matKhau || user.provider === 'GOOGLE') {
      throw fieldBadRequest({
        email: 'Mail này đã được dùng để đăng ký bằng google',
      });
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.matKhau,
    );
    if (!isPasswordValid) {
      throw fieldUnauthorized({ password: 'Mật khẩu không chính xác!' });
    }

    if (loginDto.expectedRole && user.vaiTro !== loginDto.expectedRole) {
      const roleMessages: Record<'UNGVIEN' | 'NHATUYENDUNG' | 'ADMIN', string> =
        {
          UNGVIEN:
            'Tài khoản này không phải Ứng viên. Vui lòng đăng nhập tại cổng Nhà tuyển dụng hoặc Quản trị viên!',
          NHATUYENDUNG:
            'Tài khoản này không có quyền truy cập cổng Nhà tuyển dụng!',
          ADMIN:
            'Tài khoản này không có quyền truy cập cổng Quản trị viên (ADMIN)!',
        };
      throw new UnauthorizedException(roleMessages[loginDto.expectedRole]);
    }

    const normalizedStatus = normalizeAccountStatus(user.trangThai);
    if (user.deletedAt || normalizedStatus === 'KHOA') {
      throw new UnauthorizedException(
        'Tài khoản của bạn đã bị khóa do vi phạm chính sách hệ thống.',
      );
    }
    if (normalizedStatus === 'CHUAKICHHOAT' && user.vaiTro !== 'NHATUYENDUNG') {
      throw new UnauthorizedException(
        'Tài khoản của bạn chưa được kích hoạt. Vui lòng liên hệ quản trị viên!',
      );
    }

    const payload = {
      sub: user.maTaiKhoan,
      role: user.vaiTro,
      status: normalizedStatus,
      name: user.tenNguoiDung,
      email: user.email,
    };

    return {
      access_token: await this.jwtService.signAsync(payload),
      user: {
        id: user.maTaiKhoan,
        sub: user.maTaiKhoan,
        email: user.email,
        name: user.tenNguoiDung,
        role: user.vaiTro,
        status: normalizedStatus,
      },
    };
  }

  async registerCandidate(signupDto: RegisterCandidateDto) {
    const email = signupDto.email.trim().slice(0, 100);
    const name = (signupDto.name || signupDto.hoTen || '').trim().slice(0, 100);

    const existingUser = await this.prisma.taiKhoan.findUnique({
      where: { email },
    });
    if (existingUser) {
      throw fieldBadRequest({ email: 'Email này đã được sử dụng!' });
    }

    const hashedPassword = await bcrypt.hash(signupDto.password, 10);
    const newUser = await this.prisma.$transaction(async (tx) => {
      const account = await tx.taiKhoan.create({
        data: {
          email,
          matKhau: hashedPassword,
          tenNguoiDung: name,
          vaiTro: 'UNGVIEN',
          trangThai: 'HOATDONG',
        },
      });
      await tx.ungVien.create({
        data: {
          maTaiKhoan: account.maTaiKhoan,
          tenUngVien: name,
          chuyenMon: 'Chưa cập nhật',
          cvUrl: '',
        },
      });
      return account;
    });

    const payload = {
      sub: newUser.maTaiKhoan,
      role: newUser.vaiTro,
      status: normalizeAccountStatus(newUser.trangThai),
      name: newUser.tenNguoiDung,
      email: newUser.email,
    };

    return {
      access_token: await this.jwtService.signAsync(payload),
      user: {
        id: newUser.maTaiKhoan,
        sub: newUser.maTaiKhoan,
        email: newUser.email,
        name: newUser.tenNguoiDung,
        role: newUser.vaiTro,
        status: newUser.trangThai,
      },
    };
  }

  async registerEmployer(signupDto: RegisterEmployerDto) {
    const email = signupDto.email.trim().toLowerCase().slice(0, 100);
    const name = signupDto.employerName.trim().slice(0, 100);
    const phone = signupDto.phone?.trim().slice(0, 20) || null;
    const title = signupDto.title?.trim().slice(0, 100) || null;
    const companyName = signupDto.companyName
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 150);
    const location = signupDto.location?.trim().slice(0, 100) || null;
    const address = signupDto.address?.trim().slice(0, 255) || null;
    const website = normalizeWebsiteUrl(signupDto.website);
    const companyModel = signupDto.companyModel?.trim().slice(0, 100) || null;
    const companySize = signupDto.companySize?.trim().slice(0, 100) || null;
    const maCongTyInput = signupDto.maCongTy?.trim();

    const existingUser = await this.prisma.taiKhoan.findUnique({
      where: { email },
    });
    if (existingUser) {
      throw fieldBadRequest({
        email: 'Email này đã được sử dụng trên hệ thống!',
      });
    }

    if (!maCongTyInput) {
      if (!companyName) {
        throw fieldBadRequest({
          companyName: 'Vui lòng nhập tên công ty của bạn!',
        });
      }
      const existingCompany = await this.prisma.congTy.findFirst({
        where: { tenCongTy: companyName, deletedAt: null },
        select: { maCongTy: true },
      });
      if (existingCompany) {
        throw fieldBadRequest({
          companyName:
            'Doanh nghiệp này đã có tài khoản trên ViecNgon. Để cấp thêm tài khoản HR cho công ty, vui lòng liên hệ quản trị viên ViecNgon (love@viecngon.vn).',
        });
      }
    }

    const hashedPassword = await bcrypt.hash(signupDto.password, 10);
    const created = await this.prisma.$transaction(async (tx) => {
      const account = await tx.taiKhoan.create({
        data: {
          email,
          matKhau: hashedPassword,
          tenNguoiDung: name,
          sdt: phone,
          vaiTro: 'NHATUYENDUNG',
          trangThai: 'CHUAKICHHOAT',
        },
      });

      let targetCompanyId = maCongTyInput;
      let resolvedCompanyName = companyName;
      let resolvedCompanySlug = '';

      if (!targetCompanyId) {
        let slug = buildCompanySlug(companyName);
        const slugCollision = await tx.congTy.findUnique({
          where: { slug },
          select: { maCongTy: true },
        });
        if (slugCollision) {
          slug = `${slug.slice(0, 188)}-${randomBytes(3).toString('hex')}`;
        }
        const newCompany = await tx.congTy.create({
          data: {
            tenCongTy: companyName,
            slug,
            thanhPho: location,
            diaChi: address,
            website,
            moHinhCongTy: companyModel,
            quyMo: companySize,
          },
        });
        targetCompanyId = newCompany.maCongTy;
        resolvedCompanyName = newCompany.tenCongTy;
        resolvedCompanySlug = newCompany.slug;
        if (location) {
          await tx.chiNhanh.create({
            data: {
              maCongTy: targetCompanyId,
              thanhPho: location,
              diaChi: address || location,
            },
          });
        }
      } else {
        const existingComp = await tx.congTy.findUnique({
          where: { maCongTy: targetCompanyId },
          select: { tenCongTy: true, slug: true },
        });
        if (!existingComp) {
          throw fieldBadRequest({
            companyName: 'Không tìm thấy doanh nghiệp đã chọn.',
          });
        }
        resolvedCompanyName = existingComp.tenCongTy;
        resolvedCompanySlug = existingComp.slug;
      }

      await tx.nhaTuyenDung.create({
        data: {
          maTaiKhoan: account.maTaiKhoan,
          maCongTy: targetCompanyId,
          hoTen: name,
          chucVu: title,
          soDienThoai: phone,
          vaiTroTrongCongTy: maCongTyInput ? 'RECRUITER' : 'OWNER',
        },
      });

      const activeAdmins = await tx.taiKhoan.findMany({
        where: { vaiTro: 'ADMIN', trangThai: 'HOATDONG', deletedAt: null },
        select: { maTaiKhoan: true },
      });
      if (activeAdmins.length > 0) {
        const companyLabel = resolvedCompanyName || 'Doanh nghiệp mới';
        const tieuDe = truncateAuthText(
          `Nhà tuyển dụng mới chờ duyệt: ${companyLabel}`,
          255,
        );
        const detailParts = [
          `Người đại diện: ${name}${title ? ` (${title})` : ''}`,
          `Email: ${email}`,
          phone ? `SĐT: ${phone}` : null,
          location ? `Địa điểm: ${location}` : null,
        ]
          .filter(Boolean)
          .join(' • ');
        const noiDung = `Doanh nghiệp ${companyLabel} vừa đăng ký tài khoản Nhà tuyển dụng (${detailParts}) và đang chờ Quản trị viên xét duyệt tại trang Quản lý người dùng.`;

        await tx.thongBao.createMany({
          data: activeAdmins.map((admin) => ({
            maTaiKhoan: admin.maTaiKhoan,
            tieuDe,
            noiDung,
            trangThai: 'CHUA_DOC',
          })),
        });
      }

      return {
        account,
        companyName: resolvedCompanyName,
        companySlug: resolvedCompanySlug,
      };
    });

    await sendEmployerPendingEmailHelper(
      this.mailerService,
      this.logger,
      created.account.email,
      created.account.tenNguoiDung,
      created.companyName,
    );

    const normalizedStatus = normalizeAccountStatus(created.account.trangThai);
    const payload = {
      sub: created.account.maTaiKhoan,
      role: created.account.vaiTro,
      status: normalizedStatus,
      name: created.account.tenNguoiDung,
      email: created.account.email,
    };

    return {
      access_token: await this.jwtService.signAsync(payload),
      pendingApproval: normalizedStatus === 'CHUAKICHHOAT',
      user: {
        id: created.account.maTaiKhoan,
        sub: created.account.maTaiKhoan,
        email: created.account.email,
        name: created.account.tenNguoiDung,
        role: created.account.vaiTro,
        status: normalizedStatus,
        companyName: created.companyName,
        companySlug: created.companySlug,
      },
    };
  }

  async changePassword(maTaiKhoan: string, dto: ChangePasswordDto) {
    return changeAccountPassword(this.prisma, maTaiKhoan, dto);
  }

  async getMeProfile(maTaiKhoan: string) {
    const account = await this.prisma.taiKhoan.findUnique({
      where: { maTaiKhoan },
      select: {
        maTaiKhoan: true,
        email: true,
        tenNguoiDung: true,
        vaiTro: true,
        trangThai: true,
        deletedAt: true,
        ungVien: { select: { avatarUrl: true, tenUngVien: true } },
        nhaTuyenDung: {
          select: { hoTen: true, congTy: { select: { logoUrl: true } } },
        },
      },
    });

    if (!account || account.deletedAt) {
      throw new UnauthorizedException(
        'Tài khoản không tồn tại hoặc phiên đăng nhập đã hết hiệu lực.',
      );
    }

    const normalizedStatus = normalizeAccountStatus(account.trangThai);
    if (
      normalizedStatus === 'KHOA' ||
      (normalizedStatus === 'CHUAKICHHOAT' && account.vaiTro !== 'NHATUYENDUNG')
    ) {
      throw new UnauthorizedException(
        'Tài khoản không tồn tại hoặc phiên đăng nhập đã hết hiệu lực.',
      );
    }

    return {
      id: account.maTaiKhoan,
      sub: account.maTaiKhoan,
      email: account.email,
      name:
        account.ungVien?.tenUngVien ||
        account.nhaTuyenDung?.hoTen ||
        account.tenNguoiDung,
      role: account.vaiTro,
      status: normalizedStatus,
      avatarUrl:
        account.ungVien?.avatarUrl ??
        account.nhaTuyenDung?.congTy?.logoUrl ??
        undefined,
    };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    return requestPasswordReset(
      this.prisma,
      this.mailerService,
      this.logger,
      dto,
    );
  }

  async resetPassword(dto: ResetPasswordDto) {
    return confirmPasswordReset(this.prisma, dto);
  }
}
