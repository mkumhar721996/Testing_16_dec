import { AuthUser } from '../auth/roles.decorator';
import { PrescriptionsService } from './prescriptions.service';
import { Prescription } from './types';

const doctor: AuthUser = { sub: 'd1', name: 'Dr. Tomas Weber', roles: ['doctor'] };
const input = { medication: 'Ibuprofen', dose: '200 mg tablet', frequency: 'Once daily', instructions: null };

function setup(hits: { kind: 'medication' | 'allergy'; with: string; message: string }[]) {
  const repo = {
    insert: jest.fn(async (p: Omit<Prescription, 'id' | 'startedAt' | 'status'>) => ({
      ...p,
      id: 'rx1',
      startedAt: '2026-12-23T00:00:00.000Z',
      status: 'active' as const,
    })),
    listByPatient: jest.fn(async () => [{ medication: 'Warfarin' } as Prescription]),
  };
  const checker = { check: jest.fn(async () => hits) };
  const allergies = { listForPatient: jest.fn(async () => [{ name: 'Penicillin (rash)' }]) };
  const service = new PrescriptionsService(repo as never, checker as never, allergies);
  return { repo, checker, allergies, service };
}

describe('PrescriptionsService', () => {
  const hit = { kind: 'medication' as const, with: 'Warfarin', message: 'bleeding' };

  it('saves when nothing interacts', async () => {
    const { service, repo } = setup([]);
    const result = await service.create(doctor, 'p1', { ...input, acknowledgedInteractions: false });
    expect(result).toEqual({ status: 'saved', prescription: expect.objectContaining({ id: 'rx1' }) });
    expect(repo.insert).toHaveBeenCalledWith(
      expect.objectContaining({ patientId: 'p1', prescriberId: 'd1', prescriberName: 'Dr. Tomas Weber' }),
    );
  });

  it('returns an interaction for an existing medication and saves nothing', async () => {
    const { service, repo, checker } = setup([hit]);
    const result = await service.create(doctor, 'p1', { ...input, acknowledgedInteractions: false });
    expect(result).toEqual({
      status: 'interaction',
      interactions: [expect.objectContaining({ kind: 'medication', with: 'Warfarin' })],
    });
    expect(repo.insert).not.toHaveBeenCalled();
    expect(checker.check).toHaveBeenCalledWith('Ibuprofen', [{ medication: 'Warfarin' }], [
      { name: 'Penicillin (rash)' },
    ]);
  });

  it('saves after the interaction result when acknowledged', async () => {
    const { service, repo } = setup([hit]);
    const first = await service.create(doctor, 'p1', { ...input, acknowledgedInteractions: false });
    const second = await service.create(doctor, 'p1', { ...input, acknowledgedInteractions: true });
    expect(first.status).toBe('interaction');
    expect(second.status).toBe('saved');
    expect(repo.insert).toHaveBeenCalledTimes(1);
  });
});
