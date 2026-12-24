import { Module } from '@nestjs/common';
import { ConnectionService } from './connection.service';
import { DeviceImportsController } from './device-imports.controller';
import { CLOCK, CONNECTION_STORE, PROVIDER_GATEWAY, READING_STORE } from './device-imports.ports';
import { HistoryService } from './history.service';
import { ImportService } from './import.service';
import {
  InMemoryConnectionStore,
  InMemoryReadingStore,
  SystemClock,
  UnconfiguredProviderGateway,
} from './in-memory.adapters';

@Module({
  controllers: [DeviceImportsController],
  providers: [
    ConnectionService,
    ImportService,
    HistoryService,
    { provide: PROVIDER_GATEWAY, useClass: UnconfiguredProviderGateway },
    { provide: CONNECTION_STORE, useClass: InMemoryConnectionStore },
    { provide: READING_STORE, useClass: InMemoryReadingStore },
    { provide: CLOCK, useClass: SystemClock },
  ],
})
export class DeviceImportsModule {}
