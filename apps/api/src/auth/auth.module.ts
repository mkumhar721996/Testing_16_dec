import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './jwt-auth.guard';
import { Auth0TokenVerifier, TOKEN_VERIFIER } from './token-verifier';

@Module({
  providers: [
    { provide: TOKEN_VERIFIER, useClass: Auth0TokenVerifier },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
  exports: [TOKEN_VERIFIER],
})
export class AuthModule {}
