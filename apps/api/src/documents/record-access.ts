import { CurrentUser } from './current-user';

/**
 * clinician: a clinician with access to the record. patient: the patient on their own record.
 * viewer: another user allowed to see the record. none: no access.
 */
export type RecordRole = 'clinician' | 'patient' | 'viewer' | 'none';

export interface RecordAccessService {
  getAccess(user: CurrentUser, patientId: string): Promise<{ role: RecordRole }>;
}

export const RECORD_ACCESS = Symbol('RECORD_ACCESS');

/** Default until the record stories supply the real rules: nobody has access. */
export class DenyAllRecordAccess implements RecordAccessService {
  async getAccess(): Promise<{ role: RecordRole }> {
    return { role: 'none' };
  }
}
