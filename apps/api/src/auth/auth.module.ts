import { Module } from '@nestjs/common';
import { AuthGuard } from './auth.guard';
import { RolesGuard } from './roles.guard';
import { Auth0TokenVerifier, TokenVerifier } from './token-verifier';

@Module({
  providers: [{ provide: TokenVerifier, useClass: Auth0TokenVerifier }, AuthGuard, RolesGuard],
  exports: [TokenVerifier, AuthGuard, RolesGuard],
})
export class AuthModule {}
