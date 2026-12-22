import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthGuard } from './auth.guard';
import { RolesGuard } from './roles.guard';
import { Auth0TokenVerifier, readAuth0Settings, TokenVerifier } from './token-verifier';

@Module({
  providers: [
    { provide: TokenVerifier, useFactory: () => new Auth0TokenVerifier(readAuth0Settings()) },
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
  exports: [TokenVerifier],
})
export class AuthModule {}
