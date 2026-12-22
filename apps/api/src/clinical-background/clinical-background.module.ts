import { Module } from '@nestjs/common';
import { Pool } from 'pg';
import { ClinicalBackgroundController } from './clinical-background.controller';
import { CLINICAL_BACKGROUND_REPOSITORY, PATIENT_DIRECTORY } from './clinical-background.repository';
import { ClinicalBackgroundService } from './clinical-background.service';
import { PgClinicalBackgroundRepository } from './pg-clinical-background.repository';

@Module({
  controllers: [ClinicalBackgroundController],
  providers: [
    ClinicalBackgroundService,
    {
      provide: CLINICAL_BACKGROUND_REPOSITORY,
      useFactory: (pool: Pool) => new PgClinicalBackgroundRepository(pool),
      inject: [Pool],
    },
    // No patient store exists yet (STORY-032); the screens fall back to a generic title.
    { provide: PATIENT_DIRECTORY, useValue: { getDisplayName: async () => null } },
  ],
})
export class ClinicalBackgroundModule {}
