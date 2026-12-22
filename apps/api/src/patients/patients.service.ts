import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Principal } from '../auth/principal';
import { PatientDto, toDto } from './patient.dto';
import { PatientRepository } from './patient.repository';
import { Patient } from './patient.types';
import { validateCreate, validateUpdate } from './patient.validation';

@Injectable()
export class PatientsService {
  constructor(private readonly patients: PatientRepository) {}

  async getOwn(principal: Principal): Promise<PatientDto> {
    return toDto(await this.ownRecord(principal));
  }

  async updateOwn(principal: Principal, body: unknown): Promise<PatientDto> {
    const own = await this.ownRecord(principal);
    return this.applyUpdate(principal, own.id, body);
  }

  async getById(principal: Principal, id: string): Promise<PatientDto> {
    return toDto(await this.accessibleRecord(principal, id));
  }

  async update(principal: Principal, id: string, body: unknown): Promise<PatientDto> {
    await this.accessibleRecord(principal, id);
    return this.applyUpdate(principal, id, body);
  }

  async create(principal: Principal, body: unknown): Promise<PatientDto> {
    if (principal.role === 'patient') throw new ForbiddenException();
    const details = validateCreate(body);
    const duplicates = await this.patients.findDuplicates(
      details.firstName,
      details.lastName,
      details.dateOfBirth,
    );
    const created = await this.patients.insert({
      ...details,
      auth0Sub: null,
      reviewFlag: duplicates.length > 0,
    });
    return toDto(created);
  }

  private async ownRecord(principal: Principal): Promise<Patient> {
    const own = await this.patients.findBySub(principal.sub);
    if (!own) throw new NotFoundException();
    return own;
  }

  /** Every signed-in clinician may open any record; a patient only their own. */
  private async accessibleRecord(principal: Principal, id: string): Promise<Patient> {
    if (principal.role === 'patient') {
      const own = await this.patients.findBySub(principal.sub);
      if (!own || own.id !== id) throw new ForbiddenException();
      return own;
    }
    if (principal.role !== 'clinician') throw new ForbiddenException();
    const record = await this.patients.findById(id);
    if (!record) throw new NotFoundException();
    return record;
  }

  private async applyUpdate(principal: Principal, id: string, body: unknown): Promise<PatientDto> {
    const { version, changes } = validateUpdate(body);
    const updated = await this.patients.updateIfVersion(id, version, changes, principal.name);
    if (updated) return toDto(updated);

    const current = await this.patients.findById(id);
    if (!current) throw new NotFoundException();
    throw new ConflictException({
      code: 'RECORD_CHANGED',
      current: toDto(current),
      changedBy: current.updatedByName,
      changedAt: current.updatedAt,
    });
  }
}
