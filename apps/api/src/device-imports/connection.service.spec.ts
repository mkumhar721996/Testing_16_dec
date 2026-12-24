import { BadRequestException } from '@nestjs/common';
import { ConnectionService } from './connection.service';
import { InMemoryConnectionStore } from './in-memory.adapters';
import { ProviderGateway } from './device-imports.ports';

describe('ConnectionService', () => {
  const input = { provider: 'acme', grant: 'g' };
  let gateway: { exchangeGrant: jest.Mock };
  let svc: ConnectionService;

  beforeEach(() => {
    gateway = { exchangeGrant: jest.fn() };
    svc = new ConnectionService(gateway as unknown as ProviderGateway, new InMemoryConnectionStore());
  });

  it('AC3: lists a granted glucose meter as connected', async () => {
    gateway.exchangeGrant.mockResolvedValue({ kind: 'glucose_meter', readGranted: true });
    await svc.connect('p1', input);
    expect((await svc.listConnections('p1')).map((c) => c.kind)).toEqual(['glucose_meter']);
  });

  it('AC3: lists a granted fitness tracker, only for its patient', async () => {
    gateway.exchangeGrant.mockResolvedValue({ kind: 'fitness_tracker', readGranted: true });
    await svc.connect('p1', input);
    expect((await svc.listConnections('p1')).map((c) => c.kind)).toEqual(['fitness_tracker']);
    expect(await svc.listConnections('p2')).toEqual([]);
  });

  it('AC4: rejects another kind of device and does not list it', async () => {
    gateway.exchangeGrant.mockResolvedValue({ kind: 'blood_pressure_cuff', readGranted: true });
    await expect(svc.connect('p1', input)).rejects.toBeInstanceOf(BadRequestException);
    expect(await svc.listConnections('p1')).toEqual([]);
  });

  it('AC3: rejects a connection without read access and does not list it', async () => {
    gateway.exchangeGrant.mockResolvedValue({ kind: 'glucose_meter', readGranted: false });
    await expect(svc.connect('p1', input)).rejects.toBeInstanceOf(BadRequestException);
    expect(await svc.listConnections('p1')).toEqual([]);
  });
});
