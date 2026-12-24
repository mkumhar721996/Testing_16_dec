import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { CONNECTION_STORE, ConnectionStore, PROVIDER_GATEWAY, ProviderGateway } from './device-imports.ports';
import { DEVICE_KINDS, DeviceConnection, DeviceKind } from './device-imports.types';

const isDeviceKind = (kind: string): kind is DeviceKind => (DEVICE_KINDS as readonly string[]).includes(kind);

@Injectable()
export class ConnectionService {
  constructor(
    @Inject(PROVIDER_GATEWAY) private readonly gateway: ProviderGateway,
    @Inject(CONNECTION_STORE) private readonly store: ConnectionStore,
  ) {}

  async connect(patientId: string, input: { provider: string; grant: string }): Promise<DeviceConnection> {
    const { kind, readGranted } = await this.gateway.exchangeGrant(input.provider, input.grant);
    if (!readGranted || !isDeviceKind(kind)) {
      throw new BadRequestException('Only a glucose meter or fitness tracker with read access can be connected');
    }
    return this.store.save({ id: randomUUID(), patientId, kind, provider: input.provider, connectedAt: new Date() });
  }

  async listConnections(patientId: string): Promise<DeviceConnection[]> {
    return this.store.listByPatient(patientId);
  }
}
