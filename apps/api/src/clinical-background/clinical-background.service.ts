import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthUser, RecordAccessPolicy } from '../auth/record-access.policy';
import {
  CLINICAL_BACKGROUND_REPOSITORY,
  ClinicalBackgroundRepository,
  PATIENT_DIRECTORY,
  PatientDirectory,
} from './clinical-background.repository';
import {
  Actor,
  CATEGORY_STATUSES,
  Category,
  ClinicalBackgroundRecord,
  Entry,
  EntryInput,
  StaleRecordError,
  WriteResult,
} from './clinical-background.types';

export interface EntryDto {
  category?: string;
  name?: string;
  status?: string;
  detail?: string;
  expectedVersion?: number;
}

const isCategory = (value: unknown): value is Category =>
  typeof value === 'string' && value in CATEGORY_STATUSES;

@Injectable()
export class ClinicalBackgroundService {
  constructor(
    @Inject(CLINICAL_BACKGROUND_REPOSITORY) private readonly repo: ClinicalBackgroundRepository,
    private readonly policy: RecordAccessPolicy,
    @Inject(PATIENT_DIRECTORY) private readonly directory: PatientDirectory,
  ) {}

  async getRecord(user: AuthUser, patientId: string): Promise<ClinicalBackgroundRecord> {
    if (!(await this.policy.canView(user, patientId))) {
      throw new ForbiddenException('You do not have access to this record');
    }
    const [versionInfo, entries, patientDisplayName, canEdit] = await Promise.all([
      this.repo.getVersion(patientId),
      this.repo.listEntries(patientId),
      this.directory.getDisplayName(patientId),
      this.policy.canEdit(user, patientId),
    ]);
    const admin = this.policy.isAdmin(user);
    return {
      patientDisplayName,
      version: versionInfo.version,
      entries,
      permissions: { canEdit, canExport: admin, canDelete: admin },
    };
  }

  async addEntry(user: AuthUser, patientId: string, dto: EntryDto): Promise<WriteResult> {
    await this.requireEdit(user, patientId);
    if (!isCategory(dto.category)) throw new BadRequestException('Section is not valid');
    const input = this.validate(dto.category, dto);
    const expectedVersion = this.expectedVersion(dto);
    return this.guardStale(() =>
      this.repo.addEntry(patientId, dto.category as Category, input, expectedVersion, this.actor(user)),
    );
  }

  async updateEntry(user: AuthUser, patientId: string, entryId: string, dto: EntryDto): Promise<WriteResult> {
    await this.requireEdit(user, patientId);
    const existing = await this.repo.findEntry(patientId, entryId);
    if (!existing) throw new NotFoundException('Entry not found');
    const input = this.validate(existing.category, dto);
    const expectedVersion = this.expectedVersion(dto);
    const result = await this.guardStale(() =>
      this.repo.updateEntry(patientId, entryId, input, expectedVersion, this.actor(user)),
    );
    if (!result) throw new NotFoundException('Entry not found');
    return result;
  }

  async exportEntries(user: AuthUser, patientId: string): Promise<{ patientId: string; entries: Entry[] }> {
    if (!this.policy.isAdmin(user)) {
      throw new ForbiddenException(
        'Only an admin can export a patient’s medical history, allergies or conditions.',
      );
    }
    return { patientId, entries: await this.repo.listEntries(patientId) };
  }

  async deleteEntry(user: AuthUser, patientId: string, entryId: string): Promise<void> {
    if (!this.policy.isAdmin(user)) {
      throw new ForbiddenException(
        'Only an admin can delete a patient’s medical history, allergies or conditions.',
      );
    }
    if (!(await this.repo.deleteEntry(patientId, entryId, this.actor(user)))) {
      throw new NotFoundException('Entry not found');
    }
  }

  private async requireEdit(user: AuthUser, patientId: string): Promise<void> {
    if (!(await this.policy.canEdit(user, patientId))) {
      throw new ForbiddenException('You cannot change this record');
    }
  }

  private actor(user: AuthUser): Actor {
    return { id: user.sub, name: user.name };
  }

  private validate(category: Category, dto: EntryDto): EntryInput {
    const name = typeof dto.name === 'string' ? dto.name.trim() : '';
    if (!name) throw new BadRequestException('Name is required');
    if (typeof dto.status !== 'string' || !CATEGORY_STATUSES[category].includes(dto.status)) {
      throw new BadRequestException(`Status must be one of: ${CATEGORY_STATUSES[category].join(', ')}`);
    }
    const detail = typeof dto.detail === 'string' ? dto.detail.trim() : '';
    return { name, status: dto.status, detail };
  }

  private expectedVersion(dto: EntryDto): number {
    if (!Number.isInteger(dto.expectedVersion) || (dto.expectedVersion as number) < 0) {
      throw new BadRequestException('expectedVersion is required');
    }
    return dto.expectedVersion as number;
  }

  private async guardStale<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (error instanceof StaleRecordError) {
        throw new ConflictException({
          code: 'STALE_RECORD',
          message: 'The record changed after it was loaded. Reload the record and try again.',
          lastUpdatedByName: error.lastUpdatedByName,
          lastUpdatedAt: error.lastUpdatedAt,
        });
      }
      throw error;
    }
  }
}
