import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { HealthModule } from './health/health.module';
import { MfaModule } from './mfa/mfa.module';

@Module({
  imports: [AuthModule, HealthModule, MfaModule],
})
export class AppModule {}
