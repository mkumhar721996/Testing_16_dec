import { randomUUID } from 'node:crypto';
import { ClinicalBackgroundRepository } from './clinical-background.repository';
import {
  Actor,
  Category,
  Entry,
  EntryInput,
  StaleRecordError,
  VersionInfo,
  WriteResult,
} from './clinical-background.types';

export class InMemoryClinicalBackgroundRepository implements ClinicalBackgroundRepository {
  private readonly entries = new Map<string, Entry>();
  private readonly versions = new Map<string, VersionInfo>();

  async getVersion(patientId: string): Promise<VersionInfo> {
    return this.versions.get(patientId) ?? { version: 0, lastUpdatedByName: null, lastUpdatedAt: null };
  }

  async listEntries(patientId: string): Promise<Entry[]> {
    return [...this.entries.values()].filter((e) => e.patientId === patientId);
  }

  async findEntry(patientId: string, entryId: string): Promise<Entry | null> {
    const entry = this.entries.get(entryId);
    return entry && entry.patientId === patientId ? entry : null;
  }

  async addEntry(
    patientId: string,
    category: Category,
    input: EntryInput,
    expectedVersion: number,
    actor: Actor,
  ): Promise<WriteResult> {
    const version = await this.bump(patientId, expectedVersion, actor);
    const entry: Entry = { id: randomUUID(), patientId, category, ...input, ...this.stamp(actor) };
    this.entries.set(entry.id, entry);
    return { entry, version };
  }

  async updateEntry(
    patientId: string,
    entryId: string,
    input: EntryInput,
    expectedVersion: number,
    actor: Actor,
  ): Promise<WriteResult | null> {
    const existing = await this.findEntry(patientId, entryId);
    if (!existing) return null;
    const version = await this.bump(patientId, expectedVersion, actor);
    const entry: Entry = { ...existing, ...input, ...this.stamp(actor) };
    this.entries.set(entry.id, entry);
    return { entry, version };
  }

  async deleteEntry(patientId: string, entryId: string, actor: Actor): Promise<boolean> {
    if (!(await this.findEntry(patientId, entryId))) return false;
    this.entries.delete(entryId);
    const current = await this.getVersion(patientId);
    await this.bump(patientId, current.version, actor);
    return true;
  }

  private stamp(actor: Actor) {
    return { updatedById: actor.id, updatedByName: actor.name, updatedAt: new Date().toISOString() };
  }

  private async bump(patientId: string, expectedVersion: number, actor: Actor): Promise<number> {
    const current = await this.getVersion(patientId);
    if (current.version !== expectedVersion) {
      throw new StaleRecordError(current.lastUpdatedByName, current.lastUpdatedAt);
    }
    const next = {
      version: current.version + 1,
      lastUpdatedByName: actor.name,
      lastUpdatedAt: new Date().toISOString(),
    };
    this.versions.set(patientId, next);
    return next.version;
  }
}
