import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';

/**
 * Deny by default: a request passes only when an earlier step (the Auth0 token guard, ADR-0007)
 * has put a CurrentUser on `request.user`.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    if (!request.user) {
      throw new UnauthorizedException('Sign in to continue.');
    }
    return true;
  }
}
