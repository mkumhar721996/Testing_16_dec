export type PrivacyRequestType = 'copy' | 'erasure';
export type PrivacyRequestStatus = 'open' | 'extended' | 'fulfilled';

export interface PrivacyRequestNotice {
  sentAt: Date;
  kind: 'extended';
  newDueAt: Date;
}

export interface PrivacyRequest {
  id: string;
  reference: string;
  patientId: string;
  type: PrivacyRequestType;
  note?: string;
  submittedAt: Date;
  dueAt: Date;
  status: PrivacyRequestStatus;
  extendedOnce: boolean;
  notices: PrivacyRequestNotice[];
}

export const RESPONSE_DAYS = 30;
export const EXTENSION_DAYS = 60;

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}
