import { ForbiddenException, NotFoundException, PayloadTooLargeException, UnsupportedMediaTypeException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { Clock } from './clock';
import { CurrentUser } from './current-user';
import { DocumentCrypto } from './document-crypto';
import { MAX_DOCUMENT_BYTES, UploadedFile } from './document-policy';
import { DocumentsService } from './documents.service';
import { InMemoryDocumentRepository } from './testing/in-memory-document.repository';
import { InMemoryRecordAccess } from './testing/in-memory-record-access';

const NOW = new Date('2026-12-22T00:00:00Z');

const pdf = (name = 'chest-xray.pdf', size?: number): UploadedFile => {
  const buffer = Buffer.concat([Buffer.from('%PDF-1.7 '), randomBytes(64)]);
  return { originalname: name, mimetype: 'application/pdf', size: size ?? buffer.length, buffer };
};
const png = (name = 'rash.png'): UploadedFile => {
  const buffer = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), randomBytes(32)]);
  return { originalname: name, mimetype: 'image/png', size: buffer.length, buffer };
};

describe('DocumentsService', () => {
  const clinician: CurrentUser = { id: 'c1', roles: ['clinician'] };
  const patientUser: CurrentUser = { id: 'p1', roles: ['patient'] };
  const viewer: CurrentUser = { id: 'v1', roles: ['staff'] };
  const stranger: CurrentUser = { id: 's1', roles: [] };

  let repo: InMemoryDocumentRepository;
  let access: InMemoryRecordAccess;
  let clock: Clock;
  let service: DocumentsService;

  beforeEach(() => {
    repo = new InMemoryDocumentRepository();
    access = new InMemoryRecordAccess({ c1: 'clinician', p1: 'patient', v1: 'viewer' });
    clock = { now: () => NOW };
    service = new DocumentsService(repo, access, new DocumentCrypto(randomBytes(32)), clock);
  });

  const seed = (name: string, addedAt: string) =>
    repo.insert({
      patientId: 'p1',
      kind: 'Scan',
      name,
      ext: 'PDF',
      mime: 'application/pdf',
      sizeBytes: 10,
      content: Buffer.from('x'),
      uploadedBy: 'c1',
      uploadedByRole: 'clinician',
      addedAt: new Date(addedAt),
    });

  describe('upload', () => {
    it('lets a clinician attach a PDF, listed on the record (AC1)', async () => {
      await service.upload(clinician, 'p1', pdf(), 'Scan');
      const r = await service.list(clinician, 'p1');
      expect(r.documents.map((d) => d.name)).toContain('chest-xray');
    });

    it('stores the bytes encrypted (AC1)', async () => {
      const file = pdf();
      const dto = await service.upload(clinician, 'p1', file, 'Scan');
      const row = await repo.findById(dto.id);
      expect(row!.content.equals(file.buffer)).toBe(false);
    });

    it('accepts a file of exactly 10 MB (AC1)', async () => {
      const file = { ...pdf(), size: MAX_DOCUMENT_BYTES };
      await expect(service.upload(clinician, 'p1', file, 'Scan')).resolves.toBeDefined();
    });

    it('lets a patient attach to their own record (AC2)', async () => {
      await service.upload(patientUser, 'p1', png(), 'Image');
      const r = await service.list(patientUser, 'p1');
      expect(r.documents[0]).toMatchObject({ name: 'rash', uploadedByRole: 'patient' });
    });

    it('refuses a viewer and a stranger (AC11)', async () => {
      await expect(service.upload(viewer, 'p1', pdf(), 'Scan')).rejects.toBeInstanceOf(ForbiddenException);
      await expect(service.upload(stranger, 'p1', pdf(), 'Scan')).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('rejects a TIFF and attaches nothing (AC8)', async () => {
      const tiff = { originalname: 'a.tiff', mimetype: 'image/tiff', size: 4, buffer: Buffer.from('II*\0') };
      await expect(service.upload(clinician, 'p1', tiff, 'Scan')).rejects.toBeInstanceOf(UnsupportedMediaTypeException);
      expect((await service.list(clinician, 'p1')).documents).toHaveLength(0);
    });

    it('rejects a .exe renamed to .png (AC8)', async () => {
      const exe = { originalname: 'a.png', mimetype: 'image/png', size: 4, buffer: Buffer.from('MZ\0\0') };
      await expect(service.upload(clinician, 'p1', exe, 'Image')).rejects.toBeInstanceOf(UnsupportedMediaTypeException);
    });

    it('rejects a file over 10 MB and attaches nothing (AC9)', async () => {
      const big = pdf('spine.pdf', MAX_DOCUMENT_BYTES + 1);
      await expect(service.upload(clinician, 'p1', big, 'Scan')).rejects.toBeInstanceOf(PayloadTooLargeException);
      expect((await service.list(clinician, 'p1')).documents).toHaveLength(0);
    });
  });

  describe('content', () => {
    it.each([
      ['clinician', clinician],
      ['patient', patientUser],
      ['viewer', viewer],
    ])('returns the original bytes to a %s (AC3)', async (_role, user) => {
      const file = pdf();
      const dto = await service.upload(clinician, 'p1', file, 'Scan');
      const c = await service.content(user, 'p1', dto.id);
      expect(c.bytes.equals(file.buffer)).toBe(true);
      expect(c.mime).toBe('application/pdf');
    });

    it('refuses a user without access (AC4)', async () => {
      const dto = await service.upload(clinician, 'p1', pdf(), 'Scan');
      await expect(service.content(stranger, 'p1', dto.id)).rejects.toBeInstanceOf(ForbiddenException);
      await expect(service.list(stranger, 'p1')).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('does not serve a document through another patient record', async () => {
      const dto = await service.upload(clinician, 'p1', pdf(), 'Scan');
      await expect(service.content(clinician, 'other', dto.id)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('returns 404 for an expired document (AC10)', async () => {
      const old = await seed('old', '2023-10-30T00:00:00Z');
      await expect(service.content(clinician, 'p1', old.id)).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('remove', () => {
    it('lets a clinician remove a document, which is no longer shown (AC5)', async () => {
      const dto = await service.upload(clinician, 'p1', pdf(), 'Scan');
      await service.remove(clinician, 'p1', dto.id);
      expect((await service.list(clinician, 'p1')).documents.find((d) => d.id === dto.id)).toBeUndefined();
      const row = await repo.findById(dto.id);
      expect(row).toMatchObject({ removedBy: 'c1' });
      expect(row!.removedAt).toEqual(NOW);
      await expect(service.content(clinician, 'p1', dto.id)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('refuses a patient and keeps the document (AC6)', async () => {
      const dto = await service.upload(patientUser, 'p1', png(), 'Image');
      await expect(service.remove(patientUser, 'p1', dto.id)).rejects.toThrow(
        /Only clinicians can remove documents/,
      );
      expect((await service.list(patientUser, 'p1')).documents).toHaveLength(1);
    });

    it('refuses a viewer and keeps the document (AC11)', async () => {
      const dto = await service.upload(clinician, 'p1', pdf(), 'Scan');
      await expect(service.remove(viewer, 'p1', dto.id)).rejects.toThrow(
        /Only the patient's clinicians can remove documents/,
      );
      expect((await service.list(viewer, 'p1')).documents).toHaveLength(1);
    });

    it('answers 404 for an unknown document', async () => {
      await expect(service.remove(clinician, 'p1', 'missing')).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('list and retention', () => {
    it('lists documents under 3 years old, newest first, with the deletion date (AC7)', async () => {
      await seed('recent', '2026-11-18T00:00:00Z');
      await seed('edge', '2023-12-23T00:00:00Z');
      const r = await service.list(clinician, 'p1');
      expect(r.documents.map((d) => d.name)).toEqual(['recent', 'edge']);
      expect(r.documents[1].deletedOn).toBe('2026-12-23');
      expect(r.documents[0].deletedOn).toBe('2029-11-18');
    });

    it('hides documents older than 3 years (AC10)', async () => {
      await seed('old', '2023-10-30T00:00:00Z');
      await seed('exact', '2023-12-22T00:00:00Z');
      expect((await service.list(clinician, 'p1')).documents).toHaveLength(0);
    });

    it('reports what the role may do (AC11)', async () => {
      expect((await service.list(clinician, 'p1')).access).toEqual({ role: 'clinician', canUpload: true, canRemove: true });
      expect((await service.list(patientUser, 'p1')).access).toEqual({ role: 'patient', canUpload: true, canRemove: false });
      expect((await service.list(viewer, 'p1')).access).toEqual({ role: 'viewer', canUpload: false, canRemove: false });
    });

    it('purges expired documents, including removed ones, and keeps recent ones (AC10)', async () => {
      const old = await seed('old', '2023-10-30T00:00:00Z');
      const recent = await seed('recent', '2026-11-18T00:00:00Z');
      await expect(service.purgeExpired(NOW)).resolves.toBe(1);
      expect(await repo.findById(old.id)).toBeUndefined();
      expect(await repo.findById(recent.id)).toBeDefined();
    });
  });
});
