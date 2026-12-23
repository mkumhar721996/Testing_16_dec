import { BadRequestException } from '@nestjs/common';
import { NoteContent } from './care-record.repository';

export interface PatientView {
  id: string;
  name: string;
  mrn: string;
  dateOfBirth: string;
}

export interface NoteView {
  id: string;
  recordedAt: string;
  author: { id: string; name: string };
  text: string;
  diagnoses: string[];
  editedAt: string | null;
  canEdit: boolean;
  hasHistory: boolean;
}

export interface HistoryView {
  versions: { version: number; text: string; diagnoses: string[]; savedAt: string }[];
}

/** Text is required and trimmed; diagnoses are optional, trimmed, with blank lines dropped. */
export function parseNoteBody(body: unknown): NoteContent {
  const { text, diagnoses } = (body ?? {}) as { text?: unknown; diagnoses?: unknown };
  const trimmed = typeof text === 'string' ? text.trim() : '';
  if (!trimmed) throw new BadRequestException('Visit note is required');
  if (diagnoses !== undefined && (!Array.isArray(diagnoses) || diagnoses.some((d) => typeof d !== 'string'))) {
    throw new BadRequestException('Diagnoses must be a list of text');
  }
  return {
    text: trimmed,
    diagnoses: ((diagnoses ?? []) as string[]).map((d) => d.trim()).filter(Boolean),
  };
}
