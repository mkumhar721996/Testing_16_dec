import { CanActivate, ExecutionContext, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { Principal } from './record.types';

export const PRINCIPAL_RESOLVER = Symbol('PRINCIPAL_RESOLVER');

export interface RequestLike {
  headers: Record<string, string | string[] | undefined>;
  principal?: Principal;
}

/** Turns an Auth0-validated request into a Principal. Supplied by the Identity, Roles & Access epic. */
export interface PrincipalResolver {
  resolve(req: RequestLike): Principal | null | Promise<Principal | null>;
}

/** Refuses every request until the Identity epic supplies the real resolver. */
export class DenyAllPrincipalResolver implements PrincipalResolver {
  resolve(): null {
    return null;
  }
}

@Injectable()
export class PrincipalGuard implements CanActivate {
  constructor(@Inject(PRINCIPAL_RESOLVER) private readonly resolver: PrincipalResolver) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<RequestLike>();
    const principal = await this.resolver.resolve(req);
    if (!principal) throw new UnauthorizedException();
    req.principal = principal;
    return true;
  }
}
