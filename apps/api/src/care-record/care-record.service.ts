import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Principal } from '../auth/principal';
import { CareRecordRepository, Patient, StoredNote } from './care-record.repository';
import { HistoryView, NoteView, PatientView, parseNoteBody } from './dto';

/** Every role and ownership rule of the care record lives here, never in the clients. */
@Injectable()
export class CareRecordService {
  constructor(private readonly repo: CareRecordRepository) {}

  async getPatient(principal: Principal, patientId: string): Promise<PatientView> {
    const patient = await this.patientFor(principal, patientId, ['doctor', 'admin', 'patient']);
    return { id: patient.id, name: patient.name, mrn: patient.mrn, dateOfBirth: patient.dateOfBirth };
  }

  async getCareRecord(principal: Principal, patientId: string): Promise<{ patient: PatientView; notes: NoteView[] }> {
    const patient = await this.patientFor(principal, patientId, ['doctor', 'patient']);
    const notes = await this.repo.listNotes(patient.id);
    return {
      patient: { id: patient.id, name: patient.name, mrn: patient.mrn, dateOfBirth: patient.dateOfBirth },
      notes: notes.map((n) => this.toView(principal, n)),
    };
  }

  async createNote(principal: Principal, patientId: string, body: unknown): Promise<NoteView> {
    this.requireDoctor(principal);
    const content = parseNoteBody(body);
    const patient = await this.repo.findPatient(patientId);
    if (!patient) throw new NotFoundException('Patient not found');
    const note = await this.repo.createNote({
      ...content,
      patientId: patient.id,
      authorId: principal.id,
      authorName: principal.name ?? principal.id,
    });
    return this.toView(principal, note);
  }

  async updateNote(principal: Principal, noteId: string, body: unknown): Promise<NoteView> {
    await this.ownNote(principal, noteId);
    const content = parseNoteBody(body);
    return this.toView(principal, await this.repo.addVersion(noteId, content));
  }

  async getHistory(principal: Principal, noteId: string): Promise<HistoryView> {
    await this.ownNote(principal, noteId);
    const versions = await this.repo.listEarlierVersions(noteId);
    return { versions: versions.map((v) => ({ ...v, savedAt: v.savedAt.toISOString() })) };
  }

  private requireDoctor(principal: Principal): void {
    if (principal.role !== 'doctor') throw new ForbiddenException('Only doctors can record visit notes');
  }

  /** The note, when the caller is the doctor who recorded it. */
  private async ownNote(principal: Principal, noteId: string): Promise<StoredNote> {
    this.requireDoctor(principal);
    const note = await this.repo.findNote(noteId);
    if (!note) throw new NotFoundException('Visit note not found');
    if (note.authorId !== principal.id) throw new ForbiddenException('Only the recording doctor can do this');
    return note;
  }

  /** The patient, when the caller's role is allowed and a patient asks only for themselves. */
  private async patientFor(principal: Principal, patientId: string, allowed: Principal['role'][]): Promise<Patient> {
    if (!allowed.includes(principal.role)) throw new ForbiddenException('Your role cannot see this');
    const patient = await this.repo.findPatient(patientId);
    if (principal.role === 'patient' && patient?.authSubject !== principal.id) {
      throw new ForbiddenException('You can only see your own care record');
    }
    if (!patient) throw new NotFoundException('Patient not found');
    return patient;
  }

  private toView(principal: Principal, note: StoredNote): NoteView {
    const isAuthor = principal.role === 'doctor' && note.authorId === principal.id;
    return {
      id: note.id,
      recordedAt: note.recordedAt.toISOString(),
      author: { id: note.authorId, name: note.authorName },
      text: note.text,
      diagnoses: note.diagnoses,
      editedAt: note.editedAt?.toISOString() ?? null,
      canEdit: isAuthor,
      hasHistory: isAuthor && note.version > 1,
    };
  }
}
