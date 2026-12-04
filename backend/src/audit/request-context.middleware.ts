import { randomUUID } from 'node:crypto';
import { Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { extractClientIp, runWithRequestContext } from './request-context.util';

@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction): void {
    const rawUserAgent = req.headers['user-agent'];
    const userAgent =
      typeof rawUserAgent === 'string' && rawUserAgent.trim()
        ? rawUserAgent.trim().slice(0, 300)
        : null;

    runWithRequestContext(
      {
        requestId: randomUUID(),
        ipAddress: extractClientIp(req),
        userAgent,
      },
      next,
    );
  }
}
