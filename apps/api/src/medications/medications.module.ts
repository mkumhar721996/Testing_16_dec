import { Module } from '@nestjs/common';
import { MedicationAccessPolicy } from './medication-access.policy';
import { MedicationRepository } from './medication.repository';
import { MedicationsController } from './medications.controller';
import { MedicationsService } from './medications.service';
import { PgMedicationRepository } from './pg-medication.repository';

@Module({
  controllers: [MedicationsController],
  providers: [
    MedicationsService,
    MedicationAccessPolicy,
    { provide: MedicationRepository, useClass: PgMedicationRepository },
  ],
})
export class MedicationsModule {}
