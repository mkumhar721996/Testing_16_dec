import { seededRecord } from '../testing/fixtures';
import { InAppNotification } from './in-app-notification';
import { InMemoryPrivacyRequestRepository } from './in-memory-privacy-request.repository';
import { InMemoryRecordContent } from './in-memory-record-content';
import { addDays } from './privacy-request';
import { PrivacyRequestsService } from './privacy-requests.service';

describe('PrivacyRequestsService', () => {
  const start = new Date('2026-11-20T10:00:00Z');
  let now: Date;
  let repo: InMemoryPrivacyRequestRepository;
  let content: InMemoryRecordContent;
  let notifications: InAppNotification;
  let service: PrivacyRequestsService;
  const patient = { userId: 'u1', role: 'patient' as const, patientId: 'p1' };

  beforeEach(() => {
    now = start;
    repo = new InMemoryPrivacyRequestRepository();
    content = new InMemoryRecordContent();
    content.seed('p1', seededRecord());
    notifications = new InAppNotification(repo);
    service = new PrivacyRequestsService(repo, content, notifications, { now: () => now });
  });

  it('answers a new request within 30 days', async () => {
    const r = await service.submit(patient, { type: 'copy' });
    expect(r.status).toBe('open');
    expect(r.dueAt).toEqual(addDays(start, 30));
  });

  it('lists a submitted request in the queue (AC6)', async () => {
    const r = await service.submit(patient, { type: 'copy' });
    expect(await service.listQueue({})).toEqual([
      expect.objectContaining({
        reference: r.reference,
        type: 'copy',
        patientName: 'Marcus Delaney',
        overdue: false,
      }),
    ]);
  });

  it('filters the queue by type and overdue', async () => {
    await service.submit(patient, { type: 'copy' });
    now = addDays(start, 31);
    await service.submit(patient, { type: 'erasure' });
    expect(await service.listQueue({ type: 'erasure' })).toHaveLength(1);
    const overdue = await service.listQueue({ overdue: true });
    expect(overdue).toHaveLength(1);
    expect(overdue[0].type).toBe('copy');
  });

  it('erases personal data but keeps the clinical record (AC10, AC11)', async () => {
    const r = await service.submit(patient, { type: 'erasure' });
    const before = await content.load('p1');
    const result = await service.fulfil(r.id);
    expect(await content.isPersonalDataShown('p1')).toBe(false);
    expect((await repo.get(r.id))?.status).toBe('fulfilled');
    const after = await content.load('p1');
    expect(after.medicalHistory).toHaveLength(before.medicalHistory.length);
    expect(after.allergies).toHaveLength(before.allergies.length);
    expect(after.conditions).toHaveLength(before.conditions.length);
    expect(after.documents).toHaveLength(before.documents.length);
    expect(result).toMatchObject({
      type: 'erasure',
      counts: { medicalHistory: 2, allergies: 1, conditions: 2, documents: 4 },
    });
    expect((content as unknown as { deleteClinical?: unknown }).deleteClinical).toBeUndefined();
  });

  it('fulfils a copy request with both files', async () => {
    const r = await service.submit(patient, { type: 'copy' });
    const result = await service.fulfil(r.id);
    expect(result.files.map((f) => f.kind)).toEqual(['pdf', 'json']);
    expect(result.counts.documents).toBe(4);
    await expect(service.fulfil(r.id)).rejects.toMatchObject({ status: 409 });
  });

  it('extends by 60 days from the due date and notifies the patient (AC12)', async () => {
    const r = await service.submit(patient, { type: 'copy' });
    now = addDays(start, 31);
    const extended = await service.extend(r.id);
    expect(extended.dueAt).toEqual(addDays(r.dueAt, 60));
    expect(extended.status).toBe('extended');
    expect(notifications.sent).toEqual([
      expect.objectContaining({ patientId: 'p1', kind: 'extended', newDueAt: extended.dueAt }),
    ]);
    expect(extended.notices).toHaveLength(1);
  });

  it('refuses a second extension and changes nothing (AC13)', async () => {
    const r = await service.submit(patient, { type: 'copy' });
    const first = await service.extend(r.id);
    await expect(service.extend(r.id)).rejects.toMatchObject({
      status: 409,
      response: { code: 'ALREADY_EXTENDED', dueAt: first.dueAt },
    });
    expect((await repo.get(r.id))?.dueAt).toEqual(first.dueAt);
    expect(notifications.sent).toHaveLength(1);
  });

  it('allows only one of two concurrent extensions', async () => {
    const r = await service.submit(patient, { type: 'copy' });
    const results = await Promise.allSettled([service.extend(r.id), service.extend(r.id)]);
    expect(results.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    expect((await repo.get(r.id))?.dueAt).toEqual(addDays(r.dueAt, 60));
    expect(notifications.sent).toHaveLength(1);
  });

  it('leaves a copy request open when saving it fails, so it can be retried', async () => {
    const r = await service.submit(patient, { type: 'copy' });
    jest.spyOn(repo, 'save').mockRejectedValueOnce(new Error('disk full'));
    await expect(service.fulfil(r.id)).rejects.toThrow('disk full');
    expect((await repo.get(r.id))?.status).toBe('open');
    expect((await service.fulfil(r.id)).files).toHaveLength(2);
  });

  it('rebuilds the copy files of a fulfilled request after a restart', async () => {
    const r = await service.submit(patient, { type: 'copy' });
    await service.fulfil(r.id);
    const restarted = new PrivacyRequestsService(repo, content, notifications, {
      now: () => now,
    });
    const pdf = await restarted.artefact(r.id, 'pdf');
    const json = await restarted.artefact(r.id, 'json');
    expect(pdf.bytes.subarray(0, 4).toString()).toBe('%PDF');
    expect(JSON.parse(json.bytes.toString()).documents).toHaveLength(4);
  });

  it('refuses downloads for a request that is not fulfilled or not a copy', async () => {
    const copy = await service.submit(patient, { type: 'copy' });
    await expect(service.artefact(copy.id, 'pdf')).rejects.toMatchObject({ status: 409 });
    const erasure = await service.submit(patient, { type: 'erasure' });
    await service.fulfil(erasure.id);
    await expect(service.artefact(erasure.id, 'pdf')).rejects.toMatchObject({ status: 409 });
  });
});
