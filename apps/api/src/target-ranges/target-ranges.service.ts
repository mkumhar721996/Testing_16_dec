import { BadRequestException, ForbiddenException, Inject, Injectable } from '@nestjs/common';
import {
  ALERT_SENDER,
  AlertSender,
  Measurement,
  PATIENT_ASSIGNMENTS,
  PatientAssignments,
  Reading,
  TARGET_RANGE_STORE,
  TargetRangeStore,
} from './target-range.types';

@Injectable()
export class TargetRangesService {
  constructor(
    @Inject(PATIENT_ASSIGNMENTS) private readonly assignments: PatientAssignments,
    @Inject(TARGET_RANGE_STORE) private readonly store: TargetRangeStore,
    @Inject(ALERT_SENDER) private readonly alerts: AlertSender,
  ) {}

  async setTargetRange(
    clinicianId: string,
    patientId: string,
    measurement: Measurement,
    bounds: { min?: number; max?: number },
  ): Promise<void> {
    if (!(await this.assignments.isAssigned(clinicianId, patientId))) {
      throw new ForbiddenException('Patient is not assigned to this clinician');
    }
    const { min, max } = bounds;
    if (!Number.isFinite(min) || !Number.isFinite(max)) {
      throw new BadRequestException('Both min and max are required');
    }
    await this.store.save({ patientId, measurement, min: min as number, max: max as number });
  }

  async onReadingRecorded(reading: Reading): Promise<void> {
    const range = await this.store.find(reading.patientId, reading.measurement);
    if (!range) return;
    // Inclusive limits: a value equal to min or max is in range.
    if (reading.value >= range.min && reading.value <= range.max) return;
    const clinicianIds = await this.assignments.clinicianIdsFor(reading.patientId);
    const alert = { ...reading, range };
    await Promise.all(clinicianIds.map((id) => this.alerts.send(id, alert)));
  }
}
