import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import type {
  CompanyKybStatus,
  EmployerKybStatusResponse,
} from '@viecngon/types';
import { isCorporateEmail } from '../common/utils/email-domain.util';
import { PrismaService } from '../prisma/prisma.service';
import type { ResubmitKybDto } from './dto/resubmit-kyb.dto';
import type { UpdateRecruiterAccountDto } from './dto/update-recruiter-account.dto';

function normalizeKybStatus(raw?: string | null): CompanyKybStatus {
  if (raw === 'DA_XAC_THUC' || raw === 'TU_CHOI' || raw === 'BI_DINH_CHI') {
    return raw;
  }
  return 'CHO_XAC_THUC';
}

export async function getEmployerKybStatusHelper(
  prisma: PrismaService,
  userId: string,
): Promise<EmployerKybStatusResponse> {
  const recruiter = await prisma.nhaTuyenDung.findUnique({
    where: { maTaiKhoan: userId },
    select: {
      maNTD: true,
      taiKhoan: {
        select: {
          email: true,
          trangThai: true,
          emailVerifiedAt: true,
        },
      },
      congTy: {
        select: {
          maCongTy: true,
          tenCongTy: true,
          slug: true,
          maSoThue: true,
          giayPhepKdUrl: true,
          trangThaiXacThuc: true,
          lyDoTuChoiKyb: true,
          ngayXacThuc: true,
        },
      },
    },
  });

  if (!recruiter || !recruiter.congTy) {
    throw new NotFoundException(
      'Không tìm thấy hồ sơ doanh nghiệp liên kết với tài khoản này.',
    );
  }

  const rawStatus = recruiter.taiKhoan.trangThai;
  const accountStatus =
    rawStatus === 'HOATDONG' || rawStatus === 'KHOA'
      ? rawStatus
      : 'CHUAKICHHOAT';

  return {
    accountStatus,
    email: recruiter.taiKhoan.email,
    emailVerified: Boolean(recruiter.taiKhoan.emailVerifiedAt),
    isCorporateEmail: isCorporateEmail(recruiter.taiKhoan.email),
    companyId: recruiter.congTy.maCongTy,
    companyName: recruiter.congTy.tenCongTy,
    companySlug: recruiter.congTy.slug,
    taxCode: recruiter.congTy.maSoThue ?? null,
    businessLicenseUrl: recruiter.congTy.giayPhepKdUrl ?? null,
    kybStatus: normalizeKybStatus(recruiter.congTy.trangThaiXacThuc),
    rejectionReason: recruiter.congTy.lyDoTuChoiKyb ?? null,
    verifiedAt: recruiter.congTy.ngayXacThuc
      ? recruiter.congTy.ngayXacThuc.toISOString()
      : null,
  };
}

