import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthGuard } from './auth.guard';
import { JoseTokenVerifier } from './jose-token-verifier';
import { TOKEN_VERIFIER } from './token-verifier';

@Global()
@Module({
  providers: [
    { provide: TOKEN_VERIFIER, useClass: JoseTokenVerifier },
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
  exports: [TOKEN_VERIFIER],
})
export class AuthModule {}
