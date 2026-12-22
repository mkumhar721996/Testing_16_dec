import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomBytes } from 'node:crypto';
import request from 'supertest';
import { CLOCK } from './clock';
import { DocumentCrypto } from './document-crypto';
import { MAX_DOCUMENT_BYTES } from './document-policy';
import { DOCUMENT_REPOSITORY } from './document.repository';
import { DocumentsController } from './documents.controller';
import { DOCUMENT_CRYPTO, DocumentsService } from './documents.service';
import { RECORD_ACCESS } from './record-access';
import { InMemoryDocumentRepository } from './testing/in-memory-document.repository';
import { InMemoryRecordAccess } from './testing/in-memory-record-access';

const pdf = (size = 200) => Buffer.concat([Buffer.from('%PDF-1.7 '), Buffer.alloc(size - 9, 1)]);

describe('DocumentsController', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [DocumentsController],
      providers: [
        DocumentsService,
        { provide: DOCUMENT_REPOSITORY, useValue: new InMemoryDocumentRepository() },
        {
          provide: RECORD_ACCESS,
          useValue: new InMemoryRecordAccess({ c1: 'clinician', p1: 'patient', v1: 'viewer' }),
        },
        { provide: DOCUMENT_CRYPTO, useValue: new DocumentCrypto(randomBytes(32)) },
        { provide: CLOCK, useValue: { now: () => new Date() } },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    // Stands in for the Auth0 token guard: the user id comes from a header.
    app.use((req: { headers: Record<string, string>; user?: unknown }, _res: unknown, next: () => void) => {
      const id = req.headers['x-user'];
      if (id) req.user = { id, roles: [] };
      next();
    });
    await app.init();
  });

  afterAll(() => app.close());

  const as = (id: string) => ({ 'x-user': id });
  const upload = (user: string, file: Buffer, name: string, mime?: string) =>
    request(app.getHttpServer())
      .post('/patients/p1/documents')
      .set(as(user))
      .field('kind', 'Scan')
      .attach('file', file, { filename: name, contentType: mime });

  it('answers 401 on every route without a user (AC4)', async () => {
    const http = request(app.getHttpServer());
    await http.get('/patients/p1/documents').expect(401);
    await http.post('/patients/p1/documents').expect(401);
    await http.get('/patients/p1/documents/x/content').expect(401);
    await http.delete('/patients/p1/documents/x').expect(401);
  });

  it('lets a clinician upload a PDF and lists it (AC1)', async () => {
    await upload('c1', pdf(), 'chest-xray.pdf', 'application/pdf').expect(201);
    const res = await request(app.getHttpServer()).get('/patients/p1/documents').set(as('c1')).expect(200);
    expect(res.body.documents.map((d: { name: string }) => d.name)).toContain('chest-xray');
    expect(res.body.access).toEqual({ role: 'clinician', canUpload: true, canRemove: true });
  });

  it('accepts JPG and PNG (AC1)', async () => {
    await upload('c1', Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1]), 'a.jpg', 'image/jpeg').expect(201);
    await upload('c1', Buffer.from([0x89, 0x50, 0x4e, 0x47, 1]), 'a.png', 'image/png').expect(201);
  });

  it('accepts a file of exactly 10 MB (AC1)', async () => {
    await upload('c1', pdf(MAX_DOCUMENT_BYTES), 'exact.pdf', 'application/pdf').expect(201);
  });

  it('lets a patient upload to their own record (AC2)', async () => {
    const res = await upload('p1', pdf(), 'mine.pdf', 'application/pdf').expect(201);
    expect(res.body.uploadedByRole).toBe('patient');
  });

  it('rejects a bad document type with 400', async () => {
    await request(app.getHttpServer())
      .post('/patients/p1/documents')
      .set(as('c1'))
      .field('kind', 'Other')
      .attach('file', pdf(), { filename: 'a.pdf', contentType: 'application/pdf' })
      .expect(400);
  });

  it('streams the content with safe headers (AC3)', async () => {
    const up = await upload('c1', pdf(), 'view-me.pdf', 'application/pdf').expect(201);
    const res = await request(app.getHttpServer())
      .get(`/patients/p1/documents/${up.body.id}/content`)
      .set(as('v1'))
      .expect(200);
    expect(res.headers['content-type']).toMatch(/application\/pdf/);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-disposition']).toMatch(/^inline/);
  });

  it('shows nothing to a user without access (AC4)', async () => {
    const up = await upload('c1', pdf(), 'secret.pdf', 'application/pdf').expect(201);
    const content = await request(app.getHttpServer())
      .get(`/patients/p1/documents/${up.body.id}/content`)
      .set(as('nobody'))
      .expect(403);
    expect(content.body).not.toHaveProperty('name');
    const list = await request(app.getHttpServer()).get('/patients/p1/documents').set(as('nobody')).expect(403);
    expect(list.body).not.toHaveProperty('documents');
    expect(JSON.stringify(list.body)).not.toContain('secret');
  });

  it('removes for a clinician with 204 and refuses patient and viewer (AC5, AC6, AC11)', async () => {
    const up = await upload('c1', pdf(), 'to-remove.pdf', 'application/pdf').expect(201);
    const url = `/patients/p1/documents/${up.body.id}`;
    await request(app.getHttpServer()).delete(url).set(as('p1')).expect(403);
    const viewer = await request(app.getHttpServer()).delete(url).set(as('v1')).expect(403);
    expect(viewer.body.message).toMatch(/Only the patient's clinicians can remove documents/);
    await request(app.getHttpServer()).delete(url).set(as('c1')).expect(204);
    await request(app.getHttpServer()).get(`${url}/content`).set(as('c1')).expect(404);
  });

  it('answers 415 for a TIFF with a visible message (AC8)', async () => {
    const res = await upload('c1', Buffer.from('II*\0'), 'allergy-scan.tiff', 'image/tiff').expect(415);
    expect(res.body.message).toMatch(/Upload a PDF, JPG or PNG instead\. Nothing was added to the record\./);
  });

  it('answers 413 for a file over 10 MB (AC9)', async () => {
    const res = await upload('c1', pdf(14_600_000), 'spine-mri-full.pdf', 'application/pdf').expect(413);
    expect(res.body.message).toMatch(/The limit is 10 MB\./);
    const list = await request(app.getHttpServer()).get('/patients/p1/documents').set(as('c1'));
    expect(list.body.documents.map((d: { name: string }) => d.name)).not.toContain('spine-mri-full');
  });

  it('answers 413 for a file one byte over 10 MB (AC9)', async () => {
    const res = await upload('c1', pdf(MAX_DOCUMENT_BYTES + 1), 'one-over.pdf', 'application/pdf').expect(413);
    expect(res.body.message).toMatch(/The limit is 10 MB\./);
  });

  it('answers 400 when no file is sent', async () => {
    await request(app.getHttpServer()).post('/patients/p1/documents').set(as('c1')).field('kind', 'Scan').expect(400);
  });
});