export async function resubmitEmployerKybHelper(
  prisma: PrismaService,
  userId: string,
  dto: ResubmitKybDto,
): Promise<EmployerKybStatusResponse> {
  const recruiter = await prisma.nhaTuyenDung.findUnique({
    where: { maTaiKhoan: userId },
    select: {
      vaiTroTrongCongTy: true,
      maCongTy: true,
      taiKhoan: { select: { email: true } },
      congTy: {
        select: {
          maCongTy: true,
          tenCongTy: true,
          trangThaiXacThuc: true,
        },
      },
    },
  });

  if (!recruiter || !recruiter.congTy) {
    throw new NotFoundException('Không tìm thấy hồ sơ doanh nghiệp.');
  }
  if ((recruiter.vaiTroTrongCongTy ?? '').trim().toUpperCase() !== 'OWNER') {
    throw new ForbiddenException(
      'Chỉ quản trị viên doanh nghiệp (Owner) mới được nộp lại hồ sơ KYB.',
    );
  }
  if (recruiter.congTy.trangThaiXacThuc === 'DA_XAC_THUC') {
    throw new BadRequestException('Doanh nghiệp của bạn đã được xác thực.');
  }
  if (recruiter.congTy.trangThaiXacThuc === 'BI_DINH_CHI') {
    throw new ForbiddenException(
      'Doanh nghiệp đang bị đình chỉ hoạt động. Vui lòng liên hệ Quản trị viên để được hỗ trợ.',
    );
  }

  const taxCode = dto.taxCode.trim().slice(0, 20);
  const businessLicenseUrl = dto.businessLicenseUrl.trim().slice(0, 255);

  const duplicateTax = await prisma.congTy.findFirst({
    where: {
      deletedAt: null,
      maSoThue: taxCode,
      maCongTy: { not: recruiter.maCongTy },
    },
    select: { maCongTy: true },
  });
  if (duplicateTax) {
    throw new BadRequestException(
      'Mã số thuế này đã được đăng ký bởi một doanh nghiệp khác trên ViecNgon.',
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.congTy.update({
      where: { maCongTy: recruiter.maCongTy },
      data: {
        maSoThue: taxCode,
        giayPhepKdUrl: businessLicenseUrl,
        trangThaiXacThuc: 'CHO_XAC_THUC',
        lyDoTuChoiKyb: null,
      },
    });

    const activeAdmins = await tx.taiKhoan.findMany({
      where: { vaiTro: 'ADMIN', trangThai: 'HOATDONG', deletedAt: null },
      select: { maTaiKhoan: true },
    });
    if (activeAdmins.length > 0) {
      await tx.thongBao.createMany({
        data: activeAdmins.map((admin) => ({
          maTaiKhoan: admin.maTaiKhoan,
          tieuDe: `Bổ sung hồ sơ KYB: ${recruiter.congTy.tenCongTy}`.slice(
            0,
            255,
          ),
          noiDung: `Doanh nghiệp ${recruiter.congTy.tenCongTy} (${recruiter.taiKhoan.email}) vừa cập nhật lại MST ${taxCode} và Giấy phép kinh doanh chờ Admin xét duyệt.`,
          trangThai: 'CHUA_DOC',
        })),
      });
    }
  });

  return getEmployerKybStatusHelper(prisma, userId);
}

export async function updateRecruiterAccountHelper(
  prisma: PrismaService,
  userId: string,
  dto: UpdateRecruiterAccountDto,
) {
  const recruiter = await prisma.nhaTuyenDung.findUnique({
    where: { maTaiKhoan: userId },
    select: { maNTD: true, maTaiKhoan: true },
  });
  if (!recruiter) {
    throw new NotFoundException('Không tìm thấy thông tin nhà tuyển dụng.');
  }

  const hoTen = dto.hoTen.trim().slice(0, 100);
  if (!hoTen) {
    throw new BadRequestException('Vui lòng nhập họ và tên.');
  }
  const chucVu = dto.chucVu?.trim().slice(0, 100) || null;
  const soDienThoai = dto.soDienThoai?.trim().slice(0, 20) || null;

  return prisma.$transaction(async (tx) => {
    const [updatedAccount, updatedRecruiter] = await Promise.all([
      tx.taiKhoan.update({
        where: { maTaiKhoan: userId },
        data: { tenNguoiDung: hoTen, sdt: soDienThoai },
        select: { email: true, tenNguoiDung: true, sdt: true },
      }),
      tx.nhaTuyenDung.update({
        where: { maNTD: recruiter.maNTD },
        data: { hoTen, chucVu, soDienThoai },
        select: { hoTen: true, chucVu: true, soDienThoai: true },
      }),
    ]);

    return {
      message: 'Cập nhật thông tin tài khoản HR thành công.',
      account: {
        email: updatedAccount.email,
        hoTen: updatedRecruiter.hoTen || updatedAccount.tenNguoiDung,
        chucVu: updatedRecruiter.chucVu ?? null,
        soDienThoai: updatedRecruiter.soDienThoai ?? updatedAccount.sdt ?? null,
      },
    };
  });
}
