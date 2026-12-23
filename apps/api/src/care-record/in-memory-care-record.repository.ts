import { randomUUID } from 'crypto';
import {
  CareRecordRepository,
  NewNote,
  NoteContent,
  Patient,
  StoredNote,
  StoredVersion,
} from './care-record.repository';

interface Entry {
  id: string;
  patientId: string;
  authorId: string;
  authorName: string;
  createdAt: Date;
  versions: StoredVersion[];
}

/** For tests: keeps everything in memory with the same append-only versions as the database. */
export class InMemoryCareRecordRepository extends CareRecordRepository {
  private readonly patients = new Map<string, Patient>();
  private readonly entries = new Map<string, Entry>();

  addPatient(patient: Omit<Patient, 'id'>): Patient {
    const added = { id: randomUUID(), ...patient };
    this.patients.set(added.id, added);
    return added;
  }

  seedNote(note: Omit<NewNote, 'diagnoses'> & { diagnoses?: string[]; createdAt: Date }): StoredNote {
    const entry: Entry = {
      id: randomUUID(),
      patientId: note.patientId,
      authorId: note.authorId,
      authorName: note.authorName,
      createdAt: note.createdAt,
      versions: [{ version: 1, text: note.text, diagnoses: note.diagnoses ?? [], savedAt: note.createdAt }],
    };
    this.entries.set(entry.id, entry);
    return this.view(entry);
  }

  countNotes(): number {
    return this.entries.size;
  }

  async findPatient(id: string): Promise<Patient | null> {
    return this.patients.get(id) ?? null;
  }

  async listNotes(patientId: string): Promise<StoredNote[]> {
    return [...this.entries.values()]
      .filter((e) => e.patientId === patientId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map((e) => this.view(e));
  }

  async findNote(noteId: string): Promise<StoredNote | null> {
    const entry = this.entries.get(noteId);
    return entry ? this.view(entry) : null;
  }

  async createNote(note: NewNote): Promise<StoredNote> {
    return this.seedNote({ ...note, createdAt: new Date() });
  }

  async addVersion(noteId: string, content: NoteContent): Promise<StoredNote> {
    const entry = this.entries.get(noteId);
    if (!entry) throw new Error('Visit note not found');
    entry.versions.push({ version: entry.versions.length + 1, ...content, savedAt: new Date() });
    return this.view(entry);
  }

  async listEarlierVersions(noteId: string): Promise<StoredVersion[]> {
    const entry = this.entries.get(noteId);
    return entry ? entry.versions.slice(0, -1).reverse() : [];
  }

  private view(entry: Entry): StoredNote {
    const current = entry.versions[entry.versions.length - 1];
    return {
      id: entry.id,
      patientId: entry.patientId,
      authorId: entry.authorId,
      authorName: entry.authorName,
      recordedAt: entry.createdAt,
      text: current.text,
      diagnoses: current.diagnoses,
      version: current.version,
      editedAt: current.version > 1 ? current.savedAt : null,
    };
  }
}
