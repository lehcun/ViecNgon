import {
  BadRequestException,
  ConflictException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { MailerService } from '@nestjs-modules/mailer';
import type { TeamInviteItem } from '@viecngon/types';
import { randomBytes } from 'crypto';
import type { AuditLogService } from '../audit/audit-log.service';
import { getFrontendBaseUrl, hashResetToken } from '../auth/auth.helper';
import {
  assertEmployerOwner,
  getEmployerContext,
} from '../common/utils/employer-scope.helper';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateTeamInviteDto } from './dto/team-management.dto';
import {
  computeCompanySeatQuota,
  isPrismaErrorCode,
} from './recruiter-seat-limit.helper';

const INVITE_TTL_MS = 24 * 60 * 60 * 1000; // 24 giờ

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function createTeamInviteHelper(
  prisma: PrismaService,
  mailerService: MailerService | undefined,
  auditLog: AuditLogService | undefined,
  logger: Logger,
  userId: string,
  dto: CreateTeamInviteDto,
): Promise<TeamInviteItem> {
  const ctx = await getEmployerContext(prisma, userId);
  assertEmployerOwner(ctx, 'mời thêm nhân sự HR vào doanh nghiệp');

  const email = dto.email.trim().toLowerCase().slice(0, 100);
  const rawToken = randomBytes(32).toString('hex');
  const tokenHash = hashResetToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + INVITE_TTL_MS);

  const created = await prisma
    .$transaction(
      async (tx) => {
        const existingAccount = await tx.taiKhoan.findUnique({
          where: { email },
          select: { maTaiKhoan: true },
        });
        if (existingAccount) {
          throw new BadRequestException(
            'Email này đã được đăng ký tài khoản trên hệ thống ViecNgon.',
          );
        }

        const existingInvite = await tx.teamInvite.findFirst({
          where: {
            maCongTy: ctx.maCongTy,
            email,
            trangThai: 'PENDING',
            expiresAt: { gt: now },
          },
          select: { maLoiMoi: true },
        });
        if (existingInvite) {
          throw new BadRequestException(
            'Email này hiện đã có một lời mời đang chờ xác nhận trong 24 giờ.',
          );
        }

        const quota = await computeCompanySeatQuota(tx, ctx.maCongTy);
        if (!quota.canInviteMore) {
          throw new BadRequestException(
            `Doanh nghiệp đã sử dụng ${quota.usedSeats}/${quota.maxSeats} tài khoản HR theo gói ${quota.tierName}. Vui lòng nâng cấp gói để mời thêm nhân sự.`,
          );
        }

        return tx.teamInvite.create({
          data: {
            maCongTy: ctx.maCongTy,
            maNtdMoi: ctx.maNTD,
            email,
            tokenHash,
            vaiTro: 'RECRUITER',
            trangThai: 'PENDING',
            expiresAt,
          },
          include: {
            congTy: { select: { tenCongTy: true } },
            nguoiMoi: {
              select: { hoTen: true, taiKhoan: { select: { email: true } } },
            },
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    )
    .catch((error: unknown) => {
      if (isPrismaErrorCode(error, 'P2034')) {
        throw new ConflictException(
          'Hệ thống đang xử lý lời mời khác của doanh nghiệp, vui lòng thử lại.',
        );
      }
      throw error;
    });

  const inviteUrl = `${getFrontendBaseUrl()}/employer/accept-invite?token=${encodeURIComponent(rawToken)}`;
  const companyName = created.congTy.tenCongTy || 'Quý doanh nghiệp';
  const inviterName =
    created.nguoiMoi?.hoTen?.trim() ||
    created.nguoiMoi?.taiKhoan?.email ||
    'Owner doanh nghiệp';

  if (mailerService) {
    try {
      await mailerService.sendMail({
        to: email,
        subject: `[ViecNgon] Lời mời tham gia đội ngũ tuyển dụng của ${companyName}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a; line-height: 1.6;">
            <h2 style="margin: 0 0 12px;">Lời mời tham gia đội ngũ HR trên ViecNgon</h2>
            <p><strong>${escapeHtml(inviterName)}</strong> đã mời bạn tham gia quản lý tuyển dụng cho doanh nghiệp <strong>${escapeHtml(companyName)}</strong> với vai trò <strong>Recruiter</strong>.</p>
            <div style="margin: 24px 0;">
              <a href="${inviteUrl}" style="display: inline-block; background: #2563eb; color: #ffffff; text-decoration: none; font-weight: 700; padding: 12px 24px; border-radius: 8px;">Chấp nhận lời mời &amp; Tạo tài khoản</a>
            </div>
            <p style="font-size: 13px; color: #64748b;">Liên kết này có hiệu lực trong vòng <strong>24 giờ</strong>.</p>
          </div>
        `,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'SMTP error';
      logger.warn(`Không thể gửi email mời HR tới ${email}: ${msg}`);
    }
  }

  void auditLog?.record({
    action: 'CREATE_TEAM_INVITE',
    module: 'USER',
    entityType: 'TEAM_INVITE',
    entityId: created.maLoiMoi,
    actorId: userId,
    summary: `Mời ${email} tham gia đội ngũ HR của "${companyName}" (hạn 24h).`,
  });

  return {
    id: created.maLoiMoi,
    email: created.email,
    role: 'RECRUITER',
    status: 'PENDING',
    expiresAt: created.expiresAt.toISOString(),
    createdAt: created.createdAt.toISOString(),
    invitedByName: inviterName,
  };
}

export async function revokeTeamInviteHelper(
  prisma: PrismaService,
  auditLog: AuditLogService | undefined,
  userId: string,
  inviteId: string,
): Promise<{ message: string }> {
  const ctx = await getEmployerContext(prisma, userId);
  assertEmployerOwner(ctx, 'thu hồi lời mời HR');

  const invite = await prisma.teamInvite.findFirst({
    where: { maLoiMoi: inviteId, maCongTy: ctx.maCongTy },
    select: { maLoiMoi: true, email: true, trangThai: true },
  });
  if (!invite) {
    throw new NotFoundException(
      'Không tìm thấy lời mời thuộc công ty của bạn.',
    );
  }
  if (invite.trangThai !== 'PENDING') {
    throw new BadRequestException('Chỉ có thể thu hồi lời mời đang chờ.');
  }

  const res = await prisma.teamInvite.updateMany({
    where: {
      maLoiMoi: invite.maLoiMoi,
      maCongTy: ctx.maCongTy,
      trangThai: 'PENDING',
    },
    data: { trangThai: 'REVOKED', revokedAt: new Date() },
  });
  if (res.count === 0) {
    throw new BadRequestException('Chỉ có thể thu hồi lời mời đang chờ.');
  }

  void auditLog?.record({
    action: 'REVOKE_TEAM_INVITE',
    module: 'USER',
    entityType: 'TEAM_INVITE',
    entityId: invite.maLoiMoi,
    actorId: userId,
    summary: `Thu hồi lời mời HR gửi tới ${invite.email}.`,
  });

  return { message: `Đã thu hồi lời mời gửi tới ${invite.email}.` };
}
