import { CanActivate, ExecutionContext, Inject, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from './auth.decorators';
import { AuthUser } from './auth.types';
import { TOKEN_VERIFIER, TokenVerifier } from './token-verifier';

@Injectable()
export class AuthGuard implements CanActivate {
  private readonly logger = new Logger(AuthGuard.name);

  constructor(
    private readonly reflector: Reflector,
    @Inject(TOKEN_VERIFIER) private readonly verifier: TokenVerifier,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<{ headers: Record<string, string | undefined>; user?: AuthUser; url?: string; route?: { path?: string } }>();
    const [scheme, token] = (request.headers.authorization ?? '').split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) throw new UnauthorizedException();
    try {
      request.user = await this.verifier.verify(token);
    } catch (err) {
      // Never log the token; the error name separates bad tokens from a JWKS or issuer/audience outage.
      this.logger.warn({
        event: 'auth.token_verification_failed',
        reason: err instanceof Error ? err.name : 'unknown',
        route: request.route?.path ?? request.url,
      });
      throw new UnauthorizedException();
    }
    return true;
  }
}
