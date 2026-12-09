import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  const createContext = (user?: {
    id: string;
    role: string;
    status?: string;
  }) =>
    ({
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    }) as unknown as ExecutionContext;

  it('từ chối khi vai trò không khớp và cho qua khi không yêu cầu role', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValueOnce(undefined),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    expect(guard.canActivate(createContext())).toBe(true);

    const roleReflector = {
      getAllAndOverride: jest.fn().mockReturnValueOnce(['ADMIN']),
    } as unknown as Reflector;
    const roleGuard = new RolesGuard(roleReflector);
    expect(
      roleGuard.canActivate(
        createContext({ id: 'u1', role: 'UNGVIEN', status: 'HOATDONG' }),
      ),
    ).toBe(false);
  });

  it('chặn NTD CHUAKICHHOAT mặc định và cho qua khi có @AllowPendingEmployer', () => {
    const blockedReflector = {
      getAllAndOverride: jest
        .fn()
        .mockReturnValueOnce(['NHATUYENDUNG'])
        .mockReturnValueOnce(false),
    } as unknown as Reflector;
    const blockedGuard = new RolesGuard(blockedReflector);

    expect(() =>
      blockedGuard.canActivate(
        createContext({
          id: 'emp-1',
          role: 'NHATUYENDUNG',
          status: 'CHUAKICHHOAT',
        }),
      ),
    ).toThrow(ForbiddenException);

    const allowedReflector = {
      getAllAndOverride: jest
        .fn()
        .mockReturnValueOnce(['NHATUYENDUNG'])
        .mockReturnValueOnce(true),
    } as unknown as Reflector;
    const allowedGuard = new RolesGuard(allowedReflector);

    expect(
      allowedGuard.canActivate(
        createContext({
          id: 'emp-1',
          role: 'NHATUYENDUNG',
          status: 'CHUAKICHHOAT',
        }),
      ),
    ).toBe(true);
  });
});
