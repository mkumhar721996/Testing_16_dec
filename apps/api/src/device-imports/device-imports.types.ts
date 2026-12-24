export const DEVICE_KINDS = ['glucose_meter', 'fitness_tracker'] as const;
export type DeviceKind = (typeof DEVICE_KINDS)[number];

export const READING_UNITS = ['mg/dL', 'mmol/L', 'steps', 'bpm', 'kcal'] as const;

/** Years an imported reading stays visible in the history, counted from its measuredAt (CHORE-020). */
export const IMPORTED_READING_RETENTION_YEARS = 30;

export interface DeviceConnection {
  id: string;
  patientId: string;
  kind: DeviceKind;
  provider: string;
  connectedAt: Date;
}

export interface ImportedReading {
  id: string;
  patientId: string;
  connectionId: string;
  externalId: string;
  measurement: string;
  value: number;
  unit: string;
  measuredAt: Date;
  importedAt: Date;
}

/** A reading as a device or app delivers it, before validation. */
export interface RawReading {
  externalId?: unknown;
  measurement?: unknown;
  value?: unknown;
  unit?: unknown;
  measuredAt?: unknown;
}

export type ImportResult = { status: 'imported' | 'duplicate' | 'failed' };
