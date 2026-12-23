import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthedRequest } from './auth.guard';
import { Role } from './principal';
import { ROLES_KEY } from './roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [context.getHandler(), context.getClass()]);
    const principal = context.switchToHttp().getRequest<AuthedRequest>().principal;
    if (roles && (!principal || !roles.includes(principal.role))) {
      throw new ForbiddenException('Your role cannot do this');
    }
    return true;
  }
}
