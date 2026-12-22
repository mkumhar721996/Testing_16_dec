import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { AuthUser, RecordAccessPolicy } from '../auth/record-access.policy';
import { ClinicalBackgroundService } from './clinical-background.service';
import { InMemoryClinicalBackgroundRepository } from './in-memory-clinical-background.repository';
import { Category } from './clinical-background.types';

const patientId = '11111111-1111-4111-8111-111111111111';
const clinician: AuthUser = { sub: 'clin-a', name: 'Dr Amara Okafor', roles: ['clinician'] };
const clinicianB: AuthUser = { sub: 'clin-b', name: 'Dr Samuel Brandt', roles: ['clinician'] };
const other: AuthUser = { sub: 'clin-x', name: 'Dr Other', roles: ['clinician'] };
const patient: AuthUser = { sub: 'pat', name: 'Marcus', roles: ['patient'], patientId };
const admin: AuthUser = { sub: 'adm', name: 'Admin', roles: ['admin'] };

function build() {
  const assigned = new Set(['clin-a', 'clin-b']);
  const policy = new RecordAccessPolicy({
    isAssigned: async (clinicianId, pid) => pid === patientId && assigned.has(clinicianId),
  });
  const repo = new InMemoryClinicalBackgroundRepository();
  return new ClinicalBackgroundService(repo, policy, { getDisplayName: async () => 'Marcus Delaney' });
}

const dto = { category: 'history', name: 'Tonsillectomy', status: 'Past', detail: 'Age 9', expectedVersion: 0 };

describe('ClinicalBackgroundService', () => {
  it('AC1: a care-team clinician adds an entry and the next read returns it', async () => {
    const service = build();
    const saved = await service.addEntry(clinician, patientId, dto);
    const record = await service.getRecord(clinician, patientId);
    expect(record.entries).toContainEqual(
      expect.objectContaining({ id: saved.entry.id, name: 'Tonsillectomy', category: 'history' }),
    );
    expect(record.version).toBe(1);
    expect(record.patientDisplayName).toBe('Marcus Delaney');
    expect(record.permissions).toEqual({ canEdit: true, canExport: false, canDelete: false });
  });

  it('AC1: a clinician outside the care team is refused', async () => {
    await expect(build().addEntry(other, patientId, dto)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('AC1: a blank name is a 400 "Name is required"', async () => {
    await expect(build().addEntry(clinician, patientId, { ...dto, name: '  ' })).rejects.toMatchObject({
      status: 400,
      message: 'Name is required',
    });
  });

  it('rejects a status that does not belong to the category', async () => {
    await expect(build().addEntry(clinician, patientId, { ...dto, status: 'Severe' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it.each([
    ['history', 'Past', 'Ongoing'],
    ['allergies', 'Mild', 'Moderate'],
    ['conditions', 'Active', 'Resolved'],
  ] as [Category, string, string][])('AC2: a %s entry is changed and read back', async (category, status, newStatus) => {
    const service = build();
    const { entry } = await service.addEntry(clinician, patientId, { ...dto, category, status });
    const record = await service.getRecord(clinician, patientId);
    await service.updateEntry(clinician, patientId, entry.id, {
      status: newStatus,
      name: entry.name,
      detail: 'x',
      expectedVersion: record.version,
    });
    const after = (await service.getRecord(clinician, patientId)).entries.find((e) => e.id === entry.id);
    expect(after?.status).toBe(newStatus);
    expect(after?.detail).toBe('x');
  });

  it('updating an unknown entry is a 404', async () => {
    await expect(
      build().updateEntry(clinician, patientId, 'missing', { ...dto, expectedVersion: 0 }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('AC3/AC4: a patient reads their own record but cannot edit', async () => {
    const service = build();
    await service.addEntry(clinician, patientId, dto);
    const record = await service.getRecord(patient, patientId);
    expect(record.entries).toHaveLength(1);
    expect(record.permissions.canEdit).toBe(false);
    await expect(service.addEntry(patient, patientId, { ...dto, expectedVersion: 1 })).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('another patient cannot read the record', async () => {
    const stranger: AuthUser = { ...patient, patientId: '22222222-2222-4222-8222-222222222222' };
    await expect(build().getRecord(stranger, patientId)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('AC7: non-admins are refused export and delete, admins succeed', async () => {
    const service = build();
    const { entry } = await service.addEntry(clinician, patientId, dto);
    for (const user of [clinician, patient]) {
      await expect(service.exportEntries(user, patientId)).rejects.toBeInstanceOf(ForbiddenException);
      await expect(service.deleteEntry(user, patientId, entry.id)).rejects.toBeInstanceOf(ForbiddenException);
    }
    expect((await service.getRecord(clinician, patientId)).entries).toHaveLength(1);
    expect((await service.exportEntries(admin, patientId)).entries).toHaveLength(1);
    await service.deleteEntry(admin, patientId, entry.id);
    expect((await service.getRecord(admin, patientId)).entries).toHaveLength(0);
    expect((await service.getRecord(admin, patientId)).permissions).toEqual({
      canEdit: false,
      canExport: true,
      canDelete: true,
    });
  });

  it('AC8: the second clinician holding a stale version is refused until reload', async () => {
    const service = build();
    const { entry } = await service.addEntry(clinician, patientId, dto);
    const edit = { name: entry.name, status: 'Ongoing', detail: 'y', expectedVersion: 1 };
    await service.updateEntry(clinician, patientId, entry.id, edit);
    await expect(service.updateEntry(clinicianB, patientId, entry.id, edit)).rejects.toMatchObject({
      status: 409,
      response: { code: 'STALE_RECORD', lastUpdatedByName: 'Dr Amara Okafor' },
    });
    const reloaded = await service.getRecord(clinicianB, patientId);
    await service.updateEntry(clinicianB, patientId, entry.id, { ...edit, expectedVersion: reloaded.version });
  });
});
