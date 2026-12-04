import { AsyncLocalStorage } from 'node:async_hooks';
import type { Request } from 'express';

export interface RequestContextStore {
  requestId: string;
  ipAddress: string | null;
  userAgent: string | null;
  actorId?: string | null;
  actorEmail?: string | null;
  actorRole?: string | null;
}

const requestContextStorage = new AsyncLocalStorage<RequestContextStore>();

function normalizeIp(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/^::ffff:/i, '');
  return trimmed ? trimmed.slice(0, 64) : null;
}

export function extractClientIp(req: Request): string | null {
  const cfIp = req.headers['cf-connecting-ip'];
  if (typeof cfIp === 'string' && cfIp.trim()) {
    return normalizeIp(cfIp);
  }
  if (Array.isArray(cfIp) && cfIp[0]) {
    return normalizeIp(cfIp[0]);
  }

  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return normalizeIp(forwarded.split(',')[0]);
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return normalizeIp(forwarded[0].split(',')[0]);
  }

  return normalizeIp(req.ip || req.socket?.remoteAddress || null);
}

export function runWithRequestContext(
  store: RequestContextStore,
  fn: () => void,
): void {
  requestContextStorage.run(store, fn);
}

export function getRequestContext(): RequestContextStore | undefined {
  return requestContextStorage.getStore();
}

export function setRequestContextActor(actor: {
  actorId?: string | null;
  actorEmail?: string | null;
  actorRole?: string | null;
}): void {
  const store = requestContextStorage.getStore();
  if (!store) return;
  if (actor.actorId !== undefined) store.actorId = actor.actorId;
  if (actor.actorEmail !== undefined) store.actorEmail = actor.actorEmail;
  if (actor.actorRole !== undefined) store.actorRole = actor.actorRole;
}
