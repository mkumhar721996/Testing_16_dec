import { Module } from '@nestjs/common';
import { ALLERGY_READER, AllergyReader, UnavailableAllergyReader } from './allergy-reader';
import { InteractionChecker } from './interaction-checker.service';
import { PrescriptionsController } from './prescriptions.controller';
import { PrescriptionsRepository } from './prescriptions.repository';
import { PrescriptionsService } from './prescriptions.service';

@Module({
  controllers: [PrescriptionsController],
  providers: [
    PrescriptionsRepository,
    { provide: ALLERGY_READER, useClass: UnavailableAllergyReader },
    {
      provide: InteractionChecker,
      useFactory: (repo: PrescriptionsRepository) => new InteractionChecker(repo),
      inject: [PrescriptionsRepository],
    },
    {
      provide: PrescriptionsService,
      useFactory: (repo: PrescriptionsRepository, checker: InteractionChecker, allergies: AllergyReader) =>
        new PrescriptionsService(repo, checker, allergies),
      inject: [PrescriptionsRepository, InteractionChecker, ALLERGY_READER],
    },
  ],
})
export class PrescriptionsModule {}
