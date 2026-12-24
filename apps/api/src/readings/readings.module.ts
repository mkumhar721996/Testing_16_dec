import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { Clock, SystemClock } from './clock';
import { PostgresReadingsRepository } from './postgres-readings.repository';
import { lazyPool } from './postgres-pool';
import { READINGS_REPOSITORY } from './readings.repository';
import { ReadingsController } from './readings.controller';
import { ReadingsService } from './readings.service';

@Module({
  imports: [AuthModule],
  controllers: [ReadingsController],
  providers: [
    ReadingsService,
    { provide: Clock, useClass: SystemClock },
    { provide: READINGS_REPOSITORY, useFactory: () => new PostgresReadingsRepository(lazyPool(process.env)) },
  ],
})
export class ReadingsModule {}
