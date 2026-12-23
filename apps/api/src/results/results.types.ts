export type ResultType = 'lab' | 'test';

export interface LabResult {
  id: string;
  patientId: string;
  name: string;
  type: ResultType;
  takenOn: string;
  value: string;
  flag: 'in_range' | 'out_of_range';
  reviewedBy: string | null;
  reviewedAt: string | null;
  comment: string | null;
}

export type PatientResultDto = Omit<LabResult, 'patientId' | 'reviewedBy' | 'reviewedAt'> & {
  reviewedBy: string;
  reviewedAt: string;
};
