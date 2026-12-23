import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Principal } from './principal';
import { TokenVerifier } from './token-verifier';

export type AuthedRequest = { headers: { authorization?: string }; principal?: Principal };

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly verifier: TokenVerifier) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const [scheme, token] = (request.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw new UnauthorizedException('Sign in is required');
    try {
      request.principal = await this.verifier.verify(token);
    } catch {
      throw new UnauthorizedException('Sign in is required');
    }
    return true;
  }
}
