import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Principal } from '../auth/principal';
import { CopyBuilder, CopyBundle } from './copy-builder';
import { NotificationPort } from './notification.port';
import {
  addDays,
  EXTENSION_DAYS,
  PrivacyRequest,
  PrivacyRequestType,
  RESPONSE_DAYS,
} from './privacy-request';
import { PrivacyRequestRepository } from './privacy-request.repository';
import { RecordContentPort } from './record-content.port';

export interface Clock {
  now(): Date;
}

export interface QueueRow extends PrivacyRequest {
  patientName: string;
  overdue: boolean;
}

export interface FulfilResult {
  reference: string;
  type: PrivacyRequestType;
  patientName: string;
  counts: { medicalHistory: number; allergies: number; conditions: number; documents: number };
  files: { kind: 'pdf' | 'json'; name: string }[];
}

export class PrivacyRequestsService {
  private readonly copyBuilder: CopyBuilder;
  /** Bundles built when a copy request was fulfilled, so the PDF and JSON downloads share one load. */
  private readonly bundles = new Map<string, CopyBundle>();

  private readonly extending = new Set<string>();

  constructor(
    private readonly repo: PrivacyRequestRepository,
    private readonly content: RecordContentPort,
    private readonly notifications: NotificationPort,
    private readonly clock: Clock,
  ) {
    this.copyBuilder = new CopyBuilder(content);
  }

  async submit(
    principal: Principal,
    body: { type: PrivacyRequestType; note?: string },
  ): Promise<PrivacyRequest> {
    if (!principal.patientId) throw new ForbiddenException();
    const submittedAt = this.clock.now();
    return this.repo.create({
      patientId: principal.patientId,
      type: body.type,
      ...(body.note ? { note: body.note } : {}),
      submittedAt,
      dueAt: addDays(submittedAt, RESPONSE_DAYS),
      status: 'open',
      extendedOnce: false,
      notices: [],
    });
  }

  async listMine(principal: Principal): Promise<PrivacyRequest[]> {
    const all = await this.repo.list();
    return all
      .filter((r) => r.patientId === principal.patientId)
      .sort((a, b) => b.submittedAt.getTime() - a.submittedAt.getTime());
  }

  async listQueue(filter: { type?: PrivacyRequestType; overdue?: boolean }): Promise<QueueRow[]> {
    const now = this.clock.now();
    const all = await this.repo.list();
    const rows = await Promise.all(
      all
        .sort((a, b) => a.submittedAt.getTime() - b.submittedAt.getTime())
        .map(async (r) => ({
          ...r,
          patientName: await this.content.displayName(r.patientId),
          overdue: now > r.dueAt && r.status !== 'fulfilled',
        })),
    );
    return rows.filter(
      (r) => (!filter.type || r.type === filter.type) && (!filter.overdue || r.overdue),
    );
  }

  async extend(id: string): Promise<PrivacyRequest> {
    // Serialise per request so two concurrent calls cannot both pass the extend-once check.
    if (this.extending.has(id)) {
      throw new ConflictException({ code: 'ALREADY_EXTENDED' });
    }
    this.extending.add(id);
    try {
      return await this.extendOnce(id);
    } finally {
      this.extending.delete(id);
    }
  }

  private async extendOnce(id: string): Promise<PrivacyRequest> {
    const request = await this.require(id);
    if (request.status === 'fulfilled') {
      throw new ConflictException({ code: 'ALREADY_FULFILLED', dueAt: request.dueAt });
    }
    if (request.extendedOnce) {
      throw new ConflictException({ code: 'ALREADY_EXTENDED', dueAt: request.dueAt });
    }
    request.dueAt = addDays(request.dueAt, EXTENSION_DAYS);
    request.extendedOnce = true;
    request.status = 'extended';
    await this.repo.save(request);
    await this.notifications.notifyPatient(request.patientId, {
      kind: 'extended',
      reference: request.reference,
      newDueAt: request.dueAt,
    });
    return (await this.repo.get(id)) as PrivacyRequest;
  }

  async fulfil(id: string): Promise<FulfilResult> {
    return (await this.complete(await this.require(id))).result;
  }

  /** The direct form of fulfilling a copy request, keyed by patient. */
  async exportRecord(patientId: string): Promise<CopyBundle['json']> {
    const request = await this.openRequestFor(patientId, 'copy');
    return (await this.complete(request)).bundle!.json;
  }

  /** The direct form of fulfilling an erasure request, keyed by patient. */
  async deleteRecord(patientId: string): Promise<FulfilResult> {
    return (await this.complete(await this.openRequestFor(patientId, 'erasure'))).result;
  }

  async artefact(id: string, kind: 'pdf' | 'json'): Promise<{ name: string; bytes: Buffer }> {
    const request = await this.require(id);
    if (request.type !== 'copy' || request.status !== 'fulfilled') {
      throw new ConflictException({ code: 'COPY_NOT_READY' });
    }
    // The cache is only an optimisation: after a restart the copy is rebuilt from the record.
    let bundle = this.bundles.get(id);
    if (!bundle) {
      bundle = await this.copyBuilder.build(request.patientId);
      this.bundles.set(id, bundle);
    }
    const name = bundle.files.find((f) => f.kind === kind)!.name;
    return {
      name,
      bytes: kind === 'pdf' ? bundle.pdf : Buffer.from(JSON.stringify(bundle.json)),
    };
  }

  private async complete(
    request: PrivacyRequest,
  ): Promise<{ result: FulfilResult; bundle?: CopyBundle }> {
    if (request.status === 'fulfilled') {
      throw new ConflictException({ code: 'ALREADY_FULFILLED' });
    }
    const patientName = await this.content.displayName(request.patientId);
    let bundle: CopyBundle | undefined;
    let counts: FulfilResult['counts'];
    if (request.type === 'copy') {
      bundle = await this.copyBuilder.build(request.patientId);
      counts = {
        medicalHistory: bundle.json.medicalHistory.length,
        allergies: bundle.json.allergies.length,
        conditions: bundle.json.conditions.length,
        documents: bundle.json.documents.length,
      };
    } else {
      // Erasing is idempotent, so a retry after a failed save is safe.
      await this.content.erasePersonalData(request.patientId);
      const record = await this.content.load(request.patientId);
      counts = {
        medicalHistory: record.medicalHistory.length,
        allergies: record.allergies.length,
        conditions: record.conditions.length,
        documents: record.documents.length,
      };
    }
    // Only now, with every side effect done, is the request marked fulfilled.
    request.status = 'fulfilled';
    await this.repo.save(request);
    if (bundle) this.bundles.set(request.id, bundle);
    return {
      bundle,
      result: {
        reference: request.reference,
        type: request.type,
        patientName,
        counts,
        files: bundle?.files ?? [],
      },
    };
  }

  private async require(id: string): Promise<PrivacyRequest> {
    const request = await this.repo.get(id);
    if (!request) throw new NotFoundException('Request not found');
    return request;
  }

  private async openRequestFor(
    patientId: string,
    type: PrivacyRequestType,
  ): Promise<PrivacyRequest> {
    const open = (await this.repo.list())
      .filter((r) => r.patientId === patientId && r.type === type && r.status !== 'fulfilled')
      .sort((a, b) => a.submittedAt.getTime() - b.submittedAt.getTime());
    if (open.length === 0) throw new ConflictException({ code: 'NO_OPEN_REQUEST' });
    return open[0];
  }
}
