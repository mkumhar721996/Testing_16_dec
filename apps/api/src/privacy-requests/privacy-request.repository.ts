import { PrivacyRequest } from './privacy-request';

export const PRIVACY_REQUEST_REPOSITORY = Symbol('PRIVACY_REQUEST_REPOSITORY');

/** Port for storing privacy requests; the in-memory adapter is replaced by PostgreSQL later. */
export interface PrivacyRequestRepository {
  create(data: Omit<PrivacyRequest, 'id' | 'reference'>): Promise<PrivacyRequest>;
  get(id: string): Promise<PrivacyRequest | undefined>;
  findByReference(reference: string): Promise<PrivacyRequest | undefined>;
  save(request: PrivacyRequest): Promise<void>;
  list(): Promise<PrivacyRequest[]>;
}
