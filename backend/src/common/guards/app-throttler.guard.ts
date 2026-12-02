import {
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ThrottlerGuard, type ThrottlerLimitDetail } from '@nestjs/throttler';

function formatVietnameseWaitTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins > 0 && secs > 0) return `${mins} phút ${secs} giây`;
  if (mins > 0) return `${mins} phút`;
  return `${secs} giây`;
}

/**
 * Custom ThrottlerGuard ưu tiên lấy IP thật của client khi chạy sau
 * Cloudflare Tunnel / Reverse Proxy (cf-connecting-ip -> x-forwarded-for -> req.ip).
 */
@Injectable()
export class AppThrottlerGuard extends ThrottlerGuard {
  protected getTracker(req: Record<string, any>): Promise<string> {
    const headers = (req?.headers ?? {}) as Record<
      string,
      string | string[] | undefined
    >;

    const cfIp = headers['cf-connecting-ip'];
    if (typeof cfIp === 'string' && cfIp.trim()) {
      return Promise.resolve(cfIp.trim());
    }

    const forwarded = headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.trim()) {
      const firstIp = forwarded.split(',')[0]?.trim();
      if (firstIp) {
        return Promise.resolve(firstIp);
      }
    }

    const ips = req?.ips as string[] | undefined;
    if (Array.isArray(ips) && ips.length > 0 && ips[0]) {
      return Promise.resolve(ips[0]);
    }

    const socket = req?.socket as { remoteAddress?: unknown } | undefined;
    const remoteAddress =
      typeof socket?.remoteAddress === 'string'
        ? socket.remoteAddress
        : undefined;
    const fallbackIp =
      (typeof req?.ip === 'string' && req.ip) || remoteAddress || 'unknown';

    return Promise.resolve(fallbackIp);
  }

  protected throwThrottlingException(
    _context: ExecutionContext,
    throttlerLimitDetail: ThrottlerLimitDetail,
  ): Promise<void> {
    const rawSeconds =
      throttlerLimitDetail.timeToBlockExpire ||
      throttlerLimitDetail.timeToExpire ||
      Math.ceil(throttlerLimitDetail.ttl / 1000) ||
      60;
    const retryAfterSeconds = Math.max(1, Math.ceil(rawSeconds));
    const waitLabel = formatVietnameseWaitTime(retryAfterSeconds);

    throw new HttpException(
      {
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
        code: 'RATE_LIMITED',
        retryAfterSeconds,
        message: `Bạn đã gửi yêu cầu quá nhiều lần. Vui lòng thử lại sau ${waitLabel}.`,
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
