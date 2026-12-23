import { Module } from '@nestjs/common';
import { AuthGuard } from './auth.guard';
import { RolesGuard } from './roles.guard';
import { JoseTokenVerifier, TokenVerifier } from './token-verifier';

@Module({
  providers: [{ provide: TokenVerifier, useClass: JoseTokenVerifier }, AuthGuard, RolesGuard],
  exports: [TokenVerifier, AuthGuard, RolesGuard],
})
export class AuthModule {}
