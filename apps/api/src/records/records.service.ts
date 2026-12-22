import { ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PATIENT_RECORD_REPOSITORY, PatientRecordRepository } from './patient-record.repository';
import { RECORD_ACCESS_POLICY, RecordAccessPolicy } from './record-access.policy';
import { CARE_SOURCE, CareSource, DOCUMENTS_SOURCE, DocumentsSource } from './record-section-source';
import {
  HealthRecord,
  NewPatient,
  Principal,
  RecordChanges,
  RecordSection,
  SECTION_OF_CHANGE,
  StoredRecord,
} from './record.types';

const SECTIONS: RecordSection[] = ['profile', 'allergies', 'conditions', 'history', 'documents', 'care'];

export const CONFLICT_MESSAGE =
  'Your changes were not saved. Reload the record to see the latest version, then make your update again.';

@Injectable()
export class RecordsService {
  constructor(
    @Inject(PATIENT_RECORD_REPOSITORY) private readonly repo: PatientRecordRepository,
    @Inject(RECORD_ACCESS_POLICY) private readonly policy: RecordAccessPolicy,
    @Inject(DOCUMENTS_SOURCE) private readonly documents: DocumentsSource,
    @Inject(CARE_SOURCE) private readonly care: CareSource,
  ) {}

  /** Always saves; a match on first name, last name and date of birth only sets a review flag. */
  async createPatient(principal: Principal, input: NewPatient): Promise<HealthRecord> {
    if (principal.role === 'patient') throw new ForbiddenException();
    const [match] = await this.repo.findMatches(input.firstName, input.lastName, input.dateOfBirth);
    const stored = await this.repo.create(input, match?.id ?? null, principal.userId);
    return this.toRecord(principal, stored);
  }

  async getRecord(principal: Principal, id: string): Promise<HealthRecord> {
    if (!this.policy.canView(principal, id)) throw new ForbiddenException();
    const stored = await this.repo.findById(id);
    if (!stored) throw new NotFoundException();
    return this.toRecord(principal, stored);
  }

  async saveChanges(
    principal: Principal,
    id: string,
    body: { version: number; changes: RecordChanges },
  ): Promise<HealthRecord> {
    if (!this.policy.canView(principal, id)) throw new ForbiddenException();
    const keys = Object.keys(body.changes) as (keyof RecordChanges)[];
    if (!keys.every((key) => this.policy.canEdit(principal, id, SECTION_OF_CHANGE[key]))) {
      throw new ForbiddenException();
    }
    if (!(await this.repo.findById(id))) throw new NotFoundException();
    const saved = await this.repo.updateIfVersion(id, body.version, body.changes, principal.userId);
    if (!saved) throw new ConflictException({ code: 'RECORD_VERSION_CONFLICT', message: CONFLICT_MESSAGE });
    return this.toRecord(principal, saved);
  }

  private async toRecord(principal: Principal, s: StoredRecord): Promise<HealthRecord> {
    const [documents, care] = await Promise.all([this.documents.list(s.id), this.care.list(s.id)]);
    const record: HealthRecord = {
      id: s.id,
      mrn: `PT-${s.id.replace(/-/g, '').slice(0, 6).toUpperCase()}`,
      version: s.version,
      lastSavedAt: s.lastSavedAt,
      lastSavedBy: s.lastSavedBy,
      viewerRole: principal.role,
      editableSections: SECTIONS.filter((section) => this.policy.canEdit(principal, s.id, section)),
      sections: {
        profile: {
          firstName: s.firstName,
          lastName: s.lastName,
          dateOfBirth: s.dateOfBirth,
          phone: s.phone,
          email: s.email,
          address: s.address,
        },
        allergies: s.allergies,
        conditions: s.conditions,
        history: s.history,
        documents,
        care,
      },
    };
    if (principal.role !== 'patient' && s.possibleDuplicateOf) {
      record.reviewFlag = { possibleDuplicateOf: s.possibleDuplicateOf };
    }
    return record;
  }
}
