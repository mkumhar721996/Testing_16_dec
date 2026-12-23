import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { AuthUser } from '../auth/auth.types';

/** Runs after AuthGuard: an admin may use any clinician's data, a clinician only their own. */
@Injectable()
export class ClinicianAccessGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ user: AuthUser; params: { id?: string } }>();
    const { user, params } = request;
    if (user.role === 'admin') return true;
    if (user.role === 'clinician' && params.id === user.id) return true;
    throw new ForbiddenException('You can only change your own availability');
  }
}
