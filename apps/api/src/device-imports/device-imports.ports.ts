import { DeviceConnection, ImportedReading } from './device-imports.types';

export const PROVIDER_GATEWAY = Symbol('PROVIDER_GATEWAY');
export const CONNECTION_STORE = Symbol('CONNECTION_STORE');
export const READING_STORE = Symbol('READING_STORE');
export const CLOCK = Symbol('CLOCK');

/** Exchanges the patient's sign-in grant at the provider. Access tokens never leave the gateway. */
export interface ProviderGateway {
  exchangeGrant(provider: string, grant: string): Promise<{ kind: string; readGranted: boolean }>;
}

export interface ConnectionStore {
  save(connection: DeviceConnection): Promise<DeviceConnection>;
  findById(id: string): Promise<DeviceConnection | undefined>;
  listByPatient(patientId: string): Promise<DeviceConnection[]>;
}

export interface ReadingStore {
  save(reading: ImportedReading): Promise<ImportedReading>;
  listByPatient(patientId: string): Promise<ImportedReading[]>;
}

export interface Clock {
  now(): Date;
}
