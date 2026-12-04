import {
  Injectable,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';
import type { Observable } from 'rxjs';
import { setRequestContextActor } from './request-context.util';

interface RequestWithAuthUser {
  user?: {
    id?: string;
    sub?: string;
    email?: string;
    role?: string;
  };
}

@Injectable()
export class RequestContextActorInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() === 'http') {
      const req = context.switchToHttp().getRequest<RequestWithAuthUser>();
      const user = req?.user;
      if (user) {
        setRequestContextActor({
          actorId: user.id ?? user.sub ?? null,
          actorEmail: user.email ?? null,
          actorRole: user.role ?? null,
        });
      }
    }
    return next.handle();
  }
}
