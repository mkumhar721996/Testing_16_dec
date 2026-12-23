import { Inject, Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../db/database.module';
import {
  CareRecordRepository,
  NewNote,
  NoteContent,
  Patient,
  StoredNote,
  StoredVersion,
} from './care-record.repository';

const CURRENT_NOTE = `
  select n.id, n.patient_id, n.author_id, n.author_name, n.created_at,
         v.version, v.text, v.diagnoses, v.created_at as saved_at
    from visit_notes n
    join lateral (
      select * from visit_note_versions where note_id = n.id order by version desc limit 1
    ) v on true`;

interface NoteRow {
  id: string;
  patient_id: string;
  author_id: string;
  author_name: string;
  created_at: Date;
  version: number;
  text: string;
  diagnoses: string[];
  saved_at: Date;
}

const toNote = (row: NoteRow): StoredNote => ({
  id: row.id,
  patientId: row.patient_id,
  authorId: row.author_id,
  authorName: row.author_name,
  recordedAt: row.created_at,
  text: row.text,
  diagnoses: row.diagnoses,
  version: row.version,
  editedAt: row.version > 1 ? row.saved_at : null,
});

@Injectable()
export class PgCareRecordRepository extends CareRecordRepository {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {
    super();
  }

  async findPatient(id: string): Promise<Patient | null> {
    if (!isUuid(id)) return null;
    const { rows } = await this.pool.query(
      `select id, name, mrn, to_char(date_of_birth, 'YYYY-MM-DD') as date_of_birth, auth_subject from patients where id = $1`,
      [id],
    );
    const row = rows[0];
    return row ? { id: row.id, name: row.name, mrn: row.mrn, dateOfBirth: row.date_of_birth, authSubject: row.auth_subject } : null;
  }

  async listNotes(patientId: string): Promise<StoredNote[]> {
    const { rows } = await this.pool.query(`${CURRENT_NOTE} where n.patient_id = $1 order by n.created_at desc`, [patientId]);
    return rows.map(toNote);
  }

  async findNote(noteId: string): Promise<StoredNote | null> {
    if (!isUuid(noteId)) return null;
    const { rows } = await this.pool.query(`${CURRENT_NOTE} where n.id = $1`, [noteId]);
    return rows[0] ? toNote(rows[0]) : null;
  }

  async createNote(note: NewNote): Promise<StoredNote> {
    const client = await this.pool.connect();
    try {
      await client.query('begin');
      const { rows } = await client.query(
        `insert into visit_notes (patient_id, author_id, author_name) values ($1, $2, $3) returning id`,
        [note.patientId, note.authorId, note.authorName],
      );
      await client.query(`insert into visit_note_versions (note_id, version, text, diagnoses) values ($1, 1, $2, $3)`, [
        rows[0].id,
        note.text,
        note.diagnoses,
      ]);
      await client.query('commit');
      return (await this.findNote(rows[0].id)) as StoredNote;
    } catch (error) {
      await client.query('rollback');
      throw error;
    } finally {
      client.release();
    }
  }

  async addVersion(noteId: string, content: NoteContent): Promise<StoredNote> {
    await this.pool.query(
      `insert into visit_note_versions (note_id, version, text, diagnoses)
       select $1, coalesce(max(version), 0) + 1, $2, $3 from visit_note_versions where note_id = $1`,
      [noteId, content.text, content.diagnoses],
    );
    return (await this.findNote(noteId)) as StoredNote;
  }

  async listEarlierVersions(noteId: string): Promise<StoredVersion[]> {
    const { rows } = await this.pool.query(
      `select version, text, diagnoses, created_at from visit_note_versions
        where note_id = $1 and version < (select max(version) from visit_note_versions where note_id = $1)
        order by version desc`,
      [noteId],
    );
    return rows.map((r) => ({ version: r.version, text: r.text, diagnoses: r.diagnoses, savedAt: r.created_at }));
  }
}

const isUuid = (value: string): boolean => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
