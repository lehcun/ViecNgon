import { UnauthorizedException } from '@nestjs/common';
import type { PrismaService } from '../prisma/prisma.service';
import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy', () => {
  const createStrategy = (findUnique: jest.Mock) =>
    new JwtStrategy({
      taiKhoan: { findUnique },
    } as unknown as PrismaService);

  it('từ chối tài khoản không tồn tại, đã xóa mềm hoặc bị khóa', async () => {
    const findUnique = jest.fn();
    const strategy = createStrategy(findUnique);
    const payload = { sub: 'tk-1', role: 'UNGVIEN', email: 'a@b.com' };

    findUnique.mockResolvedValueOnce(null);
    await expect(strategy.validate(payload)).rejects.toThrow(
      UnauthorizedException,
    );

    findUnique.mockResolvedValueOnce({
      maTaiKhoan: 'tk-1',
      vaiTro: 'UNGVIEN',
      trangThai: 'HOATDONG',
      deletedAt: new Date(),
    });
    await expect(strategy.validate(payload)).rejects.toThrow(
      UnauthorizedException,
    );

    findUnique.mockResolvedValueOnce({
      maTaiKhoan: 'tk-1',
      vaiTro: 'UNGVIEN',
      trangThai: 'KHOA',
      deletedAt: null,
    });
    await expect(strategy.validate(payload)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('trả về AuthUser với role và status mới nhất từ DB cho tài khoản hợp lệ', async () => {
    const findUnique = jest.fn().mockResolvedValue({
      maTaiKhoan: 'tk-1',
      vaiTro: 'ADMIN',
      trangThai: 'HOATDONG',
      deletedAt: null,
    });
    const strategy = createStrategy(findUnique);

    const user = await strategy.validate({
      sub: 'tk-1',
      role: 'UNGVIEN',
      name: 'Admin',
      email: 'admin@viecngon.vn',
    });

    expect(user).toEqual({
      id: 'tk-1',
      role: 'ADMIN',
      status: 'HOATDONG',
      name: 'Admin',
      email: 'admin@viecngon.vn',
      avatarUrl: undefined,
    });
  });
});
