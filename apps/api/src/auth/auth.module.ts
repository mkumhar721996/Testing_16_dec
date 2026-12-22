import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Pool } from 'pg';
import { AuthGuard } from './auth.guard';
import { PgCareTeamDirectory } from './pg-care-team.directory';
import { CARE_TEAM_DIRECTORY, RecordAccessPolicy } from './record-access.policy';
import { JoseTokenVerifier, TokenVerifier } from './token-verifier';

@Global()
@Module({
  providers: [
    { provide: TokenVerifier, useClass: JoseTokenVerifier },
    { provide: CARE_TEAM_DIRECTORY, useFactory: (pool: Pool) => new PgCareTeamDirectory(pool), inject: [Pool] },
    { provide: APP_GUARD, useClass: AuthGuard },
    RecordAccessPolicy,
  ],
  exports: [TokenVerifier, RecordAccessPolicy],
})
export class AuthModule {}
