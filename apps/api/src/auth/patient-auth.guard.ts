import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';

/**
 * Requires an authenticated patient. `request.auth.sub` is the validated Auth0 subject, set by
 * the Identity epic's token validation; until that exists every request is refused (fail closed).
 */
@Injectable()
export class PatientAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    if (!request.auth?.sub) throw new UnauthorizedException();
    return true;
  }
}
