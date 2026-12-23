import { AuthUser } from '../auth/roles.decorator';
import { AllergyReader } from './allergy-reader';
import { CreatePrescriptionDto } from './dto';
import { InteractionChecker } from './interaction-checker.service';
import { PrescriptionsRepository } from './prescriptions.repository';
import { InteractionHit, Prescription } from './types';

export type CreateResult =
  | { status: 'saved'; prescription: Prescription }
  | { status: 'interaction'; interactions: InteractionHit[] };

export class PrescriptionsService {
  constructor(
    private readonly repo: PrescriptionsRepository,
    private readonly checker: InteractionChecker,
    private readonly allergies: AllergyReader,
  ) {}

  async create(user: AuthUser, patientId: string, dto: CreatePrescriptionDto): Promise<CreateResult> {
    // Checked on every call, so an acknowledgement never skips a newly relevant hit.
    const [existing, allergies] = await Promise.all([
      this.repo.listByPatient(patientId),
      this.allergies.listForPatient(patientId),
    ]);
    const interactions = await this.checker.check(
      dto.medication,
      existing.map((p) => ({ medication: p.medication })),
      allergies,
    );
    if (interactions.length > 0 && !dto.acknowledgedInteractions) {
      return { status: 'interaction', interactions };
    }
    const prescription = await this.repo.insert({
      patientId,
      medication: dto.medication,
      dose: dto.dose,
      frequency: dto.frequency,
      instructions: dto.instructions,
      prescriberId: user.sub,
      prescriberName: user.name,
    });
    return { status: 'saved', prescription };
  }

  list(patientId: string): Promise<Prescription[]> {
    return this.repo.listByPatient(patientId);
  }
}
