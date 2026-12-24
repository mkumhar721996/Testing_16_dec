import { Injectable } from '@nestjs/common';
import { Clock, ConnectionStore, ProviderGateway, ReadingStore } from './device-imports.ports';
import { DeviceConnection, ImportedReading } from './device-imports.types';

// NOT FOR PRODUCTION: data is lost on restart. A persistence item must replace these (ADR-0014).

@Injectable()
export class InMemoryConnectionStore implements ConnectionStore {
  private readonly items: DeviceConnection[] = [];

  async save(connection: DeviceConnection): Promise<DeviceConnection> {
    this.items.push(connection);
    return connection;
  }

  async findById(id: string): Promise<DeviceConnection | undefined> {
    return this.items.find((c) => c.id === id);
  }

  async listByPatient(patientId: string): Promise<DeviceConnection[]> {
    return this.items.filter((c) => c.patientId === patientId);
  }
}

@Injectable()
export class InMemoryReadingStore implements ReadingStore {
  private readonly items: ImportedReading[] = [];

  async save(reading: ImportedReading): Promise<ImportedReading> {
    this.items.push(reading);
    return reading;
  }

  async listByPatient(patientId: string): Promise<ImportedReading[]> {
    return this.items.filter((r) => r.patientId === patientId);
  }
}

@Injectable()
export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}

/** Placeholder until a real provider adapter exists: every grant is refused. */
@Injectable()
export class UnconfiguredProviderGateway implements ProviderGateway {
  async exchangeGrant(): Promise<{ kind: string; readGranted: boolean }> {
    return { kind: 'unknown', readGranted: false };
  }
}
