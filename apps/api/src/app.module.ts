import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module';
import { PrivacyRequestsModule } from './privacy-requests/privacy-requests.module';

@Module({
  imports: [HealthModule, PrivacyRequestsModule],
})
export class AppModule {}
