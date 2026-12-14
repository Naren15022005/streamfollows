import { CanActivate, ExecutionContext, HttpException, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

const LIMIT_KEY = 'rateLimit';
const WINDOW_MS = 60_000;
const DEFAULT_LIMIT = 120;

/** Peticiones por minuto permitidas por IP */
export const RateLimit = (limit: number) => SetMetadata(LIMIT_KEY, limit);

// Ventana fija en memoria: cada instancia cuenta por separado.
// Para un límite global hay que pasar a Redis.
@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly hits = new Map<string, { count: number; reset: number }>();

  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const limit =
      this.reflector.getAllAndOverride<number>(LIMIT_KEY, [ctx.getHandler(), ctx.getClass()]) ?? DEFAULT_LIMIT;
    const key = `${ctx.switchToHttp().getRequest().ip}:${ctx.getClass().name}.${ctx.getHandler().name}`;
    const now = Date.now();

    let entry = this.hits.get(key);
    if (!entry || entry.reset <= now) {
      // Purga para que el mapa no crezca sin fin
      if (this.hits.size > 10_000) {
        for (const [k, v] of this.hits) if (v.reset <= now) this.hits.delete(k);
      }
      entry = { count: 0, reset: now + WINDOW_MS };
      this.hits.set(key, entry);
    }
    if (++entry.count > limit) throw new HttpException('rate_limited', 429);
    return true;
  }
}
