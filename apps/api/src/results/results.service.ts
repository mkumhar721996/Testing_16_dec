import { Inject, Injectable } from '@nestjs/common';
import { RESULTS_REPOSITORY, ResultsRepository } from './results.repository';
import { LabResult, PatientResultDto } from './results.types';

type ReviewedResult = LabResult & { reviewedBy: string; reviewedAt: string };

const isReviewed = (r: LabResult): r is ReviewedResult => Boolean(r.reviewedAt && r.reviewedBy);

@Injectable()
export class ResultsService {
  constructor(@Inject(RESULTS_REPOSITORY) private readonly repository: ResultsRepository) {}

  /** A result is released to the patient only once a clinician has reviewed it. */
  async listReviewedForPatient(patientId: string): Promise<PatientResultDto[]> {
    const rows = await this.repository.findByPatient(patientId);
    return rows
      .filter(isReviewed)
      .map(({ patientId: _patientId, ...dto }): PatientResultDto => dto)
      .sort((a, b) => b.takenOn.localeCompare(a.takenOn));
  }
}
