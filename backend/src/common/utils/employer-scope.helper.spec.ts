import { ForbiddenException, NotFoundException } from '@nestjs/common';
import {
  assertCanAccessEmployerJob,
  assertEmployerOwner,
  getEmployerContext,
  resolveEffectiveEmployerScope,
  type EmployerContext,
} from './employer-scope.helper';

describe('employer-scope.helper', () => {
  const buildContext = (
    overrides?: Partial<EmployerContext>,
  ): EmployerContext => ({
    maNTD: 'hr-1',
    maTaiKhoan: 'tk-1',
    maCongTy: 'ct-1',
    hoTen: 'HR Phụ trách',
    vaiTroTrongCongTy: 'RECRUITER',
    isOwner: false,
    ...overrides,
  });

  const buildPrismaStub = () => ({
    nhaTuyenDung: {
      findUnique: jest.fn(),
    },
  });

  describe('getEmployerContext', () => {
    it('ném NotFoundException nếu tài khoản chưa có hồ sơ nhaTuyenDung', async () => {
      const prisma = buildPrismaStub();
      prisma.nhaTuyenDung.findUnique.mockResolvedValue(null);

      await expect(
        getEmployerContext(prisma as never, 'tk-missing'),
      ).rejects.toThrow(NotFoundException);
    });

    it('chuẩn hóa vai trò OWNER và RECRUITER đúng theo DB', async () => {
      const prisma = buildPrismaStub();
      prisma.nhaTuyenDung.findUnique.mockResolvedValue({
        maNTD: 'hr-owner',
        maTaiKhoan: 'tk-owner',
        maCongTy: 'ct-1',
        hoTen: 'Nguyễn Owner',
        vaiTroTrongCongTy: ' owner ',
      });

      const ownerCtx = await getEmployerContext(prisma as never, 'tk-owner');
      expect(ownerCtx).toEqual({
        maNTD: 'hr-owner',
        maTaiKhoan: 'tk-owner',
        maCongTy: 'ct-1',
        hoTen: 'Nguyễn Owner',
        vaiTroTrongCongTy: 'OWNER',
        isOwner: true,
      });

      prisma.nhaTuyenDung.findUnique.mockResolvedValue({
        maNTD: 'hr-recruiter',
        maTaiKhoan: 'tk-recruiter',
        maCongTy: 'ct-1',
        hoTen: '',
        vaiTroTrongCongTy: 'RECRUITER',
      });

      const recruiterCtx = await getEmployerContext(
        prisma as never,
        'tk-recruiter',
      );
      expect(recruiterCtx).toEqual({
        maNTD: 'hr-recruiter',
        maTaiKhoan: 'tk-recruiter',
        maCongTy: 'ct-1',
        hoTen: 'Nhà tuyển dụng',
        vaiTroTrongCongTy: 'RECRUITER',
        isOwner: false,
      });
    });
  });

  describe('assertEmployerOwner', () => {
    it('cho phép OWNER và chặn RECRUITER với ForbiddenException', () => {
      expect(() =>
        assertEmployerOwner(
          buildContext({ vaiTroTrongCongTy: 'OWNER', isOwner: true }),
          'chuyển người phụ trách',
        ),
      ).not.toThrow();

      expect(() =>
        assertEmployerOwner(
          buildContext({ vaiTroTrongCongTy: 'RECRUITER', isOwner: false }),
          'chuyển người phụ trách',
        ),
      ).toThrow(ForbiddenException);
    });
  });

  describe('resolveEffectiveEmployerScope', () => {
    it('luôn ép RECRUITER về mine dù yêu cầu company', () => {
      const recruiter = buildContext({ isOwner: false });
      expect(resolveEffectiveEmployerScope(recruiter, 'company')).toBe('mine');
      expect(resolveEffectiveEmployerScope(recruiter, 'mine')).toBe('mine');
    });

    it('cho phép OWNER chọn company và mặc định là mine', () => {
      const owner = buildContext({
        vaiTroTrongCongTy: 'OWNER',
        isOwner: true,
      });
      expect(resolveEffectiveEmployerScope(owner)).toBe('mine');
      expect(resolveEffectiveEmployerScope(owner, 'mine')).toBe('mine');
      expect(resolveEffectiveEmployerScope(owner, 'company')).toBe('company');
    });
  });

  describe('assertCanAccessEmployerJob', () => {
    it('chặn truy cập chéo công ty với cả READ và WRITE', () => {
      const owner = buildContext({
        vaiTroTrongCongTy: 'OWNER',
        isOwner: true,
      });
      expect(() =>
        assertCanAccessEmployerJob(
          owner,
          { maNTD: 'hr-other', maCongTy: 'ct-other' },
          'READ',
        ),
      ).toThrow(ForbiddenException);
      expect(() =>
        assertCanAccessEmployerJob(
          owner,
          { maNTD: 'hr-other', maCongTy: 'ct-other' },
          'WRITE',
        ),
      ).toThrow(ForbiddenException);
    });

    it('chặn RECRUITER xem hoặc sửa job của HR khác trong cùng công ty', () => {
      const recruiter = buildContext({ maNTD: 'hr-1', isOwner: false });
      const otherHrJob = {
        maNTD: 'hr-2',
        maCongTy: 'ct-1',
        ownerHrName: 'HR Hai',
      };

      expect(() =>
        assertCanAccessEmployerJob(recruiter, otherHrJob, 'READ'),
      ).toThrow(ForbiddenException);
      expect(() =>
        assertCanAccessEmployerJob(recruiter, otherHrJob, 'WRITE'),
      ).toThrow(ForbiddenException);

      expect(() =>
        assertCanAccessEmployerJob(
          recruiter,
          { maNTD: 'hr-1', maCongTy: 'ct-1' },
          'WRITE',
        ),
      ).not.toThrow();
    });

    it('cho phép OWNER READ job của HR khác cùng công ty nhưng chặn WRITE khi chưa bàn giao', () => {
      const owner = buildContext({
        maNTD: 'hr-owner',
        vaiTroTrongCongTy: 'OWNER',
        isOwner: true,
      });
      const memberJob = {
        maNTD: 'hr-2',
        maCongTy: 'ct-1',
        ownerHrName: 'Lê Minh HR',
      };

      expect(() =>
        assertCanAccessEmployerJob(owner, memberJob, 'READ'),
      ).not.toThrow();

      expect(() =>
        assertCanAccessEmployerJob(owner, memberJob, 'WRITE'),
      ).toThrow(/Lê Minh HR/);

      expect(() =>
        assertCanAccessEmployerJob(
          owner,
          { maNTD: 'hr-owner', maCongTy: 'ct-1' },
          'WRITE',
        ),
      ).not.toThrow();
    });
  });
});
