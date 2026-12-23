import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { PrescriptionsModule } from './prescriptions/prescriptions.module';

@Module({
  imports: [DatabaseModule, HealthModule, PrescriptionsModule],
})
export class AppModule {}
