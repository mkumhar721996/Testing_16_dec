import { Module } from '@nestjs/common';
import { AuthGuard } from './auth.guard';
import { Auth0TokenVerifier, TOKEN_VERIFIER } from './token-verifier';

@Module({
  providers: [{ provide: TOKEN_VERIFIER, useClass: Auth0TokenVerifier }, AuthGuard],
  exports: [TOKEN_VERIFIER, AuthGuard],
})
export class AuthModule {}
