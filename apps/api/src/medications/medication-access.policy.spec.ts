import { InMemoryMedicationRepository } from './in-memory-medication.repository';
import { MedicationAccessPolicy } from './medication-access.policy';
import { sampleData } from './fixtures';

describe('MedicationAccessPolicy', () => {
  const policy = new MedicationAccessPolicy(new InMemoryMedicationRepository(sampleData()));

  it('lets a patient view their own list', async () => {
    expect(await policy.canView({ subject: 'auth0|patient-1', roles: ['patient'] }, 'p1')).toBe(true);
  });

  it('refuses a patient viewing someone else', async () => {
    expect(await policy.canView({ subject: 'auth0|patient-2', roles: ['patient'] }, 'p1')).toBe(false);
  });

  it('lets a linked caregiver view', async () => {
    expect(await policy.canView({ subject: 'auth0|caregiver-1', roles: ['caregiver'] }, 'p1')).toBe(true);
  });

  it('refuses an unlinked caregiver', async () => {
    expect(await policy.canView({ subject: 'auth0|caregiver-2', roles: ['caregiver'] }, 'p1')).toBe(false);
  });

  it.each(['doctor', 'admin'])('refuses a %s', async (role) => {
    expect(await policy.canView({ subject: 'auth0|caregiver-1', roles: [role] }, 'p1')).toBe(false);
  });

  it('refuses an unknown patient', async () => {
    expect(await policy.canView({ subject: 'auth0|patient-1', roles: ['patient'] }, 'nope')).toBe(false);
  });

  it('caregiver cannot write', () => {
    expect(policy.canChange({ subject: 'auth0|caregiver-1', roles: ['caregiver'] })).toBe(false);
    expect(policy.canChange({ subject: 'auth0|patient-1', roles: ['patient'] })).toBe(false);
  });
});
