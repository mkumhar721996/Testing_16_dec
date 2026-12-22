import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { InMemoryPatientRecordRepository } from './in-memory-patient-record.repository';
import { RecordAccessPolicy } from './record-access.policy';
import { EmptySectionSource } from './record-section-source';
import { Principal, RecordSection } from './record.types';
import { RecordsService } from './records.service';

const clinician: Principal = { userId: 'dr-brandt', role: 'clinician' };
const outsider: Principal = { userId: 'nobody', role: 'staff' };

/** Fake policy: clinicians do everything, patients their own contact details, outsiders nothing. */
class FakePolicy implements RecordAccessPolicy {
  canView(p: Principal, patientId: string) {
    return p.role !== 'patient' ? p.userId !== 'nobody' : p.patientId === patientId;
  }
  canEdit(p: Principal, patientId: string, section: RecordSection) {
    if (!this.canView(p, patientId)) return false;
    return p.role !== 'patient' || section === 'profile';
  }
}

function setup() {
  const repo = new InMemoryPatientRecordRepository();
  const service = new RecordsService(
    repo,
    new FakePolicy(),
    new EmptySectionSource(),
    new EmptySectionSource(),
  );
  return { repo, service };
}

const marta = { firstName: 'Marta', lastName: 'Okafor', dateOfBirth: '1984-03-17' };

describe('RecordsService', () => {
  describe('getRecord', () => {
    it('returns exactly one aggregated record for an unflagged patient (AC1)', async () => {
      const { repo, service } = setup();
      const patient = await service.createPatient(clinician, marta);
      const rec = await service.getRecord(clinician, patient.id);
      expect(Array.isArray(rec)).toBe(false);
      expect(rec.id).toBe(patient.id);
      expect(await repo.findMatches('Marta', 'Okafor', '1984-03-17')).toHaveLength(1);
    });

    it('has exactly the six sections and nothing else from outside (AC3, AC11)', async () => {
      const { service } = setup();
      const { id } = await service.createPatient(clinician, marta);
      const rec = await service.getRecord(clinician, id);
      expect(Object.keys(rec.sections).sort()).toEqual([
        'allergies',
        'care',
        'conditions',
        'documents',
        'history',
        'profile',
      ]);
      expect(rec.sections.documents).toEqual([]);
      expect(rec.sections.care).toEqual([]);
    });

    it('tells the viewer role and which sections they may edit', async () => {
      const { service } = setup();
      const { id } = await service.createPatient(clinician, marta);
      const own = await service.getRecord({ userId: 'p', role: 'patient', patientId: id }, id);
      expect(own.viewerRole).toBe('patient');
      expect(own.editableSections).toEqual(['profile']);
      const staff = await service.getRecord(clinician, id);
      expect(staff.editableSections).toContain('allergies');
    });

    it('refuses a principal the policy does not permit, with no content (AC6)', async () => {
      const { service } = setup();
      const { id } = await service.createPatient(clinician, marta);
      await expect(service.getRecord(outsider, id)).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('answers 403 before 404 so unknown ids do not leak', async () => {
      const { service } = setup();
      await expect(service.getRecord(outsider, 'missing')).rejects.toBeInstanceOf(ForbiddenException);
      await expect(service.getRecord(clinician, 'missing')).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('createPatient', () => {
    it('saves a matching new patient and flags it (AC16, AC17)', async () => {
      const { repo, service } = setup();
      const original = await service.createPatient(clinician, marta);
      const dup = await service.createPatient(clinician, {
        firstName: 'marta',
        lastName: 'Okafor ',
        dateOfBirth: '1984-03-17',
      });
      expect(await repo.findById(dup.id)).not.toBeNull();
      const seen = await service.getRecord(clinician, dup.id);
      expect(seen.reviewFlag).toEqual({ possibleDuplicateOf: original.id });
    });

    it('does not flag a non-matching patient (AC20)', async () => {
      const { service } = setup();
      await service.createPatient(clinician, marta);
      const other = await service.createPatient(clinician, { ...marta, dateOfBirth: '1990-01-01' });
      expect((await service.getRecord(clinician, other.id)).reviewFlag).toBeUndefined();
    });

    it('hides the review flag from patients (AC17)', async () => {
      const { service } = setup();
      await service.createPatient(clinician, marta);
      const dup = await service.createPatient(clinician, marta);
      const patient: Principal = { userId: 'p', role: 'patient', patientId: dup.id };
      expect((await service.getRecord(patient, dup.id)).reviewFlag).toBeUndefined();
    });

    it('refuses patients creating records', async () => {
      const { service } = setup();
      await expect(
        service.createPatient({ userId: 'p', role: 'patient' }, marta),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });

  describe('saveChanges', () => {
    it('lets a clinician save and shows the change to the patient (AC2, AC4)', async () => {
      const { service } = setup();
      const { id } = await service.createPatient(clinician, marta);
      const patient: Principal = { userId: 'p', role: 'patient', patientId: id };
      const saved = await service.saveChanges(clinician, id, {
        version: 1,
        changes: { allergies: [{ name: 'Latex', reaction: 'Rash', severity: 'moderate' }] },
      });
      expect(saved.version).toBe(2);
      expect(saved.sections.allergies[0].name).toBe('Latex');
      await service.saveChanges(clinician, id, { version: 2, changes: { phone: '+1 415 555 0199' } });
      const seen = await service.getRecord(patient, id);
      expect(seen.sections.profile.phone).toBe('+1 415 555 0199');
      expect(seen.version).toBe(3);
    });

    it('lets a patient change contact details but not allergies (AC12)', async () => {
      const { service } = setup();
      const { id } = await service.createPatient(clinician, marta);
      const patient: Principal = { userId: 'p', role: 'patient', patientId: id };
      const saved = await service.saveChanges(patient, id, { version: 1, changes: { email: 'm@example.com' } });
      expect(saved.sections.profile.email).toBe('m@example.com');
      await expect(
        service.saveChanges(patient, id, {
          version: 2,
          changes: { allergies: [{ name: 'Latex', reaction: 'Rash', severity: 'mild' }] },
        }),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('refuses a stale second save until reload (AC18, AC19)', async () => {
      const { service } = setup();
      const { id } = await service.createPatient(clinician, marta);
      await service.saveChanges(clinician, id, { version: 1, changes: { phone: 'a' } });
      const err = await service
        .saveChanges({ userId: 'dr-patel', role: 'clinician' }, id, { version: 1, changes: { phone: 'b' } })
        .catch((e) => e);
      expect(err).toBeInstanceOf(ConflictException);
      expect(err.getResponse()).toMatchObject({ code: 'RECORD_VERSION_CONFLICT' });
      expect(err.message).toContain('Reload the record');
    });
  });
});
