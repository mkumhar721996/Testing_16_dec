import { Controller, Get, UseGuards } from '@nestjs/common';
import { CurrentPatient } from '../auth/current-patient.decorator';
import { PatientAuthGuard } from '../auth/patient-auth.guard';
import { ResultsService } from './results.service';
import { PatientResultDto } from './results.types';

@Controller('results')
@UseGuards(PatientAuthGuard)
export class ResultsController {
  constructor(private readonly results: ResultsService) {}

  @Get('mine')
  mine(@CurrentPatient() patientId: string): Promise<PatientResultDto[]> {
    return this.results.listReviewedForPatient(patientId);
  }
}
