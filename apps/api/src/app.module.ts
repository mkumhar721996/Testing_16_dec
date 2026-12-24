import { Module } from '@nestjs/common';
import { AdherenceModule } from './adherence/adherence.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [HealthModule, AdherenceModule],
})
export class AppModule {}
