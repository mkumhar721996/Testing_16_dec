import { BadRequestException } from '@nestjs/common';
import { FREQUENCIES } from './types';

export interface CreatePrescriptionDto {
  medication: string;
  dose: string;
  frequency: string;
  instructions: string | null;
  acknowledgedInteractions: boolean;
}

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

export function parseCreatePrescription(body: unknown): CreatePrescriptionDto {
  const raw = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const medication = text(raw.medication);
  const dose = text(raw.dose);
  const frequency = text(raw.frequency);

  if (!medication) throw new BadRequestException({ message: 'Medication is required' });
  if (!dose) throw new BadRequestException({ message: 'Dose is required' });
  if (!(FREQUENCIES as readonly string[]).includes(frequency)) {
    throw new BadRequestException({ message: `Frequency must be one of: ${FREQUENCIES.join(', ')}` });
  }

  return {
    medication,
    dose,
    frequency,
    instructions: text(raw.instructions) || null,
    acknowledgedInteractions: raw.acknowledgedInteractions === true,
  };
}
