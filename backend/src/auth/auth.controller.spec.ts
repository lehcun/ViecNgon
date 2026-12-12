import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import type express from 'express';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: {
    getMeProfile: jest.Mock;
    login: jest.Mock;
    verifyCandidateOtp: jest.Mock;
    assertVerifiedEmployerEmailToken: jest.Mock;
    assertActiveEmployerAccount: jest.Mock;
  };
  let jwtService: {
    verifyAsync: jest.Mock;
    signAsync: jest.Mock;
  };

  beforeEach(async () => {
    authService = {
      getMeProfile: jest.fn(),
      login: jest.fn(),
      verifyCandidateOtp: jest.fn(),
      assertVerifiedEmployerEmailToken: jest.fn(),
      assertActiveEmployerAccount: jest.fn(),
    };
    jwtService = {
      verifyAsync: jest.fn(),
      signAsync: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  const createResponse = () =>
    ({
      cookie: jest.fn(),
      clearCookie: jest.fn(),
    }) as unknown as express.Response;

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('getProfile xóa cookie khi JWT không hợp lệ', async () => {
    const res = createResponse();
    jwtService.verifyAsync.mockRejectedValue(new Error('invalid jwt'));

    await expect(
      controller.getProfile(
        { cookies: { access_token: 'bad-token' } } as unknown as express.Request,
        res,
      ),
    ).rejects.toThrow(UnauthorizedException);

    expect(res.clearCookie).toHaveBeenCalledWith(
      'access_token',
      expect.any(Object),
    );
  });

  it('getProfile giữ nguyên cookie và ném lại lỗi khi DB gặp sự cố', async () => {
    const res = createResponse();
    jwtService.verifyAsync.mockResolvedValue({ sub: 'tk-1' });
    authService.getMeProfile.mockRejectedValue(new Error('DB timeout'));

    await expect(
      controller.getProfile(
        { cookies: { access_token: 'good-token' } } as unknown as express.Request,
        res,
      ),
    ).rejects.toThrow('DB timeout');

    expect(res.clearCookie).not.toHaveBeenCalled();
  });

  it('login và verifyCandidateOtp chỉ đặt cookie và không trả access_token trong JSON', async () => {
    const res = createResponse();
    const user = { id: 'tk-1', email: 'uv@viecngon.vn', role: 'UNGVIEN' };
    authService.login.mockResolvedValue({ access_token: 'jwt-1', user });
    authService.verifyCandidateOtp.mockResolvedValue({
      access_token: 'jwt-2',
      user,
    });

    const loginResult = await controller.login(
      { email: 'uv@viecngon.vn', password: 'Password123!' },
      res,
    );
    expect('access_token' in loginResult).toBe(false);
    expect(res.cookie).toHaveBeenCalledWith(
      'access_token',
      'jwt-1',
      expect.any(Object),
    );

    const otpResult = await controller.verifyCandidateOtp(
      { email: 'uv@viecngon.vn', otp: '123456' },
      res,
    );
    expect('access_token' in otpResult).toBe(false);
    expect(res.cookie).toHaveBeenCalledWith(
      'access_token',
      'jwt-2',
      expect.any(Object),
    );
  });

  it('uploadBusinessLicense từ chối cookie của NTD đã bị khóa hoặc xóa', async () => {
    jwtService.verifyAsync.mockResolvedValue({
      sub: 'emp-locked',
      role: 'NHATUYENDUNG',
    });
    authService.assertActiveEmployerAccount.mockRejectedValue(
      new UnauthorizedException('Tài khoản đã bị khóa'),
    );
    authService.assertVerifiedEmployerEmailToken.mockRejectedValue(
      new BadRequestException('Vui lòng xác thực email'),
    );

    await expect(
      controller.uploadBusinessLicense(
        {
          cookies: { access_token: 'emp-cookie' },
        } as unknown as express.Request,
        undefined,
        undefined,
      ),
    ).rejects.toThrow(BadRequestException);

    expect(authService.assertActiveEmployerAccount).toHaveBeenCalledWith(
      'emp-locked',
    );
  });
});
