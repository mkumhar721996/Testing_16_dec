import { Injectable, NotFoundException } from '@nestjs/common';
import { RecordContent, RecordContentPort } from './record-content.port';

const PERSONAL_FIELDS = ['name', 'dateOfBirth', 'address', 'phone', 'email'];

/** Stand-in for the record stories (031-034): holds seeded records, used until the real adapter lands. */
@Injectable()
export class InMemoryRecordContent implements RecordContentPort {
  private readonly records = new Map<string, RecordContent>();
  private readonly hidden = new Set<string>();

  seed(patientId: string, content: RecordContent): void {
    this.records.set(patientId, content);
  }

  async load(patientId: string): Promise<RecordContent> {
    const record = this.records.get(patientId);
    if (!record) throw new NotFoundException('Record not found');
    const profile = { ...record.profile };
    if (this.hidden.has(patientId)) {
      for (const field of PERSONAL_FIELDS) if (field in profile) profile[field] = null;
    }
    return {
      profile,
      medicalHistory: structuredClone(record.medicalHistory),
      allergies: structuredClone(record.allergies),
      conditions: structuredClone(record.conditions),
      documents: record.documents.map((d) => ({ ...d, bytes: Buffer.from(d.bytes) })),
    };
  }

  async displayName(patientId: string): Promise<string> {
    const name = this.records.get(patientId)?.profile.name;
    return typeof name === 'string' && !this.hidden.has(patientId) ? name : patientId;
  }

  async erasePersonalData(patientId: string): Promise<void> {
    if (!this.records.has(patientId)) throw new NotFoundException('Record not found');
    this.hidden.add(patientId);
  }

  async isPersonalDataShown(patientId: string): Promise<boolean> {
    return !this.hidden.has(patientId);
  }
}
