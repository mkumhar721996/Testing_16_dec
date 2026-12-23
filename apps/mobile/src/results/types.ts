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

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** '2026-12-19' to '19 Dec 2026' (no Intl dependency on the device). */
export function formatDate(iso: string): string {
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}
