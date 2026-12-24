import { Module } from '@nestjs/common';
import { DeviceImportsModule } from './device-imports/device-imports.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [HealthModule, DeviceImportsModule],
})
export class AppModule {}
