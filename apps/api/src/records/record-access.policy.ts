import { Principal, RecordSection } from './record.types';

export const RECORD_ACCESS_POLICY = Symbol('RECORD_ACCESS_POLICY');

/** Filled by the Identity, Roles & Access epic. */
export interface RecordAccessPolicy {
  canView(principal: Principal, patientId: string): boolean;
  canEdit(principal: Principal, patientId: string, section: RecordSection): boolean;
}

/** Refuses everything until the Identity epic supplies the real policy. */
export class DenyAllRecordAccessPolicy implements RecordAccessPolicy {
  canView(): boolean {
    return false;
  }

  canEdit(): boolean {
    return false;
  }
}
