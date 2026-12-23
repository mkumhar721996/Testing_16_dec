import { Module } from '@nestjs/common';
import { CareRecordModule } from './care-record/care-record.module';
import { DatabaseModule } from './db/database.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [DatabaseModule, HealthModule, CareRecordModule],
})
export class AppModule {}
