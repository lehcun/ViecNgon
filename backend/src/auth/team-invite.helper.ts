import { BadRequestException, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { AcceptTeamInvitePreviewResponse } from '@viecngon/types';
import * as bcrypt from 'bcrypt';
import type { AuditLogService } from '../audit/audit-log.service';
import { toCanonicalEmail } from '../common/utils/email-canonical.util';
import { PrismaService } from '../prisma/prisma.service';
import { computeCompanySeatQuota } from '../recruiter/recruiter-seat-limit.helper';
import { normalizeRegistrationEmail } from './auth-anti-spam.helper';
import { hashResetToken } from './auth.helper';
import type { AcceptTeamInviteDto } from './dto/accept-team-invite.dto';

export async function previewTeamInviteHelper(
  prisma: PrismaService,
  rawToken: string,
): Promise<AcceptTeamInvitePreviewResponse> {
  const trimmed = rawToken.trim();
  if (!trimmed) {
    throw new BadRequestException('Mã lời mời không hợp lệ.');
  }

  const tokenHash = hashResetToken(trimmed);
  const invite = await prisma.teamInvite.findUnique({
    where: { tokenHash },
    select: {
      email: true,
      trangThai: true,
      expiresAt: true,
      congTy: { select: { tenCongTy: true, deletedAt: true } },
      nguoiMoi: {
        select: { hoTen: true, taiKhoan: { select: { email: true } } },
      },
    },
  });

  if (!invite || invite.congTy.deletedAt) {
    throw new NotFoundException('Lời mời tham gia doanh nghiệp không tồn tại.');
  }
  if (invite.trangThai === 'ACCEPTED') {
    throw new BadRequestException(
      'Lời mời này đã được chấp nhận trước đó. Vui lòng đăng nhập bằng tài khoản của bạn.',
    );
  }
  if (invite.trangThai === 'REVOKED') {
    throw new BadRequestException(
      'Lời mời này đã bị quản trị viên công ty thu hồi.',
    );
  }
  if (invite.expiresAt <= new Date()) {
    throw new BadRequestException(
      'Lời mời đã hết hạn (quá 24 giờ). Vui lòng liên hệ Owner công ty để gửi lại lời mời mới.',
    );
  }

  return {
    email: invite.email,
    companyName: invite.congTy.tenCongTy,
    invitedByName:
      invite.nguoiMoi?.hoTen?.trim() ||
      invite.nguoiMoi?.taiKhoan?.email ||
      'Quản trị viên doanh nghiệp',
    expiresAt: invite.expiresAt.toISOString(),
  };
}

export async function acceptTeamInviteHelper(
  prisma: PrismaService,
  jwtService: JwtService,
  auditLog: AuditLogService | undefined,
  dto: AcceptTeamInviteDto,
) {
  const tokenHash = hashResetToken(dto.token.trim());
  const fullName = dto.fullName.trim().slice(0, 100);
  const phone = dto.phone?.trim().slice(0, 20) || null;
  const title = dto.title?.trim().slice(0, 100) || null;
  if (!fullName) {
    throw new BadRequestException('Vui lòng nhập họ và tên.');
  }

  const hashedPassword = await bcrypt.hash(dto.password, 10);
  const now = new Date();

  const created = await prisma.$transaction(async (tx) => {
    const invite = await tx.teamInvite.findUnique({
      where: { tokenHash },
      include: {
        congTy: {
          select: {
            maCongTy: true,
            tenCongTy: true,
            slug: true,
            deletedAt: true,
          },
        },
      },
    });

    if (!invite || invite.congTy.deletedAt) {
      throw new NotFoundException(
        'Lời mời tham gia doanh nghiệp không tồn tại.',
      );
    }
    if (invite.trangThai !== 'PENDING' || invite.expiresAt <= now) {
      throw new BadRequestException(
        'Lời mời đã hết hiệu lực, đã sử dụng hoặc bị thu hồi.',
      );
    }

    const normalizedEmail = normalizeRegistrationEmail(invite.email);
    const canonicalEmail = toCanonicalEmail(normalizedEmail);
    const orClauses: Array<{ email?: string; canonicalEmail?: string }> = [
      { email: normalizedEmail },
      { canonicalEmail },
    ];
    if (canonicalEmail !== normalizedEmail) {
      orClauses.push({ email: canonicalEmail });
    }
    const existingAccount = await tx.taiKhoan.findFirst({
      where: { OR: orClauses },
      select: { maTaiKhoan: true },
    });
    if (existingAccount) {
      throw new BadRequestException(
        'Email này đã có tài khoản trên hệ thống. Không thể tạo tài khoản trùng lặp.',
      );
    }

    const quota = await computeCompanySeatQuota(
      tx,
      invite.maCongTy,
      invite.maLoiMoi,
    );
    if (!quota.canInviteMore) {
      throw new BadRequestException(
        `Doanh nghiệp đã đạt giới hạn tối đa ${quota.maxSeats} tài khoản HR theo gói ${quota.tierName}. Vui lòng liên hệ Owner nâng cấp gói.`,
      );
    }

    const claimed = await tx.teamInvite.updateMany({
      where: {
        maLoiMoi: invite.maLoiMoi,
        trangThai: 'PENDING',
        expiresAt: { gt: now },
      },
      data: { trangThai: 'ACCEPTED', acceptedAt: now },
    });
    if (claimed.count !== 1) {
      throw new BadRequestException('Lời mời này vừa được xử lý trước đó.');
    }

    const account = await tx.taiKhoan.create({
      data: {
        email: normalizedEmail,
        canonicalEmail,
        matKhau: hashedPassword,
        tenNguoiDung: fullName,
        sdt: phone,
        vaiTro: 'NHATUYENDUNG',
        trangThai: 'HOATDONG',
        emailVerifiedAt: now,
      },
    });

    const recruiter = await tx.nhaTuyenDung.create({
      data: {
        maTaiKhoan: account.maTaiKhoan,
        maCongTy: invite.maCongTy,
        hoTen: fullName,
        chucVu: title,
        soDienThoai: phone,
        vaiTroTrongCongTy: 'RECRUITER',
      },
    });

    return { account, recruiter, company: invite.congTy };
  });

  const payload = {
    sub: created.account.maTaiKhoan,
    role: created.account.vaiTro,
    status: 'HOATDONG',
    name: created.account.tenNguoiDung,
    email: created.account.email,
  };

  void auditLog?.record({
    action: 'ACCEPT_TEAM_INVITE',
    module: 'AUTH',
    entityType: 'ACCOUNT',
    entityId: created.account.maTaiKhoan,
    actorId: created.account.maTaiKhoan,
    actorEmail: created.account.email,
    actorRole: 'NHATUYENDUNG',
    summary: `HR ${created.account.email} chấp nhận lời mời gia nhập doanh nghiệp "${created.company.tenCongTy}".`,
  });

  return {
    access_token: await jwtService.signAsync(payload),
    user: {
      id: created.account.maTaiKhoan,
      sub: created.account.maTaiKhoan,
      email: created.account.email,
      name: created.account.tenNguoiDung,
      role: 'NHATUYENDUNG',
      status: 'HOATDONG',
      companyName: created.company.tenCongTy,
      companySlug: created.company.slug,
      companyRole: 'RECRUITER' as const,
    },
  };
}
