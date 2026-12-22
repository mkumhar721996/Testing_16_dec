import { Module } from '@nestjs/common';
import { Auth0ManagementClient, HttpAuth0ManagementClient } from './auth0-management.client';
import { MfaController } from './mfa.controller';
import { MfaService } from './mfa.service';

@Module({
  controllers: [MfaController],
  providers: [MfaService, { provide: Auth0ManagementClient, useClass: HttpAuth0ManagementClient }],
})
export class MfaModule {}
