export type ResultType = 'lab' | 'test';

export interface PatientResult {
  id: string;
  name: string;
  type: ResultType;
  takenOn: string;
  value: string;
  flag: 'in_range' | 'out_of_range';
  reviewedBy: string;
  reviewedAt: string;
  comment: string | null;
}

export const typeLabel = (type: ResultType) => (type === 'lab' ? 'Lab result' : 'Test result');
export const flagLabel = (flag: PatientResult['flag']) => (flag === 'in_range' ? 'In range' : 'Out of range');

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export const formatDate = (iso: string) => dateFormat.format(new Date(iso));
