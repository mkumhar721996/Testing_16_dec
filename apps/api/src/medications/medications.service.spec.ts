import { ForbiddenException } from '@nestjs/common';
import { InMemoryMedicationRepository } from './in-memory-medication.repository';
import { MedicationAccessPolicy } from './medication-access.policy';
import { MedicationsService } from './medications.service';
import { sampleData } from './fixtures';

describe('MedicationsService', () => {
  const repo = new InMemoryMedicationRepository(sampleData());
  const service = new MedicationsService(new MedicationAccessPolicy(repo), repo);
  const patient = { subject: 'auth0|patient-1', roles: ['patient'] };
  const caregiver = { subject: 'auth0|caregiver-1', roles: ['caregiver'] };
  const maria = { id: 'p1', name: 'Maria Okafor', mrn: 'MRN 004821' };

  it('lists only current medications', async () => {
    const body = await service.listCurrent(patient, 'p1');
    expect(body.medications.map((m) => m.name)).toEqual(['Metformin']);
    expect(body.medications[0]).toMatchObject({
      name: 'Metformin',
      dose: '500 mg tablet',
      frequency: 'Twice a day with meals',
    });
    expect(body.patient).toEqual({ ...maria, relationship: 'self' });
  });

  it('caregiver with a link may view', async () => {
    const body = await service.listCurrent(caregiver, 'p1');
    expect(body.medications).toHaveLength(1);
  });

  it('refuses an unlinked caregiver', async () => {
    await expect(service.listCurrent({ subject: 'auth0|x', roles: ['caregiver'] }, 'p1')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('returns an empty list for a patient with no medications', async () => {
    const body = await service.listCurrent({ subject: 'auth0|patient-2', roles: ['patient'] }, 'p2');
    expect(body.medications).toEqual([]);
  });

  it('lists the patients a user may view', async () => {
    expect(await service.listPatients(patient)).toEqual([{ ...maria, relationship: 'self' }]);
    expect(await service.listPatients(caregiver)).toEqual([{ ...maria, relationship: 'caregiver' }]);
    expect(await service.listPatients({ subject: 'auth0|d', roles: ['doctor'] })).toEqual([]);
  });
});
