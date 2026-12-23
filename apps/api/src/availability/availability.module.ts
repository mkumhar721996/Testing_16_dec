import { Module } from '@nestjs/common';
import { Pool } from 'pg';
import { DATABASE_POOL } from '../database/database.module';
import { APPOINTMENT_READER, NoAppointmentsReader } from './appointment-reader';
import { AvailabilityController } from './availability.controller';
import { AVAILABILITY_REPOSITORY } from './availability.repository';
import { AvailabilityService } from './availability.service';
import { PgAvailabilityRepository } from './pg-availability.repository';

@Module({
  controllers: [AvailabilityController],
  providers: [
    AvailabilityService,
    {
      provide: AVAILABILITY_REPOSITORY,
      inject: [DATABASE_POOL],
      useFactory: (pool: Pool) => new PgAvailabilityRepository(pool),
    },
    { provide: APPOINTMENT_READER, useClass: NoAppointmentsReader },
  ],
  exports: [AvailabilityService],
})
export class AvailabilityModule {}
