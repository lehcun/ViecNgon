import {
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { DeleteCandidateAccountResponse } from '@viecngon/types';
import * as bcrypt from 'bcrypt';
import type { AuditLogService } from 'src/audit/audit-log.service';
import { PrismaService } from 'src/prisma/prisma.service';
import type { DeleteCandidateAccountDto } from './dto/delete-candidate-account.dto';

export async function deleteCandidateAccountHelper(
  prisma: PrismaService,
  auditLog: AuditLogService | undefined,
  userId: string,
  dto: DeleteCandidateAccountDto,
): Promise<DeleteCandidateAccountResponse> {
  const account = await prisma.taiKhoan.findFirst({
    where: {
      maTaiKhoan: userId,
      vaiTro: 'UNGVIEN',
      deletedAt: null,
    },
    select: {
      maTaiKhoan: true,
      email: true,
      matKhau: true,
      provider: true,
      ungVien: { select: { maUngVien: true } },
    },
  });

  if (!account || !account.ungVien) {
    throw new NotFoundException('Không tìm thấy tài khoản ứng viên hợp lệ.');
  }

  const isGoogleOnly = account.provider === 'GOOGLE' || !account.matKhau;
  if (isGoogleOnly) {
    const phrase = (dto.confirmPhrase ?? '').trim().toUpperCase();
    if (phrase !== 'XOA TAI KHOAN') {
      throw new BadRequestException(
        'Vui lòng nhập chính xác cụm từ "XOA TAI KHOAN" để xác nhận xóa tài khoản.',
      );
    }
  } else {
    const rawPassword = dto.password ?? '';
    if (!rawPassword) {
      throw new BadRequestException(
        'Vui lòng nhập mật khẩu hiện tại để xác nhận xóa tài khoản.',
      );
    }
    const isPasswordValid = await bcrypt.compare(rawPassword, account.matKhau!);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Mật khẩu xác nhận không chính xác.');
    }
  }

  const now = new Date();
  const maUngVien = account.ungVien.maUngVien;
  const anonymizedEmail = `deleted+${account.maTaiKhoan.slice(0, 36)}@deleted.viecngo.id.vn`;

  await prisma.$transaction(async (tx) => {
    // Gỡ khóa ngoại maFileCv (ON DELETE NO ACTION) và xóa PII trên đơn trước khi xóa FILE_CV
    await tx.donXinViec.updateMany({
      where: { maUngVien },
      data: {
        fileCvUrl: null,
        maFileCv: null,
        cvSnapshotJson: null,
        identityCheckJson: null,
        chiTiet: null,
      },
    });

    await Promise.all([
      tx.fileCv.deleteMany({ where: { maUngVien } }),
      tx.kinhNghiem.deleteMany({ where: { maUngVien } }),
      tx.hocVan.deleteMany({ where: { maUngVien } }),
      tx.chungChi.deleteMany({ where: { maUngVien } }),
      tx.ngoaiNgu.deleteMany({ where: { maUngVien } }),
      tx.portfolio.deleteMany({ where: { maUngVien } }),
      tx.ungVienKyNang.deleteMany({ where: { maUngVien } }),
      tx.congViecDaLuu.deleteMany({ where: { maUngVien } }),
      tx.theoDoiCongTy.deleteMany({ where: { maUngVien } }),
      tx.emailVerificationToken.updateMany({
        where: { maTaiKhoan: userId, usedAt: null },
        data: { usedAt: now },
      }),
      tx.passwordResetToken.updateMany({
        where: { maTaiKhoan: userId, usedAt: null },
        data: { usedAt: now },
      }),
    ]);

    await tx.ungVien.update({
      where: { maUngVien },
      data: {
        tenUngVien: 'Ứng viên đã xóa',
        ngaySinh: null,
        gioiTinh: null,
        avatarUrl: null,
        chuyenMon: null,
        cvUrl: null,
        personalLink: null,
        diaChi: null,
        gioiThieuBanThan: null,
        trangThaiPortfolio: 'OFF',
        maFileCvMacDinh: null,
      },
    });

    await tx.taiKhoan.update({
      where: { maTaiKhoan: userId },
      data: {
        email: anonymizedEmail,
        canonicalEmail: null,
        tenNguoiDung: 'Tài khoản đã xóa',
        sdt: null,
        matKhau: null,
        googleId: null,
        trangThai: 'KHOA',
        deletedAt: now,
      },
    });
  });

  void auditLog?.record({
    action: 'CANDIDATE_SELF_DELETE',
    module: 'USER',
    entityType: 'ACCOUNT',
    entityId: userId,
    actorId: userId,
    actorEmail: account.email,
    actorRole: 'UNGVIEN',
    severity: 'WARN',
    summary: `Ứng viên ${account.email} tự yêu cầu xóa tài khoản & ẩn danh dữ liệu cá nhân theo NĐ 13/2023.`,
    metadata: { reason: dto.reason?.trim() || null },
  });

  return {
    message:
      'Tài khoản và toàn bộ dữ liệu cá nhân của bạn đã được xóa thành công.',
    deletedAt: now.toISOString(),
  };
}
