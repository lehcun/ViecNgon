import { Global, Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { AuditLogService } from './audit-log.service';
import { RequestContextActorInterceptor } from './request-context-actor.interceptor';

@Global()
@Module({
  providers: [
    AuditLogService,
    {
      provide: APP_INTERCEPTOR,
      useClass: RequestContextActorInterceptor,
    },
  ],
  exports: [AuditLogService],
})
export class AuditModule {}
