import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { getJwtSecret } from './jwt-secret.util';

interface payloadType {
  sub: string;
  role: string;
  status?: string;
  name?: string;
  email?: string;
  avatarUrl?: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly prisma: PrismaService) {
    super({
      //Hàm tự động lấy Token từ Cookie
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request: Request) => {
          const token = request?.cookies?.['access_token'] as string | null;
          if (!token) {
            return null;
          }
          return token;
        },
      ]),
      ignoreExpiration: false,
      secretOrKey: getJwtSecret(),
    });
  }

  // Kiểm tra trạng thái thực tế trong DB để khóa/xóa tài khoản có hiệu lực tức thì
  async validate(payload: payloadType) {
    const account = await this.prisma.taiKhoan.findUnique({
      where: { maTaiKhoan: payload.sub },
      select: {
        maTaiKhoan: true,
        vaiTro: true,
        trangThai: true,
        deletedAt: true,
      },
    });

    if (!account || account.deletedAt || account.trangThai === 'KHOA') {
      throw new UnauthorizedException(
        'Tài khoản đã bị khóa hoặc không còn tồn tại.',
      );
    }

    return {
      id: account.maTaiKhoan,
      role: account.vaiTro,
      status: account.trangThai,
      name: payload.name,
      email: payload.email,
      avatarUrl: payload.avatarUrl,
    };
  }
}
