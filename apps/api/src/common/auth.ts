import {
  CanActivate, createParamDecorator, ExecutionContext, Injectable, SetMetadata, UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SupabaseService } from '../supabase.js';

export interface AuthUser {
  id: string;
  email?: string;
  token: string;
}

const PUBLIC_KEY = 'isPublic';

/** Ruta accesible sin sesión. Si llega un token, se valida igualmente. */
export const Public = () => SetMetadata(PUBLIC_KEY, true);

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): AuthUser | undefined => ctx.switchToHttp().getRequest().user,
);

// Global: toda ruta exige sesión salvo que se marque con @Public()
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly supabase: SupabaseService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const isPublic = this.reflector.getAllAndOverride<boolean>(PUBLIC_KEY, [ctx.getHandler(), ctx.getClass()]);
    const header: string | undefined = req.headers.authorization;

    if (!header) {
      if (isPublic) return true;
      throw new UnauthorizedException('auth_required');
    }
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) throw new UnauthorizedException('invalid_token');

    const { data, error } = await this.supabase.client().auth.getClaims(token);
    const claims = data?.claims;
    if (error || !claims?.sub || claims.role !== 'authenticated') {
      throw new UnauthorizedException('invalid_token');
    }
    req.user = { id: claims.sub, email: claims.email, token } satisfies AuthUser;
    return true;
  }
}
