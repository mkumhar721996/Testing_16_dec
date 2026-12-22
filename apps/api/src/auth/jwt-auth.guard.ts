import { CanActivate, ExecutionContext, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { jwtVerify, JWTPayload, JWTVerifyGetKey } from 'jose';
import { AUTH_KEY_RESOLVER, AUTH_SETTINGS, AuthSettingsReader } from './auth.config';
import { AuthUser, Role } from './auth-user';
import { IS_PUBLIC_KEY } from './public.decorator';

const ROLES: readonly Role[] = ['patient', 'clinician', 'admin'];
const STAFF_ROLES: readonly Role[] = ['clinician', 'admin'];

/** Deny-by-default: every route needs a valid Auth0 access token unless marked @Public(). */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(AUTH_SETTINGS) private readonly settings: AuthSettingsReader,
    @Inject(AUTH_KEY_RESOLVER) private readonly keys: JWTVerifyGetKey,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
      user?: AuthUser;
    }>();
    const token = this.bearerToken(request.headers.authorization);
    const { domain, audience, rolesClaim } = this.settings();
    if (!token || !domain || !audience) throw new UnauthorizedException();

    let payload: JWTPayload;
    try {
      ({ payload } = await jwtVerify(token, this.keys, {
        issuer: `https://${domain}/`,
        audience,
        algorithms: ['RS256'],
      }));
    } catch {
      throw new UnauthorizedException();
    }
    if (!payload.sub) throw new UnauthorizedException();

    const claimed = payload[rolesClaim];
    const roles = (Array.isArray(claimed) ? claimed : []).filter((role): role is Role =>
      ROLES.includes(role),
    );
    const amr = Array.isArray(payload.amr) ? payload.amr : [];
    const mfa = amr.includes('mfa');
    // Defence in depth: staff must have completed a second factor, whatever the tenant rules say.
    if (roles.some((role) => STAFF_ROLES.includes(role)) && !mfa) {
      throw new UnauthorizedException();
    }

    request.user = { sub: payload.sub, roles, mfa };
    return true;
  }

  private bearerToken(header: string | undefined): string | undefined {
    const [scheme, token] = header?.split(' ') ?? [];
    return scheme?.toLowerCase() === 'bearer' && token ? token : undefined;
  }
}
