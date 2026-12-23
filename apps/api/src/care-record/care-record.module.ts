import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CareRecordController } from './care-record.controller';
import { CareRecordRepository } from './care-record.repository';
import { CareRecordService } from './care-record.service';
import { PgCareRecordRepository } from './pg-care-record.repository';

@Module({
  imports: [AuthModule],
  controllers: [CareRecordController],
  providers: [CareRecordService, { provide: CareRecordRepository, useClass: PgCareRecordRepository }],
})
export class CareRecordModule {}
