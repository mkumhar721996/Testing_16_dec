import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CLOCK, Clock } from './clock';
import { CurrentUser } from './current-user';
import { DocumentCrypto } from './document-crypto';
import {
  DocumentExt,
  DocumentKind,
  UploadedFile,
  addYears,
  isRetained,
  retentionCutoff,
  validateUpload,
} from './document-policy';
import { DOCUMENT_REPOSITORY, DocumentMeta, DocumentRepository } from './document.repository';
import { RECORD_ACCESS, RecordAccessService, RecordRole } from './record-access';

export const DOCUMENT_CRYPTO = Symbol('DOCUMENT_CRYPTO');

export interface Access {
  role: RecordRole;
  canUpload: boolean;
  canRemove: boolean;
}

export interface DocumentDto {
  id: string;
  name: string;
  kind: DocumentKind;
  ext: DocumentExt;
  sizeBytes: number;
  uploadedBy: string;
  uploadedByRole: string;
  addedAt: string;
  /** Date (YYYY-MM-DD) the document is deleted: three years after it was added. */
  deletedOn: string;
}

const REMOVE_REFUSED: Record<'patient' | 'viewer', string> = {
  patient:
    'Only clinicians can remove documents. Ask your care team to remove it. The document is still on your record.',
  viewer: "Only the patient's clinicians can remove documents. You can view this one but not remove it.",
};

@Injectable()
export class DocumentsService {
  constructor(
    @Inject(DOCUMENT_REPOSITORY) private readonly repo: DocumentRepository,
    @Inject(RECORD_ACCESS) private readonly recordAccess: RecordAccessService,
    @Inject(DOCUMENT_CRYPTO) private readonly crypto: DocumentCrypto,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async list(user: CurrentUser, patientId: string): Promise<{ access: Access; documents: DocumentDto[] }> {
    const role = await this.roleOf(user, patientId);
    this.requireSeeing(role);
    const now = this.clock.now();
    const rows = await this.repo.listByPatient(patientId, retentionCutoff(now));
    return {
      access: { role, canUpload: role === 'clinician' || role === 'patient', canRemove: role === 'clinician' },
      documents: rows.filter((r) => isRetained(r.addedAt, now)).map((r) => this.toDto(r)),
    };
  }

  async upload(
    user: CurrentUser,
    patientId: string,
    file: UploadedFile,
    kind: DocumentKind,
  ): Promise<DocumentDto> {
    const role = await this.roleOf(user, patientId);
    if (role !== 'clinician' && role !== 'patient') {
      throw new ForbiddenException("You can't add documents to this record.");
    }
    const { ext } = validateUpload(file);
    const row = await this.repo.insert({
      patientId,
      kind,
      name: file.originalname.replace(/\.[^.]+$/, ''),
      ext,
      mime: file.mimetype,
      sizeBytes: file.size,
      content: this.crypto.encrypt(file.buffer),
      uploadedBy: user.name ?? user.id,
      uploadedByRole: role,
      addedAt: this.clock.now(),
    });
    return this.toDto(row);
  }

  async content(
    user: CurrentUser,
    patientId: string,
    id: string,
  ): Promise<{ name: string; mime: string; bytes: Buffer }> {
    this.requireSeeing(await this.roleOf(user, patientId));
    const row = await this.repo.findById(id);
    if (!row || row.patientId !== patientId || row.removedAt || !isRetained(row.addedAt, this.clock.now())) {
      throw new NotFoundException('Document not found.');
    }
    return { name: `${row.name}.${row.ext.toLowerCase()}`, mime: row.mime, bytes: this.crypto.decrypt(row.content) };
  }

  async remove(user: CurrentUser, patientId: string, id: string): Promise<void> {
    const role = await this.roleOf(user, patientId);
    if (role === 'none') {
      throw new ForbiddenException("You can't see this record.");
    }
    if (role !== 'clinician') {
      throw new ForbiddenException(REMOVE_REFUSED[role]);
    }
    const row = await this.repo.findById(id);
    if (!row || row.patientId !== patientId || row.removedAt) {
      throw new NotFoundException('Document not found.');
    }
    await this.repo.markRemoved(id, user.id, this.clock.now());
  }

  purgeExpired(now: Date = this.clock.now()): Promise<number> {
    return this.repo.purgeOlderThan(retentionCutoff(now));
  }

  private async roleOf(user: CurrentUser, patientId: string): Promise<RecordRole> {
    return (await this.recordAccess.getAccess(user, patientId)).role;
  }

  private requireSeeing(role: RecordRole): void {
    if (role === 'none') {
      throw new ForbiddenException("You can't see this record.");
    }
  }

  private toDto(row: DocumentMeta): DocumentDto {
    return {
      id: row.id,
      name: row.name,
      kind: row.kind,
      ext: row.ext,
      sizeBytes: row.sizeBytes,
      uploadedBy: row.uploadedBy,
      uploadedByRole: row.uploadedByRole,
      addedAt: row.addedAt.toISOString(),
      deletedOn: addYears(row.addedAt, 3).toISOString().slice(0, 10),
    };
  }
}
