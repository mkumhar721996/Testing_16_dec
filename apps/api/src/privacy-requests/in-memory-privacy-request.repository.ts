import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { PrivacyRequest } from './privacy-request';
import { PrivacyRequestRepository } from './privacy-request.repository';

@Injectable()
export class InMemoryPrivacyRequestRepository implements PrivacyRequestRepository {
  private readonly requests = new Map<string, PrivacyRequest>();
  private counter = 1000;

  async create(data: Omit<PrivacyRequest, 'id' | 'reference'>): Promise<PrivacyRequest> {
    this.counter += 1;
    const request: PrivacyRequest = { ...data, id: randomUUID(), reference: `REQ-${this.counter}` };
    this.requests.set(request.id, request);
    return structuredClone(request);
  }

  async get(id: string): Promise<PrivacyRequest | undefined> {
    const found = this.requests.get(id);
    return found && structuredClone(found);
  }

  async findByReference(reference: string): Promise<PrivacyRequest | undefined> {
    const found = [...this.requests.values()].find((r) => r.reference === reference);
    return found && structuredClone(found);
  }

  async save(request: PrivacyRequest): Promise<void> {
    this.requests.set(request.id, structuredClone(request));
  }

  async list(): Promise<PrivacyRequest[]> {
    return [...this.requests.values()].map((r) => structuredClone(r));
  }
}
