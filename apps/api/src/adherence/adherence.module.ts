import { Injectable, Module } from '@nestjs/common';
import { AdherenceController } from './adherence.controller';
import { ADHERENCE_TIMEZONE, AdherenceService } from './adherence.service';
import { Medication } from './adherence.types';
import { SystemClock } from './clock';
import { InMemoryDoseMarkRepository } from './in-memory-dose-mark.repository';
import { Clock, DoseMarkRepository, MedicationListPort } from './ports';

/** Empty until Clinical Care & Medications delivers the doctor-set list. */
@Injectable()
export class EmptyMedicationList extends MedicationListPort {
  async listForPatient(_patientId: string): Promise<Medication[]> {
    return [];
  }
}

@Module({
  controllers: [AdherenceController],
  providers: [
    AdherenceService,
    { provide: MedicationListPort, useClass: EmptyMedicationList },
    { provide: DoseMarkRepository, useClass: InMemoryDoseMarkRepository },
    { provide: Clock, useClass: SystemClock },
    { provide: ADHERENCE_TIMEZONE, useValue: process.env.ADHERENCE_TIMEZONE ?? 'UTC' },
  ],
})
export class AdherenceModule {}
