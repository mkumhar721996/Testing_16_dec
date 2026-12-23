import { ResultsService } from './results.service';
import { LabResult } from './results.types';

const base: LabResult = {
  id: 'r1',
  patientId: 'p1',
  name: 'Full blood count',
  type: 'lab',
  takenOn: '2026-12-18',
  value: 'Haemoglobin 128 g/L',
  flag: 'in_range',
  reviewedBy: 'Dr. Priya Nair',
  reviewedAt: '2026-12-19',
  comment: 'Within normal limits. No action needed.',
};
const reviewed = base;
const unreviewed: LabResult = { ...base, id: 'r2', reviewedBy: null, reviewedAt: null };
const noReviewer: LabResult = { ...base, id: 'r3', reviewedBy: null };
const noDate: LabResult = { ...base, id: 'r4', reviewedAt: null };

function serviceWith(rows: LabResult[]) {
  return new ResultsService({ findByPatient: jest.fn().mockResolvedValue(rows) });
}

describe('ResultsService', () => {
  it('returns a reviewed result without the patient id', async () => {
    const out = await serviceWith([reviewed, unreviewed]).listReviewedForPatient('p1');
    expect(out.map((r) => r.id)).toContain(reviewed.id);
    expect(out[0]).toMatchObject({
      reviewedBy: 'Dr. Priya Nair',
      comment: 'Within normal limits. No action needed.',
    });
    expect(out[0]).not.toHaveProperty('patientId');
  });

  it('never returns a result that is not fully reviewed', async () => {
    const out = await serviceWith([unreviewed, noReviewer, noDate, reviewed]).listReviewedForPatient('p1');
    expect(out.map((r) => r.id)).toEqual(['r1']);
  });

  it('returns an empty list when all results are pending', async () => {
    expect(await serviceWith([unreviewed]).listReviewedForPatient('p-only-pending')).toEqual([]);
  });

  it('sorts newest taken first', async () => {
    const older: LabResult = { ...base, id: 'old', takenOn: '2024-03-11' };
    const out = await serviceWith([older, reviewed]).listReviewedForPatient('p1');
    expect(out.map((r) => r.id)).toEqual(['r1', 'old']);
  });
});
