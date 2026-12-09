import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const CLEANUP_INTERVAL_MS = 60 * 60 * 1000;
const EXPIRED_RETENTION_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class PendingRegistrationCleanupService
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PendingRegistrationCleanupService.name);
  private timer: NodeJS.Timeout | null = null;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit(): void {
    if (process.env.NODE_ENV === 'test') return;
    this.timer = setInterval(() => {
      void this.cleanupExpired();
    }, CLEANUP_INTERVAL_MS);
    this.timer.unref?.();
  }

  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async cleanupExpired(): Promise<number> {
    try {
      const cutoff = new Date(Date.now() - EXPIRED_RETENTION_MS);
      const res = await this.prisma.pendingRegistration.deleteMany({
        where: { expiresAt: { lt: cutoff } },
      });
      if (res.count > 0) {
        this.logger.log(
          `Đã dọn ${res.count} phiên đăng ký tạm hết hạn khỏi PENDING_REGISTRATION.`,
        );
      }
      return res.count;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      this.logger.warn(`Không thể dọn PENDING_REGISTRATION hết hạn: ${msg}`);
      return 0;
    }
  }
}
