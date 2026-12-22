import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module';
import { RecordsModule } from './records/records.module';

@Module({
  imports: [HealthModule, RecordsModule],
})
export class AppModule {}
