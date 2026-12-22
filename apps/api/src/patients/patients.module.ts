import { Module } from '@nestjs/common';
import { PatientRepository } from './patient.repository';
import { PatientsController } from './patients.controller';
import { PatientsService } from './patients.service';
import { PgPatientRepository } from './pg-patient.repository';

@Module({
  controllers: [PatientsController],
  providers: [PatientsService, { provide: PatientRepository, useClass: PgPatientRepository }],
})
export class PatientsModule {}
