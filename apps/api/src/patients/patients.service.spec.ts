import { ConflictException, ForbiddenException } from '@nestjs/common';
import { Principal } from '../auth/principal';
import { InMemoryPatientRepository } from './in-memory-patient.repository';
import { PatientsService } from './patients.service';

const staff: Principal = { sub: 'auth0|okafor', role: 'clinician', name: 'Dr Amara Okafor' };
const stranger: Principal = { sub: 'auth0|nobody', role: 'patient', name: 'Nobody' };
const newPatient = {
  firstName: 'Marcus',
  lastName: 'Delaney',
  dateOfBirth: '1971-11-02',
  sex: 'Male',
  language: 'English',
  phone: '07700 900456',
  email: 'm.delaney@example.com',
  address: '',
  emergencyContact: '',
};

describe('PatientsService', () => {
  let repo: InMemoryPatientRepository;
  let service: PatientsService;

  beforeEach(() => {
    repo = new InMemoryPatientRepository();
    service = new PatientsService(repo);
  });

  describe('duplicate flagging', () => {
    it('does not flag the first record', async () => {
      expect((await service.create(staff, newPatient)).reviewFlag).toBe(false);
    });

    it('flags a record matching on trimmed, case-insensitive names and date of birth', async () => {
      await service.create(staff, newPatient);
      const dup = await service.create(staff, {
        ...newPatient,
        firstName: ' marcus ',
        lastName: 'DELANEY',
      });
      expect(dup.reviewFlag).toBe(true);
    });

    it('does not flag the existing record', async () => {
      const first = await service.create(staff, newPatient);
      await service.create(staff, newPatient);
      expect((await repo.findById(first.id))!.reviewFlag).toBe(false);
    });

    it('does not flag a different date of birth or last name', async () => {
      await service.create(staff, newPatient);
      const otherDob = await service.create(staff, { ...newPatient, dateOfBirth: '1971-11-03' });
      const otherLast = await service.create(staff, { ...newPatient, lastName: 'Delany' });
      expect(otherDob.reviewFlag).toBe(false);
      expect(otherLast.reviewFlag).toBe(false);
    });
  });

  it('refuses a patient without a linked record', async () => {
    await expect(service.getOwn(stranger)).rejects.toThrow();
  });

  it('refuses a patient reading another record', async () => {
    const other = await service.create(staff, newPatient);
    await expect(service.getById(stranger, other.id)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('refuses a stale version with a conflict', async () => {
    const rec = await service.create(staff, newPatient);
    await service.update(staff, rec.id, { version: 1, phone: '1' });
    await expect(
      service.update(staff, rec.id, { version: 1, phone: '2' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
